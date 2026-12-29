import { readFileSync } from 'node:fs';
import nodemailer from 'nodemailer';

interface FirebaseWebConfig {
  apiKey: string;
  projectId: string;
  firestoreDatabaseId?: string;
}

const DEFAULT_FIREBASE_CONFIG: FirebaseWebConfig = {
  apiKey: 'AIzaSyAQj4r5hUUE_M48jvKfMnf_-DE3fZh0b5Y',
  projectId: 'imposing-year-n4flp',
  firestoreDatabaseId: 'tntt-thuan-phat-db',
};

let firebaseConfig: FirebaseWebConfig = DEFAULT_FIREBASE_CONFIG;
try {
  const raw = readFileSync(new URL('../firebase-applet-config.json', import.meta.url), 'utf8');
  firebaseConfig = { ...DEFAULT_FIREBASE_CONFIG, ...(JSON.parse(raw) as Partial<FirebaseWebConfig>) };
} catch {
  firebaseConfig = DEFAULT_FIREBASE_CONFIG;
}

interface ApiRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: () => void;
}

interface SendInvitePayload {
  inviteId: string;
  parishId: string;
  parishName: string;
  parishDiocese?: string;
  recipientEmail: string;
  role: string;
  roleLabel: string;
  scopeSummary: string;
  inviterName?: string;
  note?: string;
}

const BOOTSTRAP_SUPER_ADMIN_EMAIL = 'locnguyenphuocloc67@gmail.com';
const DEFAULT_APP_ORIGIN = 'https://tntt-thuan-phat.vercel.app';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getHeader(req: ApiRequest, name: string): string {
  const val = req.headers[name.toLowerCase()];
  if (Array.isArray(val)) return val[0] || '';
  return val || '';
}

function resolveSafeAppOrigin(req: ApiRequest): string {
  const envOrigin = (process.env.APP_PUBLIC_URL || '').trim().replace(/\/+$/, '');
  if (envOrigin && /^https:\/\/[a-z0-9.-]+$/i.test(envOrigin)) {
    return envOrigin;
  }
  const reqOrigin = getHeader(req, 'origin').trim().replace(/\/+$/, '');
  if (
    reqOrigin &&
    (/^https:\/\/tntt-thuan-phat[a-z0-9-]*\.vercel\.app$/i.test(reqOrigin) ||
      /^http:\/\/localhost:\d+$/i.test(reqOrigin))
  ) {
    return reqOrigin;
  }
  return DEFAULT_APP_ORIGIN;
}

async function verifyFirebaseCaller(idToken: string): Promise<{
  uid: string;
  email: string;
  emailVerified: boolean;
} | null> {
  const apiKey = process.env.FIREBASE_WEB_API_KEY || firebaseConfig.apiKey;
  const resp = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    },
  );
  if (!resp.ok) return null;
  const data = (await resp.json()) as {
    users?: Array<{
      localId?: string;
      email?: string;
      emailVerified?: boolean;
    }>;
  };
  const user = data.users?.[0];
  if (!user?.localId) return null;
  return {
    uid: user.localId,
    email: (user.email || '').trim().toLowerCase(),
    emailVerified: Boolean(user.emailVerified),
  };
}

