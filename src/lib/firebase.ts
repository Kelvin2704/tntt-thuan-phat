import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  RecaptchaVerifier,
  getAuth,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
  type ConfirmationResult,
  type User,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { normalizePhoneE164 } from '../utils/permissions';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
auth.languageCode = 'vi';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    phoneNumber?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: { providerId?: string | null; email?: string | null; phoneNumber?: string | null }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const u = auth.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid,
      email: u?.email,
      phoneNumber: u?.phoneNumber,
      emailVerified: u?.emailVerified,
      isAnonymous: u?.isAnonymous,
      tenantId: u?.tenantId,
      providerInfo:
        u?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
          phoneNumber: p.phoneNumber,
        })) || [],
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function getStandaloneSignInUrl(): string {
  const url = new URL(window.location.href);
  if (url.hostname === '127.0.0.1') {
    url.hostname = 'localhost';
  }
  return url.toString();
}

export function isEmbeddedWebview(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export async function signInWithGoogle(): Promise<{
  user: User | null;
  needsExternalBrowser?: boolean;
  errorMessage?: string;
}> {
  const currentUrl = new URL(window.location.href);
  if (currentUrl.hostname === '127.0.0.1') {
    currentUrl.hostname = 'localhost';
    window.location.replace(currentUrl.toString());
    return { user: null };
  }

  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await signInWithPopup(auth, provider);
    return { user: cred.user };
  } catch (err: unknown) {
    const code = typeof err === 'object' && err && 'code' in err ? String((err as { code: unknown }).code) : '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/unauthorized-domain'
    ) {
      return {
        user: null,
        needsExternalBrowser: true,
        errorMessage:
          code === 'auth/unauthorized-domain'
            ? 'Tên miền hiện tại đang đồng bộ quyền đăng nhập Google (~60 giây). Hãy tải lại trang hoặc mở trong trình duyệt ngoài.'
            : 'Cửa sổ đăng nhập Google bị chặn hoặc đã đóng. Hãy mở trực tiếp trong trình duyệt để đăng nhập.',
      };
    }
    return {
      user: null,
      errorMessage: err instanceof Error ? err.message : 'Không thể đăng nhập Google lúc này.',
    };
  }
}

let activeRecaptcha: RecaptchaVerifier | null = null;

export function resetPhoneRecaptcha(): void {
  if (activeRecaptcha) {
    try {
      activeRecaptcha.clear();
    } catch {
      // ignore cleanup error
    }
    activeRecaptcha = null;
  }
}

export async function sendPhoneOtp(
  rawPhone: string,
  recaptchaContainerId: string,
): Promise<{
  confirmationResult: ConfirmationResult | null;
  e164: string;
  errorMessage?: string;
}> {
  const e164 = normalizePhoneE164(rawPhone);
  if (!e164) {
    return {
      confirmationResult: null,
      e164: '',
      errorMessage: 'Số điện thoại không hợp lệ. Vui lòng nhập số Việt Nam (VD: 0901234567).',
    };
  }

  try {
    resetPhoneRecaptcha();
    activeRecaptcha = new RecaptchaVerifier(auth, recaptchaContainerId, {
      size: 'invisible',
    });
    const confirmationResult = await signInWithPhoneNumber(auth, e164, activeRecaptcha);
    return { confirmationResult, e164 };
  } catch (err: unknown) {
    resetPhoneRecaptcha();
    const code = typeof err === 'object' && err && 'code' in err ? String((err as { code: unknown }).code) : '';
    if (code === 'auth/operation-not-allowed' || code === 'auth/billing-not-enabled') {
      return {
        confirmationResult: null,
        e164,
        errorMessage:
          'Đăng nhập SMS OTP cần bật nhà cung cấp "Phone" (và gói Blaze cho SMS thật, hoặc thêm số thử nghiệm) trong Firebase Console. Bạn có thể đăng nhập bằng Google ngay lúc này.',
      };
    }
    if (code === 'auth/too-many-requests') {
      return {
        confirmationResult: null,
        e164,
        errorMessage: 'Bạn đã yêu cầu quá nhiều mã OTP. Vui lòng chờ ít phút rồi thử lại.',
      };
    }
    if (code === 'auth/invalid-phone-number') {
      return {
        confirmationResult: null,
        e164,
        errorMessage: 'Định dạng số điện thoại chưa đúng chuẩn (+84...).',
      };
    }
    return {
      confirmationResult: null,
      e164,
      errorMessage: err instanceof Error ? err.message : 'Không thể gửi mã OTP lúc này.',
    };
  }
}

export async function verifyPhoneOtp(
  confirmationResult: ConfirmationResult,
  otpCode: string,
): Promise<{ user: User | null; errorMessage?: string }> {
  const cleaned = otpCode.replace(/\D/g, '');
  if (cleaned.length !== 6) {
    return { user: null, errorMessage: 'Vui lòng nhập đủ 6 chữ số mã OTP.' };
  }
  try {
    const cred = await confirmationResult.confirm(cleaned);
    resetPhoneRecaptcha();
    return { user: cred.user };
  } catch (err: unknown) {
    const code = typeof err === 'object' && err && 'code' in err ? String((err as { code: unknown }).code) : '';
    if (code === 'auth/invalid-verification-code') {
      return { user: null, errorMessage: 'Mã OTP không chính xác. Vui lòng kiểm tra lại tin nhắn.' };
    }
    if (code === 'auth/code-expired') {
      return { user: null, errorMessage: 'Mã OTP đã hết hạn. Hãy bấm gửi lại mã mới.' };
    }
    return {
      user: null,
      errorMessage: err instanceof Error ? err.message : 'Không thể xác thực mã OTP.',
    };
  }
}

export async function signOutAccount(): Promise<void> {
  resetPhoneRecaptcha();
  await signOut(auth);
}

export const FIREBASE_META = {
  projectId: firebaseConfig.projectId,
  databaseId: firebaseConfig.firestoreDatabaseId,
  region: 'asia-east1',
};
