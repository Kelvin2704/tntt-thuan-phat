import { auth } from './firebase';
import { DIVISIONS } from '../data/constants';
import type { ParishClass, ParishInvite, ParishRole, ParishTenant } from '../types/parish';
import { formatPhoneLocal, ROLE_META } from '../utils/permissions';

export interface IncomingInviteContext {
  parishId: string;
  inviteId: string;
  email: string;
  role?: ParishRole;
}

export interface SendInviteEmailResult {
  ok: boolean;
  code?: string;
  error?: string;
  sentAt?: string;
}

/** Build a clean, shareable deep-link that pre-selects the target Parish and opens the invite welcome card */
export function buildInviteDeepLink(invite: ParishInvite): string {
  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://tntt-thuan-phat.vercel.app';
  const url = new URL(origin);
  url.searchParams.set('parish', invite.parishId);
  url.searchParams.set('invite', invite.id);
  if (invite.email) {
    url.searchParams.set('email', invite.email.trim().toLowerCase());
  }
  url.searchParams.set('role', invite.role);
  return url.toString();
}

/** Format human-readable scope summary for emails and Zalo messages */
export function describeInviteScope(invite: ParishInvite, classes: ParishClass[]): string {
  if (invite.scopeType === 'ALL') return 'Toàn Xứ Đoàn';
  if (invite.scopeType === 'DIVISIONS') {
    const names = invite.divisionIds.map((d) => DIVISIONS[d]?.shortName || d);
    return names.length > 0 ? `Ngành: ${names.join(', ')}` : 'Theo ngành được giao';
  }
  const clsNames = invite.classIds
    .map((cid) => classes.find((c) => c.id === cid)?.name)
    .filter(Boolean) as string[];
  return clsNames.length > 0 ? `Lớp: ${clsNames.join(', ')}` : 'Theo lớp được giao';
}

/** Build a friendly Vietnamese message ready for Zalo / Messenger / SMS sharing */
export function buildInviteShareText(
  invite: ParishInvite,
  parish: ParishTenant,
  classes: ParishClass[],
): string {
  const roleLabel = ROLE_META[invite.role]?.label || invite.role;
  const scope = describeInviteScope(invite, classes);
  const link = buildInviteDeepLink(invite);
  const loginHint = invite.email
    ? `Đăng nhập bằng Google với email: ${invite.email}`
    : `Đăng nhập bằng Số điện thoại: ${formatPhoneLocal(invite.phone)}`;

  return [
    `[Lời mời] ${parish.name}`,
    `Vai trò: ${roleLabel}`,
    `Phạm vi: ${scope}`,
    loginHint,
    `Truy cập ngay: ${link}`,
  ].join('\n');
}

/** Parse incoming invite deep-link query params (?parish=...&invite=...&email=...&role=...) */
export function parseIncomingInviteFromUrl(): IncomingInviteContext | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const inviteId = (params.get('invite') || '').trim();
  const parishId = (params.get('parish') || '').trim();
  const email = (params.get('email') || '').trim().toLowerCase();
  const roleRaw = (params.get('role') || '').trim();
  if (!inviteId && !email) return null;

  const validRoles: ParishRole[] = [
    'SUPER_ADMIN',
    'ADMIN',
    'SUPERVISOR',
    'DIVISION_LEAD',
    'CATECHIST',
  ];
  const role = validRoles.includes(roleRaw as ParishRole) ? (roleRaw as ParishRole) : undefined;

  return {
    parishId: parishId || 'tntt-thuan-phat',
    inviteId,
    email,
    role,
  };
}

/** Remove invite query parameters from the browser address bar without reloading */
export function clearInviteParamsFromUrl(): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  let changed = false;
  ['invite', 'parish', 'email', 'role'].forEach((k) => {
    if (url.searchParams.has(k)) {
      url.searchParams.delete(k);
      changed = true;
    }
  });
  if (changed) {
    window.history.replaceState({}, '', url.pathname + (url.search ? url.search : '') + url.hash);
  }
}

/** Trigger the secure Vercel Serverless Function /api/send-invite to email the invited user */
export async function sendInviteEmailRequest(params: {
  invite: ParishInvite;
  parish: ParishTenant;
  classes: ParishClass[];
  inviterName: string;
}): Promise<SendInviteEmailResult> {
  const email = (params.invite.email || '').trim().toLowerCase();
  if (!email) {
    return {
      ok: false,
      code: 'NOT_EMAIL',
      error: 'Lời mời này dùng Số điện thoại, hãy chia sẻ link qua Zalo / SMS.',
    };
  }

  const fbUser = auth.currentUser;
  if (!fbUser) {
    return {
      ok: false,
      code: 'LOCAL_DEMO_MODE',
      error: 'Vui lòng đăng nhập Google (tài khoản Quản trị viên) để gửi email tự động.',
    };
  }

  try {
    const idToken = await fbUser.getIdToken();
    const resp = await fetch('/api/send-invite', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        inviteId: params.invite.id,
        parishId: params.parish.id,
        parishName: params.parish.name,
        parishDiocese: params.parish.diocese,
        recipientEmail: email,
        role: params.invite.role,
        roleLabel: ROLE_META[params.invite.role]?.label || params.invite.role,
        scopeSummary: describeInviteScope(params.invite, params.classes),
        inviterName: params.inviterName,
        note: params.invite.note || '',
      }),
    });

    const data = (await resp.json().catch(() => ({}))) as SendInviteEmailResult;
    if (!resp.ok || !data.ok) {
      return {
        ok: false,
        code: data.code || `HTTP_${resp.status}`,
        error: data.error || 'Không thể gửi email mời lúc này.',
      };
    }
    return { ok: true, sentAt: data.sentAt || new Date().toISOString() };
  } catch {
    return {
      ok: false,
      code: 'NETWORK_ERROR',
      error: 'Không kết nối được máy chủ gửi email. Hãy thử lại hoặc chia sẻ link qua Zalo.',
    };
  }
}
