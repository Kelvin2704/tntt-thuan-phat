import { PERSON_TYPES } from '../data/constants';
import type {
  EnrichedImportData,
  ParishClass,
  ParsedImportRaw,
  Person,
  PersonType,
  RawImportedStudent,
  StaffImportPreview,
  StudentDivisionCode,
  StudentImportPreview,
} from '../types/parish';
import { generateNextUserId, getFullName, normalizeVi } from './formatters';

function normalizeDirectUrl(rawUrl: string): { url: string; defaultName: string; hintPdf: boolean } {
  const trimmed = rawUrl.trim();
  const sheetMatch = trimmed.match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/i);
  if (sheetMatch) {
    const gidMatch = trimmed.match(/[?&#]gid=(\d+)/i);
    const gid = gidMatch ? `&gid=${gidMatch[1]}` : '';
    return {
      url: `https://docs.google.com/spreadsheets/d/${sheetMatch[1]}/export?format=csv${gid}`,
      defaultName: 'Danh_sach_Google_Sheets.csv',
      hintPdf: false,
    };
  }
  const driveMatch =
    trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i) ||
    trimmed.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/i);
  if (driveMatch) {
    return {
      url: `https://drive.google.com/uc?export=download&id=${driveMatch[1]}`,
      defaultName: 'Danh_sach_Google_Drive',
      hintPdf: false,
    };
  }
  const parsed = new URL(trimmed);
  const name = decodeURIComponent(parsed.pathname.split('/').filter(Boolean).pop() || 'Danh_sach_tu_link');
  return { url: trimmed, defaultName: name, hintPdf: name.toLowerCase().endsWith('.pdf') };
}

export async function fetchAndParseRosterUrlSheets(
  rawUrl: string,
): Promise<Array<{ sheetName: string; data: ParsedImportRaw }>> {
  const trimmed = rawUrl.trim();
  if (!/^https?:\/\//i.test(trimmed)) {
    throw new Error('Đường dẫn cần bắt đầu bằng https:// hoặc http://');
  }

  let response: Response | null = null;
  let filename = '';
  let formatHint: string | null = null;

  // Prefer Vercel serverless proxy (solves CORS for Google Sheets, Google Drive, and external links)
  try {
    const proxyRes = await fetch(`/api/fetch-roster?url=${encodeURIComponent(trimmed)}`);
    if (proxyRes.status !== 404) {
      if (!proxyRes.ok) {
        let msg = `Không thể tải dữ liệu (lỗi ${proxyRes.status}).`;
        try {
          const j = (await proxyRes.json()) as { error?: string };
          if (j?.error) msg = j.error;
        } catch {
          // keep default message
        }
        throw new Error(msg);
      }
      response = proxyRes;
      formatHint = proxyRes.headers.get('X-Roster-Format');
      const hdrName = proxyRes.headers.get('X-Roster-Filename');
      if (hdrName) {
        try {
          filename = decodeURIComponent(hdrName);
        } catch {
          filename = hdrName;
        }
      }
    }
  } catch (err) {
    if (err instanceof Error && !err.message.includes('Failed to fetch')) {
      throw err;
    }
  }

  // Fallback for local vite dev (when /api/fetch-roster is unavailable)
  const norm = normalizeDirectUrl(trimmed);
  if (!filename) filename = norm.defaultName;
  if (!response) {
    try {
      const directRes = await fetch(norm.url);
      if (!directRes.ok) throw new Error(`Không thể tải file trực tiếp (lỗi ${directRes.status}).`);
      response = directRes;
    } catch {
      throw new Error(
        'Trình duyệt bị chặn CORS khi tải trực tiếp đường dẫn này. Khi chạy trên Vercel, hệ thống sẽ tự tải qua máy chủ trung gian.',
      );
    }
  }

  const buf = await response.arrayBuffer();
  const bytes = new Uint8Array(buf);
  const isPdfMagic =
    bytes.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
  const isZipMagic =
    bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
  const isOleMagic =
    bytes.length >= 4 && bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0;
  const ct = (response.headers.get('content-type') || '').toLowerCase();
  const lowerName = filename.toLowerCase();
  const isPdf = isPdfMagic || formatHint === 'pdf' || ct.includes('application/pdf') || norm.hintPdf;
  const isExcel =
    isZipMagic ||
    isOleMagic ||
    formatHint === 'xlsx' ||
    ct.includes('spreadsheetml') ||
    ct.includes('ms-excel') ||
    lowerName.endsWith('.xlsx') ||
    lowerName.endsWith('.xls');

  if (isPdf) {
    const data = await parseParishPdf(buf, filename);
    return data.students.length ? [{ sheetName: '', data }] : [];
  }
  if (isExcel) {
    return parseParishExcelSheets(buf, filename);
  }
  const text = new TextDecoder('utf-8').decode(bytes);
  if (/^\s*<!doctype\s+html|^\s*<html/i.test(text)) {
    throw new Error(
      'Đường dẫn trả về trang web/đăng nhập. Hãy bật chia sẻ công khai ("Bất kỳ ai có đường liên kết đều xem được") trên Google Sheets / Google Drive.',
    );
  }
  const data = parseParishCsv(text, filename);
  return data.students.length ? [{ sheetName: '', data }] : [];
}

export async function fetchAndParseRosterUrl(rawUrl: string): Promise<ParsedImportRaw> {
  const sheets = await fetchAndParseRosterUrlSheets(rawUrl);
  if (sheets.length > 0) return sheets[0].data;
  return {
    sourceFile: rawUrl,
    className: 'Lớp nhập từ đường dẫn',
    ...inferDivisionGrade('Lớp nhập từ đường dẫn'),
    room: 'Nhà Mục Vụ',
    staffRaw: [],
    students: [],
  };
}