async function isAuthorizedParishAdmin(
  idToken: string,
  caller: { uid: string; email: string; emailVerified: boolean },
  parishId: string,
): Promise<boolean> {
  if (caller.emailVerified && caller.email === BOOTSTRAP_SUPER_ADMIN_EMAIL) {
    return true;
  }

  const projectId = firebaseConfig.projectId;
  const dbId = firebaseConfig.firestoreDatabaseId || '(default)';
  const docId = `${parishId}__${caller.uid}`;
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId,
  )}/databases/${encodeURIComponent(dbId)}/documents/parish_members/${encodeURIComponent(docId)}`;

  const resp = await fetch(url, {
    method: 'GET',
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!resp.ok) return false;
  const doc = (await resp.json()) as {
    fields?: {
      status?: { stringValue?: string };
      role?: { stringValue?: string };
    };
  };
  const status = doc.fields?.status?.stringValue || '';
  const role = doc.fields?.role?.stringValue || '';
  return status === 'ACTIVE' && (role === 'SUPER_ADMIN' || role === 'ADMIN');
}

function buildEmailHtml(params: {
  parishName: string;
  parishDiocese: string;
  recipientEmail: string;
  roleLabel: string;
  scopeSummary: string;
  inviterName: string;
  note: string;
  inviteUrl: string;
}): string {
  const safeParish = escapeHtml(params.parishName);
  const safeDiocese = escapeHtml(params.parishDiocese);
  const safeEmail = escapeHtml(params.recipientEmail);
  const safeRole = escapeHtml(params.roleLabel);
  const safeScope = escapeHtml(params.scopeSummary);
  const safeInviter = escapeHtml(params.inviterName);
  const safeNote = escapeHtml(params.note);
  const safeUrl = escapeHtml(params.inviteUrl);

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Lời mời tham gia ${safeParish}</title>
</head>
<body style="margin:0;padding:0;background-color:#F2F2F7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1C1C1E;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F2F2F7;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;background-color:#FFFFFF;border-radius:20px;overflow:hidden;border:1px solid #E5E5EA;">
          <tr>
            <td style="background-color:#B91C1C;padding:24px 24px 20px;color:#FFFFFF;">
              <div style="font-size:12px;font-weight:600;letter-spacing:0.6px;text-transform:uppercase;opacity:0.9;">
                Lời mời tham gia hệ thống
              </div>
              <div style="font-size:22px;font-weight:700;margin-top:6px;line-height:1.3;">
                ${safeParish}
              </div>
              ${
                safeDiocese
                  ? `<div style="font-size:13px;margin-top:4px;opacity:0.9;">${safeDiocese}</div>`
                  : ''
              }
            </td>
          </tr>

          <tr>
            <td style="padding:24px;">
              <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#1C1C1E;">
                Chào anh/chị,
              </p>
              <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#3A3A3C;">
                <strong>${safeInviter}</strong> đã mời bạn tham gia quản lý và điểm danh Thiếu Nhi trên nền tảng <strong>${safeParish}</strong>. Quyền truy cập của bạn đã được phân sẵn cho email <strong>${safeEmail}</strong>:
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F8F8FA;border-radius:14px;border:1px solid #ECECF0;margin-bottom:20px;">
                <tr>
                  <td style="padding:14px 16px;border-bottom:1px solid #ECECF0;font-size:13px;color:#636366;width:36%;">
                    Vai trò
                  </td>
                  <td style="padding:14px 16px;border-bottom:1px solid #ECECF0;font-size:14px;font-weight:700;color:#1C1C1E;">
                    ${safeRole}
                  </td>
                </tr>
                <tr>
                  <td style="padding:14px 16px;${safeNote ? 'border-bottom:1px solid #ECECF0;' : ''}font-size:13px;color:#636366;">
                    Phạm vi phụ trách
                  </td>
                  <td style="padding:14px 16px;${safeNote ? 'border-bottom:1px solid #ECECF0;' : ''}font-size:14px;font-weight:600;color:#1C1C1E;">
                    ${safeScope}
                  </td>
                </tr>
                ${
                  safeNote
                    ? `<tr>
                  <td style="padding:14px 16px;font-size:13px;color:#636366;">
                    Lời nhắn
                  </td>
                  <td style="padding:14px 16px;font-size:14px;color:#3A3A3C;">
                    ${safeNote}
                  </td>
                </tr>`
                    : ''
                }
              </table>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="center" style="padding:4px 0 18px;">
                    <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:#B91C1C;color:#FFFFFF;text-decoration:none;font-size:15px;font-weight:700;padding:14px 28px;border-radius:999px;">
                      Truy cập &amp; Đăng nhập ngay
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 10px;font-size:13px;line-height:1.55;color:#636366;">
                <strong>Hướng dẫn nhanh:</strong> Nhấn nút bên trên, sau đó chọn <strong>Đăng nhập với Google</strong> bằng đúng địa chỉ <strong>${safeEmail}</strong>. Hệ thống sẽ tự động kích hoạt quyền và hiển thị đúng lớp phụ trách mà không cần chờ duyệt.
              </p>

              <p style="margin:14px 0 0;font-size:12px;line-height:1.5;color:#8E8E93;word-break:break-all;">
                Nếu nút không mở được, sao chép đường dẫn này dán vào trình duyệt:<br />
                <a href="${safeUrl}" style="color:#B91C1C;text-decoration:underline;">${safeUrl}</a>
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding:14px 24px;background-color:#FAFAFC;border-top:1px solid #ECECF0;font-size:12px;color:#8E8E93;text-align:center;">
              Email được gửi tự động từ hệ thống quản lý ${safeParish}.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS');
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ ok: false, code: 'METHOD_NOT_ALLOWED', error: 'Chỉ hỗ trợ POST.' });
    return;
  }

  try {
    const authHeader = getHeader(req, 'authorization');
    const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!idToken) {
      res.status(401).json({
        ok: false,
        code: 'UNAUTHENTICATED',
        error: 'Vui lòng đăng nhập bằng tài khoản Quản trị viên trước khi gửi email mời.',
      });
      return;
    }

    const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}) as Partial<SendInvitePayload>;
    const recipientEmail = (body.recipientEmail || '').trim().toLowerCase();
    const parishId = (body.parishId || '').trim();
    const inviteId = (body.inviteId || '').trim();
    const parishName = (body.parishName || 'Đoàn TNTT Thuận Phát').trim().slice(0, 120);
    const parishDiocese = (body.parishDiocese || '').trim().slice(0, 120);
    const role = (body.role || 'CATECHIST').trim().slice(0, 40);
    const roleLabel = (body.roleLabel || 'Huynh Trưởng / GLV').trim().slice(0, 80);
    const scopeSummary = (body.scopeSummary || 'Theo phân công').trim().slice(0, 240);
    const inviterName = (body.inviterName || 'Ban Điều Hành').trim().slice(0, 100);
    const note = (body.note || '').trim().slice(0, 400);

    if (!recipientEmail || !EMAIL_RE.test(recipientEmail) || recipientEmail.length > 160) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_EMAIL',
        error: 'Địa chỉ email người nhận không hợp lệ.',
      });
      return;
    }

    if (!parishId || !inviteId) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_PAYLOAD',
        error: 'Thiếu thông tin Giáo xứ hoặc mã lời mời.',
      });
      return;
    }

    // 1. Cryptographically verify Firebase ID Token via Google Identity Toolkit
    const caller = await verifyFirebaseCaller(idToken);
    if (!caller) {
      res.status(401).json({
        ok: false,
        code: 'INVALID_TOKEN',
        error: 'Phiên đăng nhập đã hết hạn. Vui lòng tải lại trang hoặc đăng nhập lại.',
      });
      return;
    }

    // 2. Verify caller is SuperAdmin or Active Admin of this Parish
    const authorized = await isAuthorizedParishAdmin(idToken, caller, parishId);
    if (!authorized) {
      res.status(403).json({
        ok: false,
        code: 'FORBIDDEN',
        error: 'Chỉ SuperAdmin hoặc Ban Điều Hành mới có quyền gửi email lời mời.',
      });
      return;
    }

    // 3. Check Gmail SMTP credentials configured on Vercel
    const gmailUser = (process.env.GMAIL_USER || '').trim();
    const gmailAppPassword = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
    if (!gmailUser || !gmailAppPassword) {
      res.status(503).json({
        ok: false,
        code: 'SMTP_NOT_CONFIGURED',
        error:
          'Chưa cấu hình GMAIL_USER và GMAIL_APP_PASSWORD trên Vercel. Lời mời đã được lưu — bạn có thể chia sẻ link qua Zalo ngay hoặc cấu hình Gmail App Password để gửi mail tự động.',
      });
      return;
    }

    // 4. Construct safe server-controlled deep-link
    const origin = resolveSafeAppOrigin(req);
    const url = new URL(origin);
    url.searchParams.set('parish', parishId);
    url.searchParams.set('invite', inviteId);
    url.searchParams.set('email', recipientEmail);
    url.searchParams.set('role', role);
    const inviteUrl = url.toString();

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: gmailUser,
        pass: gmailAppPassword,
      },
    });

    const subject = `[${parishName}] Lời mời tham gia hệ thống (${roleLabel})`;
    const html = buildEmailHtml({
      parishName,
      parishDiocese,
      recipientEmail,
      roleLabel,
      scopeSummary,
      inviterName,
      note,
      inviteUrl,
    });
    const text = [
      `Lời mời tham gia ${parishName}`,
      '',
      `${inviterName} đã mời bạn tham gia hệ thống quản lý Thiếu Nhi (${parishName}).`,
      `- Email được cấp quyền: ${recipientEmail}`,
      `- Vai trò: ${roleLabel}`,
      `- Phạm vi phụ trách: ${scopeSummary}`,
      note ? `- Lời nhắn: ${note}` : '',
      '',
      `Truy cập và đăng nhập Google bằng đúng email ${recipientEmail} tại đây:`,
      inviteUrl,
    ]
      .filter(Boolean)
      .join('\n');

    const info = await transporter.sendMail({
      from: `"${parishName.replace(/"/g, '')}" <${gmailUser}>`,
      to: recipientEmail,
      replyTo: caller.email || gmailUser,
      subject,
      text,
      html,
    });

    res.status(200).json({
      ok: true,
      messageId: info.messageId,
      sentAt: new Date().toISOString(),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định khi gửi email.';
    console.error('[api/send-invite] Failed:', message);
    res.status(500).json({
      ok: false,
      code: 'SEND_FAILED',
      error: `Không thể gửi email lúc này (${message.slice(0, 120)}). Vui lòng kiểm tra lại Gmail App Password trên Vercel.`,
    });
  }
}
