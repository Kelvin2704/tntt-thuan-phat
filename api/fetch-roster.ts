const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

function isBlockedHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === 'localhost' || h === '::1' || h.endsWith('.local') || h.endsWith('.internal')) return true;
  if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(h)) return true;
  return false;
}

function normalizeFetchTarget(rawUrl: string): {
  targetUrl: string;
  hintExt: 'pdf' | 'csv' | 'xlsx' | null;
  defaultName: string;
} {
  const trimmed = rawUrl.trim();
  const parsed = new URL(trimmed);

  // Google Sheets -> CSV export
  const sheetMatch = trimmed.match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/i);
  if (sheetMatch) {
    const id = sheetMatch[1];
    const gidMatch = trimmed.match(/[?&#]gid=(\d+)/i);
    const gid = gidMatch ? `&gid=${gidMatch[1]}` : '';
    return {
      targetUrl: `https://docs.google.com/spreadsheets/d/${id}/export?format=csv${gid}`,
      hintExt: 'csv',
      defaultName: 'Danh_sach_Google_Sheets.csv',
    };
  }

  // Google Drive file link -> Direct download
  const driveFileMatch =
    trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i) ||
    trimmed.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/i);
  if (driveFileMatch) {
    const id = driveFileMatch[1];
    return {
      targetUrl: `https://drive.google.com/uc?export=download&id=${id}`,
      hintExt: null,
      defaultName: 'Danh_sach_Google_Drive',
    };
  }

  // Dropbox shared link -> force download
  if (parsed.hostname.includes('dropbox.com')) {
    parsed.searchParams.set('dl', '1');
    const base = decodeURIComponent(parsed.pathname.split('/').pop() || 'Danh_sach_Dropbox');
    const low = base.toLowerCase();
    return {
      targetUrl: parsed.toString(),
      hintExt: low.endsWith('.pdf') ? 'pdf' : low.endsWith('.xlsx') || low.endsWith('.xls') ? 'xlsx' : low.endsWith('.csv') ? 'csv' : null,
      defaultName: base,
    };
  }

  const pathBase = decodeURIComponent(parsed.pathname.split('/').filter(Boolean).pop() || 'Danh_sach_tu_link');
  const lower = pathBase.toLowerCase();
  return {
    targetUrl: parsed.toString(),
    hintExt: lower.endsWith('.pdf') ? 'pdf' : lower.endsWith('.xlsx') || lower.endsWith('.xls') ? 'xlsx' : lower.endsWith('.csv') ? 'csv' : null,
    defaultName: pathBase,
  };
}

function extractFilenameFromDisposition(header: string | null, fallback: string): string {
  if (!header) return fallback;
  const utf8Match = header.match(/filename\*=UTF-8''([^;\s]+)/i);
  if (utf8Match) {
    try {
      return decodeURIComponent(utf8Match[1]);
    } catch {
      // ignore
    }
  }
  const plainMatch = header.match(/filename="?([^";\n]+)"?/i);
  return plainMatch ? plainMatch[1].trim() : fallback;
}

function jsonError(error: string, status: number): Response {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

export async function GET(request: Request): Promise<Response> {
  const reqUrl = new URL(request.url);
  const rawUrl = (reqUrl.searchParams.get('url') || '').trim();
  if (!rawUrl) {
    return jsonError('Vui lòng nhập đường dẫn hợp lệ.', 400);
  }

  let parsedInput: URL;
  try {
    parsedInput = new URL(rawUrl);
  } catch {
    return jsonError('Đường dẫn không đúng định dạng URL (cần bắt đầu bằng https://).', 400);
  }

  if (parsedInput.protocol !== 'https:' && parsedInput.protocol !== 'http:') {
    return jsonError('Chỉ hỗ trợ đường dẫn http:// hoặc https://.', 400);
  }

  if (isBlockedHost(parsedInput.hostname)) {
    return jsonError('Đường dẫn nội bộ không được phép truy cập.', 403);
  }

  try {
    const { targetUrl, hintExt, defaultName } = normalizeFetchTarget(rawUrl);
    const upstream = await fetch(targetUrl, {
      redirect: 'follow',
      headers: {
        'User-Agent': 'TNTT-ThuanPhat-RosterImporter/1.0',
        Accept: 'application/pdf,text/csv,text/plain,*/*',
      },
    });

    if (!upstream.ok) {
      return jsonError(
        upstream.status === 401 || upstream.status === 403
          ? 'Đường dẫn bị khóa quyền truy cập. Hãy bật chế độ "Bất kỳ ai có đường liên kết đều xem được" rồi thử lại.'
          : `Không thể tải dữ liệu từ đường dẫn (mã lỗi ${upstream.status}).`,
        upstream.status === 401 || upstream.status === 403 ? 403 : 400,
      );
    }

    const contentLength = Number(upstream.headers.get('content-length') || 0);
    if (contentLength > MAX_BYTES) {
      return jsonError('Tệp quá lớn (giới hạn tối đa 10 MB).', 413);
    }

    const arrayBuf = await upstream.arrayBuffer();
    if (arrayBuf.byteLength > MAX_BYTES) {
      return jsonError('Tệp quá lớn (giới hạn tối đa 10 MB).', 413);
    }

    const bytes = new Uint8Array(arrayBuf);
    const contentType = (upstream.headers.get('content-type') || '').toLowerCase();
    const isPdfMagic =
      bytes.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
    const isZipMagic =
      bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
    const isOleMagic =
      bytes.length >= 4 && bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0;

    const headText = new TextDecoder('utf-8', { fatal: false }).decode(bytes.subarray(0, 512)).trim().toLowerCase();
    if (
      !isPdfMagic &&
      !isZipMagic &&
      !isOleMagic &&
      (contentType.includes('text/html') || headText.startsWith('<!doctype html') || headText.startsWith('<html'))
    ) {
      return jsonError(
        'Đường dẫn trả về trang web/đăng nhập thay vì file Excel/PDF/CSV. Nếu dùng Google Drive hoặc Google Sheets, hãy bật chia sẻ công khai ("Bất kỳ ai có đường liên kết đều xem được").',
        403,
      );
    }

    const isPdf = isPdfMagic || contentType.includes('application/pdf') || hintExt === 'pdf';
    const isExcel =
      !isPdf &&
      (isZipMagic ||
        isOleMagic ||
        hintExt === 'xlsx' ||
        contentType.includes('spreadsheetml') ||
        contentType.includes('ms-excel'));
    const format: 'pdf' | 'xlsx' | 'csv' = isPdf ? 'pdf' : isExcel ? 'xlsx' : 'csv';
    const filename = extractFilenameFromDisposition(upstream.headers.get('content-disposition'), defaultName);

    return new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': isPdf
          ? 'application/pdf'
          : isExcel
            ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            : 'text/csv; charset=utf-8',
        'X-Roster-Format': format,
        'X-Roster-Filename': encodeURIComponent(filename),
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Lỗi kết nối';
    return jsonError(`Không thể kết nối tới đường dẫn (${msg}).`, 502);
  }
}