export function downloadStandardTemplateCsv(): void {
  const headers = [
    'STT',
    'User ID (Để trống nếu mới)',
    'Tên Thánh',
    'Họ & Tên đệm',
    'Tên',
    'Giới tính',
    'Ngày sinh',
    'Nơi sinh',
    'Ngày Rửa Tội',
    'Nơi Rửa Tội',
    'Ngày Rước Lễ',
    'Nơi Rước Lễ',
    'Ngày Thêm Sức',
    'Nơi Thêm Sức',
    'Họ tên Cha',
    'Họ tên Mẹ',
    'Điện thoại',
    'Địa chỉ',
    'Lớp cũ',
  ];
  const sampleRows = [
    [
      '1',
      '',
      'Maria',
      'Nguyễn Minh',
      'Anh',
      'Nữ',
      '14/03/2015',
      'TP.HCM',
      '20/05/2015',
      'GX Thuận Phát',
      '08/06/2025',
      'GX Thuận Phát',
      '',
      '',
      'Giuse Nguyễn Hoàng Long',
      'Maria Phạm Thị Dung',
      '0908123451',
      '125 Lâm Văn Bền, P. Tân Kiểng, Q7',
      'Ấu 2A',
    ],
    [
      '2',
      '',
      'Giuse',
      'Trần Gia',
      'Bảo',
      'Nam',
      '22/08/2015',
      'TP.HCM',
      '18/10/2015',
      'GX Thuận Phát',
      '08/06/2025',
      'GX Thuận Phát',
      '',
      '',
      'Phêrô Trần Văn Lâm',
      'Anna Lê Thị Hồng',
      '0913456782',
      '48 Đường số 15, P. Tân Quy, Q7',
      'Ấu 2A',
    ],
  ];
  const esc = (v: string) => `"${String(v || '').replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(','), ...sampleRows.map((r) => r.map(esc).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Template_Danh_Sach_Lop_GX_Thuan_Phat.csv';
  a.click();
  URL.revokeObjectURL(url);
}

function titleCaseVi(str: string): string {
  return (str || '')
    .trim()
    .split(/\s+/)
    .map((w) => {
      if (/^\d+[a-zA-Z]$/.test(w)) return w.toUpperCase();
      return w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : '';
    })
    .join(' ');
}

export function inferDivisionGrade(className: string): {
  division: StudentDivisionCode;
  gradeId: string;
  short: string;
} {
  const n = normalizeVi(className);
  let division: StudentDivisionCode = 'NGHIA_SI';
  let gradeId = 'g-ns2';
  const lvl = n.includes('3') ? '3' : n.includes('2') ? '2' : '1';
  if (n.includes('khai tam') || n.includes('chien con')) {
    division = 'CHIEN_CON';
    gradeId = `g-cc${lvl}`;
  } else if (n.includes('ruoc le') || n.includes('xung toi') || n.includes('au nhi') || /\bau\s*\d/.test(n)) {
    division = 'AU_NHI';
    gradeId = `g-au${lvl}`;
  } else if (n.includes('them suc') || n.includes('thieu nhi')) {
    division = 'THIEU_NHI';
    gradeId = `g-ts${lvl}`;
  } else if (n.includes('vao doi') || n.includes('hiep si') || n.includes('ktvd')) {
    division = 'HIEP_SI';
    gradeId = `g-hs${lvl}`;
  } else if (n.includes('bao dong') || n.includes('nghia si')) {
    division = 'NGHIA_SI';
    gradeId = n.includes('1') ? 'g-ns1' : n.includes('3') ? 'g-ns3' : 'g-ns2';
  }
  const shortMatch = className.match(/(\d[A-Za-z]?)$/);
  const short = n.includes('dac biet')
    ? 'ĐB'
    : shortMatch
      ? shortMatch[1].toUpperCase()
      : className.slice(-2).toUpperCase();
  return { division, gradeId, short };
}

async function browserInflate(uint8: Uint8Array): Promise<Uint8Array> {
  const tryMode = async (mode: 'deflate' | 'deflate-raw') => {
    const safeBytes = new Uint8Array(uint8);
    const stream = new Blob([safeBytes]).stream().pipeThrough(new DecompressionStream(mode));
    const res = await new Response(stream).arrayBuffer();
    return new Uint8Array(res);
  };
  try {
    return await tryMode('deflate');
  } catch {
    return await tryMode('deflate-raw');
  }
}

function pdfUnescapeBytes(bytes: number[]): number[] {
  const out: number[] = [];
  for (let i = 0; i < bytes.length; i++) {
    if (bytes[i] === 0x5c && i + 1 < bytes.length) {
      const n = bytes[++i];
      if (n === 0x6e) out.push(0x0a);
      else if (n === 0x72) out.push(0x0d);
      else if (n === 0x74) out.push(0x09);
      else if (n === 0x62) out.push(0x08);
      else if (n === 0x66) out.push(0x0c);
      else if (n >= 0x30 && n <= 0x37) {
        let oct = String.fromCharCode(n);
        for (let k = 0; k < 2 && i + 1 < bytes.length && bytes[i + 1] >= 0x30 && bytes[i + 1] <= 0x37; k++) {
          oct += String.fromCharCode(bytes[++i]);
        }
        out.push(parseInt(oct, 8) & 0xff);
      } else out.push(n);
    } else out.push(bytes[i]);
  }
  return out;
}

function pdfParseCmap(text: string): Map<number, string> {
  const map = new Map<number, string>();
  const hexToStr = (h: string) => {
    let s = '';
    for (let i = 0; i < h.length; i += 4) s += String.fromCharCode(parseInt(h.slice(i, i + 4), 16));
    return s;
  };
  for (const blk of text.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
    for (const m of blk[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g)) {
      map.set(parseInt(m[1], 16), hexToStr(m[2]));
    }
  }
  for (const blk of text.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    for (const m of blk[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*(?:<([0-9A-Fa-f]+)>|\[([^\]]+)\])/g)) {
      const a = parseInt(m[1], 16);
      const b = parseInt(m[2], 16);
      if (m[3]) {
        let dst = parseInt(m[3], 16);
        for (let k = a; k <= b; k++) map.set(k, String.fromCharCode(dst++));
      } else if (m[4]) {
        const arr = [...m[4].matchAll(/<([0-9A-Fa-f]+)>/g)].map((x) => hexToStr(x[1]));
        for (let k = a, idx = 0; k <= b && idx < arr.length; k++, idx++) map.set(k, arr[idx]);
      }
    }
  }
  return map;
}

function bytesToLatin1(u8: Uint8Array): string {
  let out = '';
  const chunk = 0x8000;
  for (let i = 0; i < u8.length; i += chunk) {
    out += String.fromCharCode(...u8.subarray(i, i + chunk));
  }
  return out;
}

export async function parseParishPdf(arrayBuffer: ArrayBuffer, fileName = ''): Promise<ParsedImportRaw> {
  const buf = new Uint8Array(arrayBuffer);
  const latin = bytesToLatin1(buf);
  const objMap = new Map<string, { start: number; end: number; body: string }>();
  const reObj = /(\d+)\s+0\s+obj\b/g;
  let mo: RegExpExecArray | null;
  while ((mo = reObj.exec(latin))) {
    const id = mo[1];
    const endIdx = latin.indexOf('endobj', mo.index);
    if (endIdx < 0) break;
    objMap.set(id, { start: mo.index, end: endIdx, body: latin.slice(mo.index, endIdx) });
  }

  const fontToCmap = new Map<string, string>();
  for (const [id, o] of objMap) {
    const m = o.body.match(/\/ToUnicode\s+(\d+)\s+0\s+R/);
    if (m) fontToCmap.set(id, m[1]);
  }
  const pageFontMaps: Record<string, string> = {};
  for (const [, o] of objMap) {
    for (const fm of o.body.matchAll(/\/(Font\d+|F\d+)\s+(\d+)\s+0\s+R/g)) {
      const cmapId = fontToCmap.get(fm[2]);
      if (cmapId) pageFontMaps[fm[1]] = cmapId;
    }
  }

  const cmaps = new Map<string, Map<number, string>>();
  const textStreams: string[] = [];
  for (const [id, o] of objMap) {
    const sIdx = o.body.indexOf('stream');
    if (sIdx < 0) continue;
    const dictHead = o.body.slice(0, sIdx);
    if (dictHead.includes('/Image')) continue;
    let dataStart = o.start + sIdx + 6;
    if (buf[dataStart] === 0x0d && buf[dataStart + 1] === 0x0a) dataStart += 2;
    else if (buf[dataStart] === 0x0a) dataStart += 1;
    const eIdx = o.body.lastIndexOf('endstream');
    if (eIdx < 0) continue;
    let dataEnd = o.start + eIdx;
    while (dataEnd > dataStart && (buf[dataEnd - 1] === 0x0a || buf[dataEnd - 1] === 0x0d)) dataEnd--;
    const rawSlice = buf.subarray(dataStart, dataEnd);
    let decTxt = '';
    if (dictHead.includes('/FlateDecode')) {
      try {
        const dec = await browserInflate(rawSlice);
        decTxt = bytesToLatin1(dec);
      } catch {
        continue;
      }
    } else {
      decTxt = bytesToLatin1(rawSlice);
    }
    if (decTxt.includes('begincmap')) cmaps.set(id, pdfParseCmap(decTxt));
    else if (decTxt.includes('BT') && (decTxt.includes('Tj') || decTxt.includes('TJ')) && !decTxt.includes('OS/2')) {
      textStreams.push(decTxt);
    }
  }

  const decodeBytes = (rawBytes: number[], cmap: Map<number, string> | null) => {
    const u = pdfUnescapeBytes(rawBytes);
    if (cmap && cmap.size > 0 && u.length >= 2 && u.length % 2 === 0) {
      let s = '';
      for (let i = 0; i < u.length; i += 2) s += cmap.get((u[i] << 8) | u[i + 1]) ?? '';
      return s;
    }
    return u.map((b) => String.fromCharCode(b)).join('');
  };

  const items: Array<{ x: number; y: number; text: string }> = [];
  for (const s of textStreams) {
    let pos = 0;
    while (true) {
      const bt = s.indexOf('BT', pos);
      if (bt < 0) break;
      const et = s.indexOf('ET', bt);
      if (et < 0) break;
      const block = s.slice(bt, et);
      pos = et + 2;
      const fm = block.match(/\/(Font\d+|F\d+)\s+[\d.]+\s+Tf/);
      const tm = block.match(/([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+Tm/);
      if (!tm) continue;
      const x = parseFloat(tm[5]);
      const y = parseFloat(tm[6]);
      const cmap = fm && pageFontMaps[fm[1]] ? cmaps.get(pageFontMaps[fm[1]]) ?? null : null;
      let text = '';
      for (let i = 0; i < block.length; i++) {
        if (block[i] === '(') {
          let depth = 1;
          let j = i + 1;
          const bytes: number[] = [];
          while (j < block.length && depth > 0) {
            const ch = block.charCodeAt(j);
            if (ch === 0x5c && j + 1 < block.length) {
              bytes.push(ch, block.charCodeAt(j + 1));
              j += 2;
              continue;
            }
            if (ch === 0x28) depth++;
            else if (ch === 0x29) {
              depth--;
              if (depth === 0) break;
            }
            bytes.push(ch);
            j++;
          }
          text += decodeBytes(bytes, cmap);
          i = j;
        }
      }
      text = text.replace(/\s+/g, ' ').trim();
      if (text) items.push({ x, y, text });
    }
  }

  const sttHdr = items.find((it) => it.x < 60 && /^stt$/i.test(it.text));
  const hdrY = sttHdr ? sttHdr.y : 193;
  const headerTop = items.filter((it) => it.y < hdrY - 25);
  const colHdrItems = items.filter((it) => Math.abs(it.y - hdrY) <= 32);

  const titleItem = headerTop.find((it) => /DANH\s*S[ÁA]CH|L[ỚO]P/i.test(it.text));
  let className = titleItem
    ? titleItem.text.replace(/DANH\s*S[ÁA]CH\s*(THI[ẾE]U\s*NHI\s*)?L[ỚO]P\s*/i, '').trim()
    : fileName.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim();
  className = titleCaseVi(className) || 'Lớp mới từ PDF';

  const glvItem = headerTop.find((it) => /GLV|ph[ụu]\s*tr[áa]ch/i.test(it.text));
  const staffRaw = glvItem
    ? glvItem.text
        .replace(/^.*?:/, '')
        .split(/[,&;/]+/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const findHdrX = (regex: RegExp, fallback: number) => {
    const found = colHdrItems.find((it) => regex.test(normalizeVi(it.text)));
    return found ? found.x : fallback;
  };
  const xGender = findHdrX(/gioi|tinh/, 455);
  const xDob = findHdrX(/noi sinh/, 542);
  const xBap = findHdrX(/rua toi/, 697);
  const xFc = findHdrX(/ruoc le/, 844);
  const xCf = findHdrX(/them suc/, 1049);
  const xParents = findHdrX(/cha\s*me|phu huynh/, 1194);
  const xAddr = findHdrX(/dia chi/, 1653);
  const xPhone = findHdrX(/dien thoai|sdt/, 1936);
  const xPrev = findHdrX(/lop cu/, 2066);
  const xNote = findHdrX(/ghi chu/, 2173);

  const bGender = xGender - 10;
  const bDob = (xGender + xDob) / 2 + 12;
  const bBap = (xDob + xBap) / 2 + 15;
  const bFc = (xBap + xFc) / 2 + 30;
  const bCf = (xFc + xCf) / 2 + 45;
  const bParents = xParents - 24;
  const bAddr = xAddr > xParents + 120 ? (xParents + xAddr) / 2 + 20 : xParents + 250;
  const bPhone = xPhone > xAddr + 80 ? xPhone - 65 : xAddr + 220;
  const bPrev = xPrev > xPhone + 50 ? xPrev - 35 : xPhone + 95;
  const bNote = xNote > xPrev + 40 ? xNote - 10 : xPrev + 125;

  const isPhoneChunk = (t: string) => /^\s*0\d[\d\s.\-]{7,13}\s*$/.test(t);
  const isAddressChunk = (t: string) =>
    /(\d+\/\d+|đường|duong|huynh tan phat|lam van ben|tran xuan soan|nguyen thi thap|le van luong|bui van ba|nguyen van linh|phuong|p\.\s*[a-z]|quan\s*\d|q\.\s*\d|q\d|chung cu|cc\s|cu xa|khu pho|nha be)/i.test(
      normalizeVi(t),
    );

  const sttAnchors = items
    .filter((it) => it.x < 45 && it.y > hdrY + 25 && /^\d{1,3}$/.test(it.text))
    .sort((a, b) => a.y - b.y);

  const students: RawImportedStudent[] = sttAnchors
    .map((anc, idx) => {
      const prevY = idx > 0 ? sttAnchors[idx - 1].y : anc.y - 52;
      const nextY = idx + 1 < sttAnchors.length ? sttAnchors[idx + 1].y : anc.y + 52;
      const yMin = (anc.y + prevY) / 2;
      const yMax = (anc.y + nextY) / 2;
      const cells = items.filter((it) => it.y >= yMin && it.y < yMax).sort((a, b) => a.y - b.y || a.x - b.x);
      const byRange = (x1: number, x2: number) =>
        cells
          .filter((c) => c.x >= x1 && c.x < x2)
          .sort((a, b) => a.y - b.y || a.x - b.x)
          .map((c) => c.text);
      const splitDatePlace = (arr: string[]) => {
        const date = arr.find((t) => /\d{1,2}\/\d{1,2}\/\d{2,4}/.test(t)) || '';
        const parish = arr.filter((t) => t !== date).join(' ').trim();
        return { date, parish };
      };
      const dob = splitDatePlace(byRange(bDob, bBap));
      const bap = splitDatePlace(byRange(bBap, bFc));
      const fc = splitDatePlace(byRange(bFc, bCf));
      const cf = splitDatePlace(byRange(bCf, bParents));

      const rawParents = byRange(bParents, bAddr);
      const rawAddr = byRange(bAddr, bPhone);
      const rawPhone = byRange(bPhone, bPrev);
      const cleanParents: string[] = [];
      const cleanAddr: string[] = [];
      const phones: string[] = [];

      rawParents.forEach((t) => {
        if (isPhoneChunk(t)) phones.push(...(t.match(/0\d{8,11}/g) || []));
        else if (isAddressChunk(t)) cleanAddr.push(t);
        else cleanParents.push(t);
      });
      rawAddr.forEach((t) => {
        if (isPhoneChunk(t)) phones.push(...(t.match(/0\d{8,11}/g) || []));
        else cleanAddr.push(t);
      });
      rawPhone.forEach((t) => {
        const found = t.match(/0\d{8,11}/g);
        if (found) phones.push(...found);
      });

      const gTxt = byRange(bGender, bDob).join(' ');
      const nameEnd = bGender;
      const firstStart = Math.max(260, nameEnd - 105);
      return {
        saintName: byRange(35, 145).join(' '),
        lastMiddleName: byRange(145, firstStart).join(' '),
        firstName: byRange(firstStart, nameEnd).join(' '),
        gender: (/n[ữư]/i.test(gTxt) ? 'Nữ' : 'Nam') as 'Nam' | 'Nữ',
        dob: dob.date,
        birthPlace: dob.parish,
        sacraments: { baptism: bap, firstCommunion: fc, confirmation: cf },
        guardians: {
          father: (cleanParents[0] || '').replace(/,\s*$/, ''),
          mother: (cleanParents[1] || '').replace(/,\s*$/, ''),
          phones: [...new Set(phones)],
        },
        address: cleanAddr.join(' '),
        previousClass: byRange(bPrev, bNote).join(' '),
      };
    })
    .filter((s) => s.firstName || s.lastMiddleName);

  const inferred = inferDivisionGrade(className);
  return { sourceFile: fileName, className, ...inferred, room: 'Nhà Mục Vụ', staffRaw, students };
}

interface SheetMergeRange {
  s: { r: number; c: number };
  e: { r: number; c: number };
}

function splitDateAndPlace(raw: string | undefined): { date: string; parish: string } {
  const txt = String(raw || '').trim();
  if (!txt) return { date: '', parish: '' };
  const lines = txt
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length >= 2) {
    return {
      date: lines[0].replace(/\./g, '/'),
      parish: lines.slice(1).join(', '),
    };
  }
  const m = txt.match(/^(\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|\d{4})\s*[-–,]?\s*(.*)$/);
  if (m) {
    return {
      date: m[1].replace(/\./g, '/'),
      parish: (m[2] || '').trim(),
    };
  }
  return { date: '', parish: txt };
}

function splitParentsCell(raw: string | undefined): { father: string; mother: string } {
  const txt = String(raw || '').trim();
  if (!txt) return { father: '', mother: '' };
  const lines = txt
    .split(/\r?\n|;|(?<=,)\s*(?=[A-ZÀ-Ỹ])/)
    .map((l) => l.replace(/,\s*$/, '').trim())
    .filter(Boolean);
  return {
    father: lines[0] || '',
    mother: lines[1] || '',
  };
}

function extractPhonesFromCell(raw: string | undefined): string[] {
  const txt = String(raw || '').trim();
  if (!txt) return [];
  const out: string[] = [];
  const parts = txt.split(/[\r\n,;/]+/).map((p) => p.trim()).filter(Boolean);
  for (const p of parts) {
    const digits = p.replace(/\D/g, '');
    if (digits.length >= 9 && digits.length <= 12) {
      out.push(digits);
    } else {
      const matches = digits.match(/0\d{8,10}/g);
      if (matches) out.push(...matches);
    }
  }
  return Array.from(new Set(out));
}

function splitCombinedFullName(raw: string): {
  saintName: string;
  lastMiddleName: string;
  firstName: string;
} {
  const parts = raw.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { saintName: '', lastMiddleName: '', firstName: '' };
  if (parts.length === 1) return { saintName: '', lastMiddleName: '', firstName: parts[0] };
  const firstName = parts.pop() || '';
  return { saintName: '', lastMiddleName: parts.join(' '), firstName };
}

const HEADER_HINT_TOKENS = [
  'stt',
  'ten thanh',
  'ho & ten',
  'ho va ten',
  'ho ten',
  'gioi tinh',
  'ngay sinh',
  'nam sinh',
  'noi sinh',
  'rua toi',
  'ruoc le',
  'them suc',
  'cha me',
  'phu huynh',
  'dia chi',
  'dien thoai',
  'sdt',
  'lop cu',
  'user id',
  'ghi chu',
];

function scoreHeaderRow(row: string[]): number {
  let score = 0;
  for (const cell of row) {
    const n = normalizeVi(cell);
    if (!n || n.length > 60) continue;
    if (HEADER_HINT_TOKENS.some((tok) => n.includes(tok))) score++;
  }
  return score;
}

export function parseSmartTableRows(
  rows: string[][],
  merges: SheetMergeRange[] = [],
  sheetName = '',
  fileName = '',
): ParsedImportRaw {
  const cleanFileTitle = titleCaseVi(
    fileName
      .replace(/\.(xlsx|xls|csv|pdf)$/i, '')
      .replace(/^\d+[._\s-]*/i, '')
      .replace(/template[_\s]*/i, '')
      .replace(/danh[_\s]*sach[_\s]*(lop[_\s]*)?/i, '')
      .replace(/gx[_\s]*thuan[_\s]*phat/i, '')
      .replace(/20\d{2}[_\s-]*20\d{2}/i, '')
      .replace(/[_-]+/g, ' ')
      .trim(),
  );

  if (rows.length < 2) {
    const fallbackName = cleanFileTitle || sheetName || 'Lớp nhập từ file';
    return {
      sourceFile: fileName,
      className: fallbackName,
      ...inferDivisionGrade(fallbackName),
      room: 'Nhà Mục Vụ',
      staffRaw: [],
      students: [],
    };
  }

  // 1. Auto-detect header row (scans first 15 non-empty rows)
  let headerRowIdx = 0;
  let bestScore = -1;
  const scanLimit = Math.min(rows.length - 1, 15);
  for (let i = 0; i < scanLimit; i++) {
    const sc = scoreHeaderRow(rows[i]);
    if (sc > bestScore) {
      bestScore = sc;
      headerRowIdx = i;
    }
  }

  // 2. Extract class name & staff metadata from rows above header
  let detectedClassName = '';
  const staffRaw: string[] = [];
  for (let i = 0; i < headerRowIdx; i++) {
    for (const cell of rows[i]) {
      const txt = String(cell || '').trim();
      if (!txt) continue;
      const n = normalizeVi(txt);
      if (!detectedClassName && (n.includes('danh sach lop') || /^lop\s+/.test(n))) {
        const cleaned = txt
          .replace(/^danh\s*s[áa]ch\s*(l[ớo]p\s*)?/i, '')
          .replace(/^l[ớo]p\s+/i, '')
          .trim();
        if (cleaned) detectedClassName = titleCaseVi(cleaned);
      }
      if (n.includes('phu trach') || n.includes('giao ly vien') || /^glv\s*:/.test(n)) {
        const afterColon = txt.split(/:/).slice(1).join(':').trim();
        if (afterColon) {
          afterColon
            .split(/[,;\r\n]+/)
            .map((s) => s.trim())
            .filter((s) => s.length >= 4)
            .forEach((s) => staffRaw.push(s));
        }
      }
    }
  }

  const hdr = rows[headerRowIdx].map((h) => normalizeVi(h));
  const findCol = (...keys: string[]) => hdr.findIndex((h) => keys.some((k) => h.includes(k)));

  const cUid = findCol('user id', 'ma dinh danh', 'userid', 'ma em');
  const cStt = hdr.findIndex((h) => h === 'stt' || h === 'tt' || h === 'so tt');
  let cSaint = hdr.findIndex((h) => h.includes('ten thanh') && !h.includes('ho') && !h.includes('cha me'));
  let cLast = findCol('ho & ten dem', 'ho ten dem', 'ho va ten dem', 'ho dem', 'ho lot');
  let cFirst = hdr.findIndex(
    (h, i) =>
      i !== cSaint &&
      i !== cLast &&
      !h.includes('cha') &&
      !h.includes('me') &&
      !h.includes('thanh') &&
      (h === 'ten' || h === 'ten rieng'),
  );
  let cFull = -1;

  // Check for combined / merged "Tên Thánh, Họ & Tên" or "Họ và Tên" header
  const cNameBlock = hdr.findIndex(
    (h) =>
      !h.includes('cha') &&
      !h.includes('me') &&
      !h.includes('phu huynh') &&
      (h.includes('ho & ten') || h.includes('ho va ten') || h.includes('ho ten')),
  );
  if (cNameBlock >= 0 && (cSaint < 0 || cFirst < 0)) {
    const mergeInfo = merges.find(
      (m) => m.s.r <= headerRowIdx && m.e.r >= headerRowIdx && m.s.c === cNameBlock,
    );
    let span = mergeInfo ? mergeInfo.e.c - mergeInfo.s.c + 1 : 1;
    // Also detect unmerged empty adjacent header cells (e.g. from CSV exported from merged Excel)
    if (span === 1 && cNameBlock + 2 < hdr.length && !hdr[cNameBlock + 1] && !hdr[cNameBlock + 2]) {
      span = 3;
    } else if (span === 1 && cNameBlock + 1 < hdr.length && !hdr[cNameBlock + 1]) {
      span = 2;
    }
    if (span >= 3) {
      cSaint = cNameBlock;
      cLast = cNameBlock + 1;
      cFirst = cNameBlock + 2;
    } else if (span === 2) {
      cSaint = cNameBlock;
      cFull = cNameBlock + 1;
    } else {
      cFull = cNameBlock;
    }
  }

  let cGender = findCol('gioi tinh', 'phai');
  let cDob = findCol('ngay sinh', 'nam sinh', 'ngay & noi sinh', 'nam & noi sinh', 'sinh nhat');
  const cBirth = hdr.findIndex((h, i) => i !== cDob && h.includes('noi sinh'));
  const cBapDate = findCol('ngay rua toi');
  const cBapPlace = findCol('noi rua toi');
  const cBapBoth = cBapDate < 0 ? findCol('rua toi') : -1;
  const cFcDate = findCol('ngay ruoc le');
  const cFcPlace = findCol('noi ruoc le');
  const cFcBoth = cFcDate < 0 ? findCol('ruoc le') : -1;
  const cCfDate = findCol('ngay them suc');
  const cCfPlace = findCol('noi them suc');
  const cCfBoth = cCfDate < 0 ? findCol('them suc') : -1;
  const cFather = hdr.findIndex((h) => (h.includes('ho ten cha') || h === 'cha') && !h.includes('cha me'));
  const cMother = hdr.findIndex((h) => (h.includes('ho ten me') || h === 'me') && !h.includes('cha me'));
  const cParentsBoth = cFather < 0 && cMother < 0 ? findCol('cha me', 'phu huynh') : -1;
  let cPhone = findCol('dien thoai', 'sdt', 'so dt', 'lien he');
  const cAddr = findCol('dia chi', 'cho o');
  const cPrev = findCol('lop cu', 'nien khoa truoc');

  // 3. Content-based fallback auto-detection if key columns weren't matched by header text
  const sampleRows = rows.slice(headerRowIdx + 1, headerRowIdx + 15);
  const maxCols = Math.max(hdr.length, ...sampleRows.map((r) => r.length), 0);
  if (cPhone < 0) {
    for (let c = 0; c < maxCols; c++) {
      const hits = sampleRows.filter((r) => /0\d[\d\s.-]{7,11}/.test(String(r[c] || ''))).length;
      if (hits >= 2) {
        cPhone = c;
        break;
      }
    }
  }
  if (cGender < 0) {
    for (let c = 0; c < maxCols; c++) {
      const hits = sampleRows.filter((r) => /^(nam|nu|nữ)$/i.test(String(r[c] || '').trim())).length;
      if (hits >= 2) {
        cGender = c;
        break;
      }
    }
  }
  if (cDob < 0) {
    for (let c = 0; c < maxCols; c++) {
      if (c === cBapDate || c === cBapBoth || c === cFcDate || c === cFcBoth || c === cCfDate || c === cCfBoth) continue;
      const hits = sampleRows.filter((r) => /\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}/.test(String(r[c] || ''))).length;
      if (hits >= 2) {
        cDob = c;
        break;
      }
    }
  }

  const splitBoth = (v: string | undefined) => splitDateAndPlace(v);

  const students: RawImportedStudent[] = rows
    .slice(headerRowIdx + 1)
    .map((r): RawImportedStudent | null => {
      // Skip summary/total rows (e.g. "Tổng cộng", "Sỉ số")
      const rowJoined = normalizeVi(r.join(' '));
      if (!rowJoined || rowJoined.startsWith('tong cong') || rowJoined.startsWith('ghi chu:')) {
        return null;
      }

      let saintName = cSaint >= 0 ? String(r[cSaint] || '').trim() : '';
      let lastMiddleName = cLast >= 0 ? String(r[cLast] || '').trim() : '';
      let firstName = cFirst >= 0 ? String(r[cFirst] || '').trim() : '';

      if (cFull >= 0 && (!lastMiddleName || !firstName)) {
        const split = splitCombinedFullName(String(r[cFull] || ''));
        if (!lastMiddleName) lastMiddleName = split.lastMiddleName;
        if (!firstName) firstName = split.firstName;
      } else if (cSaint < 0 && cLast < 0 && cFirst < 0 && cFull < 0) {
        // Ultra-fallback: find first non-numeric text cell after STT
        const startCol = cStt >= 0 ? cStt + 1 : 0;
        const candidate = String(r[startCol] || '').trim();
        if (candidate && !/^\d+$/.test(candidate)) {
          const split = splitCombinedFullName(candidate);
          lastMiddleName = split.lastMiddleName;
          firstName = split.firstName;
        }
      }

      if (!firstName && !lastMiddleName) return null;

      const phones = cPhone >= 0 ? extractPhonesFromCell(r[cPhone]) : [];

      let dob = '';
      let birthPlace = cBirth >= 0 ? String(r[cBirth] || '').trim() : '';
      if (cDob >= 0) {
        const rawDob = String(r[cDob] || '').trim();
        if (cBirth < 0 || rawDob.includes('\n')) {
          const parsedDob = splitDateAndPlace(rawDob);
          dob = parsedDob.date || rawDob;
          if (!birthPlace && parsedDob.parish) birthPlace = parsedDob.parish;
        } else {
          dob = rawDob.replace(/\./g, '/');
        }
      }

      const baptism =
        cBapDate >= 0
          ? { date: String(r[cBapDate] || '').trim(), parish: cBapPlace >= 0 ? String(r[cBapPlace] || '').trim() : '' }
          : cBapBoth >= 0
            ? splitBoth(r[cBapBoth])
            : { date: '', parish: '' };
      const firstCommunion =
        cFcDate >= 0
          ? { date: String(r[cFcDate] || '').trim(), parish: cFcPlace >= 0 ? String(r[cFcPlace] || '').trim() : '' }
          : cFcBoth >= 0
            ? splitBoth(r[cFcBoth])
            : { date: '', parish: '' };
      const confirmation =
        cCfDate >= 0
          ? { date: String(r[cCfDate] || '').trim(), parish: cCfPlace >= 0 ? String(r[cCfPlace] || '').trim() : '' }
          : cCfBoth >= 0
            ? splitBoth(r[cCfBoth])
            : { date: '', parish: '' };

      let father = cFather >= 0 ? String(r[cFather] || '').trim() : '';
      let mother = cMother >= 0 ? String(r[cMother] || '').trim() : '';
      if (cParentsBoth >= 0 && !father && !mother) {
        const p = splitParentsCell(r[cParentsBoth]);
        father = p.father;
        mother = p.mother;
      }

      return {
        explicitUserId: cUid >= 0 ? String(r[cUid] || '').trim() : '',
        saintName,
        lastMiddleName,
        firstName,
        gender: (cGender >= 0 && /nu/i.test(normalizeVi(r[cGender])) ? 'Nữ' : 'Nam') as 'Nam' | 'Nữ',
        dob,
        birthPlace,
        sacraments: { baptism, firstCommunion, confirmation },
        guardians: { father, mother, phones },
        address: cAddr >= 0 ? String(r[cAddr] || '').trim() : '',
        previousClass: cPrev >= 0 ? String(r[cPrev] || '').trim() : '',
      };
    })
    .filter((s): s is RawImportedStudent => Boolean(s));

  const className =
    detectedClassName || cleanFileTitle || titleCaseVi(sheetName) || 'Lớp nhập từ danh sách';
  return {
    sourceFile: fileName,
    className,
    ...inferDivisionGrade(className),
    room: 'Nhà Mục Vụ',
    staffRaw,
    students,
  };
}

export async function parseParishExcelSheets(
  buffer: ArrayBuffer,
  fileName = '',
): Promise<Array<{ sheetName: string; data: ParsedImportRaw }>> {
  const XLSX = await import('xlsx');
  const wb = XLSX.read(buffer, { type: 'array' });
  const results: Array<{ sheetName: string; data: ParsedImportRaw }> = [];
  for (const sheetName of wb.SheetNames) {
    const ws = wb.Sheets[sheetName];
    if (!ws) continue;
    const rawRows = XLSX.utils.sheet_to_json<unknown[]>(ws, {
      header: 1,
      raw: false,
      defval: '',
    });
    const rows = rawRows
      .map((r) => (Array.isArray(r) ? r.map((c) => String(c ?? '').trim()) : []))
      .filter((r) => r.some(Boolean));
    const merges = (ws['!merges'] || []) as SheetMergeRange[];
    const parsed = parseSmartTableRows(rows, merges, sheetName, fileName);
    if (parsed.students.length > 0) {
      results.push({ sheetName, data: parsed });
    }
  }
  return results;
}

export async function parseParishExcel(buffer: ArrayBuffer, fileName = ''): Promise<ParsedImportRaw> {
  const sheets = await parseParishExcelSheets(buffer, fileName);
  if (sheets.length > 0) return sheets[0].data;
  return {
    sourceFile: fileName,
    className: fileName.replace(/\.(xlsx|xls)$/i, '') || 'Lớp nhập từ Excel',
    ...inferDivisionGrade(fileName),
    room: 'Nhà Mục Vụ',
    staffRaw: [],
    students: [],
  };
}

export function parseParishCsv(csvText: string, fileName = ''): ParsedImportRaw {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  const cleanText = csvText.replace(/^\uFEFF/, '');

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    if (inQuotes) {
      if (ch === '"' && cleanText[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') inQuotes = false;
      else cell += ch;
    } else {
      if (ch === '"') inQuotes = true;
      else if (ch === ',') {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && cleanText[i + 1] === '\n') i++;
        row.push(cell.trim());
        if (row.some(Boolean)) rows.push(row);
        row = [];
        cell = '';
      } else cell += ch;
    }
  }
  if (cell || row.length) {
    row.push(cell.trim());
    if (row.some(Boolean)) rows.push(row);
  }
  return parseSmartTableRows(rows, [], '', fileName);
}

function parseStaffRawEntry(raw: string): {
  raw: string;
  personType: PersonType;
  saintName: string;
  lastMiddleName: string;
  firstName: string;
} {
  const cleaned = raw.trim();
  let personType: PersonType = 'CATECHIST';
  let rest = cleaned;
  if (/^(lm\.?|cha)\s+/i.test(rest)) {
    personType = 'PRIEST';
    rest = rest.replace(/^(lm\.?|cha)\s+/i, '');
  } else if (/^(sr\.?|soer|s[ơo])\s+/i.test(rest)) {
    personType = 'RELIGIOUS_SISTER';
    rest = rest.replace(/^(sr\.?|soer|s[ơo])\s+/i, '');
  } else if (/^(th[ầa]y)\s+/i.test(rest)) {
    personType = 'SEMINARIAN';
    rest = rest.replace(/^(th[ầa]y)\s+/i, '');
  } else {
    rest = rest.replace(/^(anh|ch[ịi]|glv|ht)\s+/i, '');
  }
  const parts = rest.trim().split(/\s+/);
  const saintName = parts[0] || '';
  const nameParts = parts.slice(1);
  const firstName = nameParts.pop() || parts[parts.length - 1] || '';
  const lastMiddleName = nameParts.join(' ');
  return { raw: cleaned, personType, saintName, lastMiddleName, firstName };
}

export function enrichImportWithUserIds(
  parsed: ParsedImportRaw,
  classes: ParishClass[],
  people: Person[],
): EnrichedImportData {
  const virtualPeople: Array<{ id: string; userId: string; personType: PersonType }> = people.map((p) => ({
    id: p.id,
    userId: p.userId,
    personType: p.personType,
  }));
  const matchedClass = classes.find(
    (c) =>
      normalizeVi(c.name).includes(normalizeVi(parsed.className)) ||
      normalizeVi(parsed.className).includes(normalizeVi(c.name)),
  );

  const staffPreview: StaffImportPreview[] = (parsed.staffRaw || []).map((raw) => {
    const info = parseStaffRawEntry(raw);
    const targetNorm = normalizeVi(`${info.lastMiddleName} ${info.firstName}`);
    const existing = people.find(
      (p) => PERSON_TYPES[p.personType].isStaff && normalizeVi(getFullName(p)) === targetNorm,
    );
    if (existing) {
      return { ...info, matchedUserId: existing.userId, assignedUserId: existing.userId, isNew: false };
    }
    const nextUid = generateNextUserId(info.personType, virtualPeople);
    virtualPeople.push({ id: nextUid, userId: nextUid, personType: info.personType });
    return { ...info, matchedUserId: null, assignedUserId: nextUid, isNew: true };
  });

  const studentPreview: StudentImportPreview[] = parsed.students.map((st) => {
    const fullNorm = normalizeVi(`${st.lastMiddleName} ${st.firstName}`);
    const existing =
      (st.explicitUserId && people.find((p) => p.userId === st.explicitUserId)) ||
      people.find((p) => {
        if (PERSON_TYPES[p.personType].isStaff) return false;
        if (normalizeVi(getFullName(p)) !== fullNorm) return false;
        if (st.dob && p.dob && st.dob === p.dob) return true;
        if (st.guardians?.phones?.length && (p.guardians?.phones || []).some((ph) => st.guardians.phones.includes(ph))) {
          return true;
        }
        if (matchedClass && p.classId === matchedClass.id) return true;
        return false;
      });
    if (existing) {
      return { ...st, matchedUserId: existing.userId, assignedUserId: existing.userId, isNew: false };
    }
    const nextUid = generateNextUserId('STUDENT', virtualPeople);
    virtualPeople.push({ id: nextUid, userId: nextUid, personType: 'STUDENT' });
    return { ...st, matchedUserId: null, assignedUserId: nextUid, isNew: true };
  });

  return {
    ...parsed,
    targetClassId: matchedClass ? matchedClass.id : 'NEW',
    staffPreview,
    studentPreview,
  };
}

export function getSampleImportRaw(): ParsedImportRaw {
  return {
    sourceFile: '11._Them_Suc_1C_-_ThemSuc1C.pdf (mẫu)',
    className: 'Thêm Sức 1C',
    division: 'THIEU_NHI',
    gradeId: 'g-ts1',
    short: '1C',
    room: 'Lầu 2 · P.207',
    staffRaw: ['Thầy Phaolô Trần Quang Huy', 'Chị Maria Lê Ngọc Hân'],
    students: [
      { saintName: 'Maria', lastMiddleName: 'Nguyễn Minh', firstName: 'Anh', gender: 'Nữ', dob: '14/03/2015', birthPlace: 'TP.HCM', sacraments: { baptism: { date: '20/05/2015', parish: 'GX Thuận Phát' }, firstCommunion: { date: '08/06/2025', parish: 'Thuận Phát' }, confirmation: { date: '', parish: '' } }, guardians: { father: 'Giuse Nguyễn Hoàng Long', mother: 'Maria Phạm Thị Dung', phones: ['0908123451'] }, address: '125 Lâm Văn Bền, P. Tân Kiểng, Q7', previousClass: 'Ấu 2A' },
      { saintName: 'Giuse', lastMiddleName: 'Trần Gia', firstName: 'Bảo', gender: 'Nam', dob: '22/08/2015', birthPlace: 'TP.HCM', sacraments: { baptism: { date: '18/10/2015', parish: 'GX Thuận Phát' }, firstCommunion: { date: '08/06/2025', parish: 'Thuận Phát' }, confirmation: { date: '', parish: '' } }, guardians: { father: 'Phêrô Trần Văn Lâm', mother: 'Anna Lê Thị Hồng', phones: ['0913456782'] }, address: '48 Đường số 15, P. Tân Quy, Q7', previousClass: 'Ấu 2A' },
      { saintName: 'Têrêsa', lastMiddleName: 'Lê Ngọc Bảo', firstName: 'Châu', gender: 'Nữ', dob: '05/01/2015', birthPlace: 'TP.HCM', sacraments: { baptism: { date: '01/03/2015', parish: 'GX Mẫu Tâm' }, firstCommunion: { date: '08/06/2025', parish: 'Thuận Phát' }, confirmation: { date: '', parish: '' } }, guardians: { father: 'Antôn Lê Quốc Tuấn', mother: 'Têrêsa Đỗ Thị Mai', phones: ['0938765431'] }, address: '290 Trần Xuân Soạn, P. Tân Kiểng, Q7', previousClass: 'Ấu 2B' },
      { saintName: 'Phêrô', lastMiddleName: 'Phạm Đức', firstName: 'Duy', gender: 'Nam', dob: '19/11/2015', birthPlace: 'Đồng Nai', sacraments: { baptism: { date: '', parish: '' }, firstCommunion: { date: '08/06/2025', parish: 'Thuận Phát' }, confirmation: { date: '', parish: '' } }, guardians: { father: 'Giuse Phạm Văn Dũng', mother: 'Maria Võ Thị Thảo', phones: ['0976112288'] }, address: '77 Huỳnh Tấn Phát, P. Tân Thuận Tây, Q7', previousClass: 'Ấu 2B' },
      { saintName: 'Anna', lastMiddleName: 'Võ Khánh', firstName: 'Hà', gender: 'Nữ', dob: '09/06/2015', birthPlace: 'TP.HCM', sacraments: { baptism: { date: '15/08/2015', parish: 'GX Thuận Phát' }, firstCommunion: { date: '08/06/2025', parish: 'Thuận Phát' }, confirmation: { date: '', parish: '' } }, guardians: { father: 'Phaolô Võ Minh Tâm', mother: 'Anna Bùi Thị Hiền', phones: ['0903556677'] }, address: '18 Lê Văn Lương, P. Tân Phong, Q7', previousClass: 'Ấu 2A' },
      { saintName: 'Đaminh', lastMiddleName: 'Hoàng Nhật', firstName: 'Khang', gender: 'Nam', dob: '27/04/2015', birthPlace: 'TP.HCM', sacraments: { baptism: { date: '10/06/2015', parish: 'GX Thuận Phát' }, firstCommunion: { date: '08/06/2025', parish: 'Thuận Phát' }, confirmation: { date: '', parish: '' } }, guardians: { father: 'Đaminh Hoàng Văn Sơn', mother: 'Maria Trần Thị Tuyết', phones: ['0909881122'] }, address: '214 Nguyễn Thị Thập, P. Bình Thuận, Q7', previousClass: 'Ấu 2A' },
      { saintName: 'Maria', lastMiddleName: 'Đặng Thùy', firstName: 'Linh', gender: 'Nữ', dob: '', birthPlace: '', sacraments: { baptism: { date: '', parish: '' }, firstCommunion: { date: '08/06/2025', parish: 'Thuận Phát' }, confirmation: { date: '', parish: '' } }, guardians: { father: '', mother: '', phones: [] }, address: '', previousClass: 'Ấu 2B' },
      { saintName: 'Antôn', lastMiddleName: 'Bùi Hoàng', firstName: 'Minh', gender: 'Nam', dob: '11/09/2015', birthPlace: 'TP.HCM', sacraments: { baptism: { date: '25/11/2015', parish: 'GX Thuận Phát' }, firstCommunion: { date: '08/06/2025', parish: 'Thuận Phát' }, confirmation: { date: '', parish: '' } }, guardians: { father: 'Antôn Bùi Tấn Phát', mother: 'Maria Nguyễn Thị Nga', phones: ['0918334455'] }, address: '63 Bùi Văn Ba, P. Tân Thuận Đông, Q7', previousClass: 'Ấu 2A' },
      { saintName: 'Cêcilia', lastMiddleName: 'Đỗ Phương', firstName: 'Nhi', gender: 'Nữ', dob: '30/07/2015', birthPlace: 'TP.HCM', sacraments: { baptism: { date: '12/09/2015', parish: 'GX Thuận Phát' }, firstCommunion: { date: '08/06/2025', parish: 'Thuận Phát' }, confirmation: { date: '', parish: '' } }, guardians: { father: 'Giuse Đỗ Văn Hùng', mother: 'Têrêsa Hồ Thị Lan', phones: ['0962778899'] }, address: '150 Đường số 17, P. Tân Thuận Tây, Q7', previousClass: 'Ấu 2A' },
      { saintName: 'Gioan', lastMiddleName: 'Phan Quốc', firstName: 'Phong', gender: 'Nam', dob: '03/12/2015', birthPlace: 'TP.HCM', sacraments: { baptism: { date: '24/01/2016', parish: 'GX Thuận Phát' }, firstCommunion: { date: '08/06/2025', parish: 'Thuận Phát' }, confirmation: { date: '', parish: '' } }, guardians: { father: 'Gioan Phan Văn Hải', mother: 'Anna Lý Thị Kim', phones: ['0907223344'] }, address: '92 Lâm Văn Bền, P. Tân Kiểng, Q7', previousClass: 'Ấu 2B' },
      { saintName: 'Têrêsa', lastMiddleName: 'Vũ Ngọc Minh', firstName: 'Thư', gender: 'Nữ', dob: '16/02/2015', birthPlace: 'TP.HCM', sacraments: { baptism: { date: '19/04/2015', parish: 'GX Thuận Phát' }, firstCommunion: { date: '08/06/2025', parish: 'Thuận Phát' }, confirmation: { date: '', parish: '' } }, guardians: { father: 'Phêrô Vũ Đình Khoa', mother: 'Maria Ngô Thị Vân', phones: ['0932998877'] }, address: '310 Huỳnh Tấn Phát, P. Tân Thuận Tây, Q7', previousClass: 'Ấu 2A' },
      { saintName: 'Phaolô', lastMiddleName: 'Trương Thiên', firstName: 'Vũ', gender: 'Nam', dob: '28/10/2015', birthPlace: 'TP.HCM', sacraments: { baptism: { date: '20/12/2015', parish: 'GX Thuận Phát' }, firstCommunion: { date: '08/06/2025', parish: 'Thuận Phát' }, confirmation: { date: '', parish: '' } }, guardians: { father: 'Phaolô Trương Văn Bình', mother: 'Maria Đào Thị Hạnh', phones: ['0984665544'] }, address: '25 Đào Trí, P. Phú Thuận, Q7', previousClass: 'Ấu 2B' },
    ],
  };
}
