import { DIVISIONS, PERSON_TYPES } from '../data/constants';
import type { DivisionCode, ParishClass, Person } from '../types/parish';
import { buildQrMatrix, getFullName } from './formatters';

interface DivisionCardPalette {
  accent: string;
  softBg: string;
  pillBg: string;
  pillFg: string;
  border: string;
}

const CARD_PALETTES: Record<DivisionCode, DivisionCardPalette> = {
  ALL:          { accent: '#B83A4B', softBg: '#FDF7F7', pillBg: '#F5E5E7', pillFg: '#8E2534', border: '#EED5D8' },
  CHIEN_CON:    { accent: '#DB2777', softBg: '#FFF7FB', pillBg: '#FCE7F3', pillFg: '#9D174D', border: '#FBCFE8' },
  AU_NHI:       { accent: '#16A34A', softBg: '#F6FDF8', pillBg: '#DCFCE7', pillFg: '#166534', border: '#BBF7D0' },
  THIEU_NHI:    { accent: '#2563EB', softBg: '#F5F9FF', pillBg: '#DBEAFE', pillFg: '#1E40AF', border: '#BFDBFE' },
  NGHIA_SI:     { accent: '#CA8A04', softBg: '#FFFDF4', pillBg: '#FEF3C7', pillFg: '#854D0E', border: '#FDE68A' },
  HIEP_SI:      { accent: '#78350F', softBg: '#FBF7F4', pillBg: '#F3E4D4', pillFg: '#6B300E', border: '#E7D1BC' },
  HUYNH_TRUONG: { accent: '#DC2626', softBg: '#FFF6F6', pillBg: '#FEE2E2', pillFg: '#991B1B', border: '#FECACA' },
  CLERGY:       { accent: '#2B1A1E', softBg: '#F8F6F6', pillBg: '#E9E2E0', pillFg: '#261B1D', border: '#D6CDCB' },
};

let cachedLogo: HTMLImageElement | null = null;

function loadBrandLogo(): Promise<HTMLImageElement | null> {
  if (cachedLogo) return Promise.resolve(cachedLogo);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      cachedLogo = img;
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = '/logo-tntt-thuan-phat.png';
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fitEllipsis(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(out + '…').width > maxWidth) {
    out = out.slice(0, -1);
  }
  return out + '…';
}

function sanitizeFilename(input: string): string {
  return (
    input
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'TNTT'
  );
}

/**
 * Renders a crisp Employee-Card style QR ID card onto a CanvasRenderingContext2D at (ox, oy).
 * Dimensions: 720 x 1040 logical units.
 */
function paintEmployeeQrCard(
  ctx: CanvasRenderingContext2D,
  person: Person,
  cls: ParishClass | undefined,
  logo: HTMLImageElement | null,
  ox = 0,
  oy = 0,
  scale = 1,
) {
  const W = 720;
  const H = 1040;
  const pal = CARD_PALETTES[person.division] || CARD_PALETTES.ALL;
  const divMeta = DIVISIONS[person.division];
  const isStaff = PERSON_TYPES[person.personType].isStaff;

  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);

  // Outer card background with subtle division tint
  drawRoundedRect(ctx, 0, 0, W, H, 42);
  ctx.fillStyle = pal.softBg;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = pal.border;
  ctx.stroke();

  // Clip inner content to card radius
  ctx.save();
  drawRoundedRect(ctx, 2, 2, W - 4, H - 4, 40);
  ctx.clip();

  // Soft top lanyard bar
  ctx.fillStyle = pal.accent;
  ctx.fillRect(0, 0, W, 18);

  // Subtle decorative circle top-right
  ctx.beginPath();
  ctx.arc(W - 40, 80, 170, 0, Math.PI * 2);
  ctx.fillStyle = pal.pillBg;
  ctx.globalAlpha = 0.55;
  ctx.fill();
  ctx.globalAlpha = 1;

  // Lanyard slot notch
  drawRoundedRect(ctx, W / 2 - 48, 36, 96, 14, 7);
  ctx.fillStyle = pal.border;
  ctx.fill();

  // Header: Official Xứ Đoàn Logo + Title
  const logoSize = 84;
  if (logo) {
    try {
      ctx.drawImage(logo, 48, 76, logoSize, logoSize);
    } catch {
      // ignore cross-origin or broken logo draw
    }
  }
  ctx.fillStyle = '#261B1D';
  ctx.font = '700 25px "Google Sans", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ĐOÀN TNTT THUẬN PHÁT', 148, 112);

  ctx.fillStyle = '#756266';
  ctx.font = '600 18px "Google Sans", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('LIÊN ĐOÀN ANRÊ PHÚ YÊN · TGP SÀI GÒN', 148, 142);

  // Hairline separator
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, 184);
  ctx.lineTo(W - 48, 184);
  ctx.stroke();

  // Division & Class Pill Badge (centered)
  const pillLabel = isStaff
    ? `${divMeta.shortName} · ${PERSON_TYPES[person.personType].label}`
    : `${divMeta.shortName}${cls ? ` · ${cls.name}` : ''}`;
  ctx.font = '700 22px "Google Sans", "Plus Jakarta Sans", sans-serif';
  const pillW = Math.min(W - 96, ctx.measureText(pillLabel).width + 54);
  drawRoundedRect(ctx, (W - pillW) / 2, 212, pillW, 48, 24);
  ctx.fillStyle = pal.pillBg;
  ctx.fill();
  ctx.fillStyle = pal.pillFg;
  ctx.textAlign = 'center';
  ctx.fillText(fitEllipsis(ctx, pillLabel, pillW - 32), W / 2, 244);

  // Saint Name & Full Name
  ctx.fillStyle = '#756266';
  ctx.font = '600 24px "Google Sans", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(fitEllipsis(ctx, person.saintName || 'Thiếu Nhi Thánh Thể', W - 96), W / 2, 304);

  ctx.fillStyle = '#261B1D';
  ctx.font = '700 40px "Google Sans", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(fitEllipsis(ctx, getFullName(person), W - 80), W / 2, 356);

  // Compact metadata line
  const metaLine = isStaff
    ? person.roleTitle || PERSON_TYPES[person.personType].label
    : [person.dob ? `Ngày sinh: ${person.dob}` : '', person.gender ? `Giới tính: ${person.gender}` : '']
        .filter(Boolean)
        .join('  ·  ') || 'Niên khóa 2026–2027';
  ctx.fillStyle = '#756266';
  ctx.font = '500 21px "Google Sans", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(fitEllipsis(ctx, metaLine, W - 96), W / 2, 396);

  // QR Code Frame
  const qrBox = 430;
  const qrX = (W - qrBox) / 2;
  const qrY = 432;
  drawRoundedRect(ctx, qrX, qrY, qrBox, qrBox, 32);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = pal.border;
  ctx.stroke();

  // Draw QR Matrix with division-tinted corner finder accents
  const matrix = buildQrMatrix(person.userId);
  const n = matrix.length;
  const qrPad = 36;
  const cellSize = (qrBox - qrPad * 2) / n;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c] !== 1) continue;
      const isFinder =
        (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
      ctx.fillStyle = isFinder ? pal.accent : '#1F171A';
      const rx = qrX + qrPad + c * cellSize;
      const ry = qrY + qrPad + r * cellSize;
      ctx.fillRect(rx, ry, Math.ceil(cellSize), Math.ceil(cellSize));
    }
  }

  // User ID monospace pill under QR
  const idText = person.userId;
  ctx.font = '700 24px ui-monospace, SFMono-Regular, Menlo, monospace';
  const idW = ctx.measureText(idText).width + 44;
  drawRoundedRect(ctx, (W - idW) / 2, 886, idW, 44, 22);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = pal.border;
  ctx.stroke();
  ctx.fillStyle = '#261B1D';
  ctx.fillText(idText, W / 2, 916);

  // Footer caption & academic year
  ctx.fillStyle = '#756266';
  ctx.font = '500 19px "Google Sans", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Quét mã QR để điểm danh Giáo lý & Thánh lễ', W / 2, 968);

  ctx.fillStyle = pal.pillFg;
  ctx.font = '700 18px "Google Sans", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('THẺ ĐỊNH DANH · NIÊN KHÓA 2026–2027', W / 2, 1004);

  ctx.restore();
  ctx.restore();
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    } catch {
      resolve(null);
    }
  });
}

export interface GeneratedQrImage {
  filename: string;
  blob: Blob;
  objectUrl: string;
  cardCount: number;
}

/**
 * Reliably triggers a file download across Desktop & Mobile browsers by mounting the <a>
 * inside document.body and using a Blob URL (fixes silent failures with large data: URLs on Safari/iOS).
 */
export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 15000);
}

/**
 * Checks whether the current browser supports sharing image files (e.g., iOS Safari Share Sheet -> Save Image).
 */
export function canShareQrImages(): boolean {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.canShare !== 'function') return false;
    const dummy = new File([new Uint8Array([0])], 'test.png', { type: 'image/png' });
    return navigator.canShare({ files: [dummy] });
  } catch {
    return false;
  }
}

export async function shareQrImages(images: GeneratedQrImage[], title: string): Promise<boolean> {
  if (!images.length || !canShareQrImages()) return false;
  try {
    const files = images.map((img) => new File([img.blob], img.filename, { type: 'image/png' }));
    if (!navigator.canShare({ files })) return false;
    await navigator.share({ title, files });
    return true;
  } catch {
    return false;
  }
}

export async function renderEmployeeQrCardDataUrl(
  person: Person,
  cls: ParishClass | undefined,
): Promise<string> {
  const logo = await loadBrandLogo();
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 1040;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  paintEmployeeQrCard(ctx, person, cls, logo, 0, 0, 1);
  return canvas.toDataURL('image/png');
}

export async function generateSingleQrCardImage(
  person: Person,
  cls: ParishClass | undefined,
): Promise<GeneratedQrImage | null> {
  const logo = await loadBrandLogo();
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 1040;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  paintEmployeeQrCard(ctx, person, cls, logo, 0, 0, 1);
  const blob = await canvasToBlob(canvas);
  if (!blob) return null;
  const filename = `The_QR_${person.userId}_${sanitizeFilename(getFullName(person))}.png`;
  return {
    filename,
    blob,
    objectUrl: URL.createObjectURL(blob),
    cardCount: 1,
  };
}

export async function downloadSingleQrCardPng(
  person: Person,
  cls: ParishClass | undefined,
): Promise<boolean> {
  const img = await generateSingleQrCardImage(person, cls);
  if (!img) return false;
  triggerBlobDownload(img.blob, img.filename);
  window.setTimeout(() => URL.revokeObjectURL(img.objectUrl), 15000);
  return true;
}

/**
 * Generates printable PNG sheet(s) (up to 9 cards per sheet, 3x3 grid, safely within iOS GPU canvas limits).
 * Returns GeneratedQrImage[] so UI can both trigger download AND display fallback save/share previews.
 */
export async function generateBatchQrCardImages(
  selectedPeople: Person[],
  classes: ParishClass[],
  sheetLabel: string,
): Promise<GeneratedQrImage[]> {
  if (selectedPeople.length === 0) return [];
  if (selectedPeople.length === 1) {
    const p = selectedPeople[0];
    const single = await generateSingleQrCardImage(p, classes.find((c) => c.id === p.classId));
    return single ? [single] : [];
  }

  const logo = await loadBrandLogo();
  const cols = selectedPeople.length <= 2 ? selectedPeople.length : 3;
  const perPage = 9;
  const scale = 0.6;
  const cardW = Math.round(720 * scale);
  const cardH = Math.round(1040 * scale);
  const gap = 32;
  const pad = 44;

  const totalPages = Math.ceil(selectedPeople.length / perPage);
  const safeLabel = sanitizeFilename(sheetLabel);
  const results: GeneratedQrImage[] = [];

  for (let page = 0; page < totalPages; page++) {
    const slice = selectedPeople.slice(page * perPage, (page + 1) * perPage);
    const rows = Math.ceil(slice.length / cols);
    const canvas = document.createElement('canvas');
    canvas.width = pad * 2 + cols * cardW + (cols - 1) * gap;
    canvas.height = pad * 2 + rows * cardH + (rows - 1) * gap;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    slice.forEach((p, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const x = pad + c * (cardW + gap);
      const y = pad + r * (cardH + gap);
      paintEmployeeQrCard(ctx, p, classes.find((cl) => cl.id === p.classId), logo, x, y, scale);
    });

    const blob = await canvasToBlob(canvas);
    if (!blob) continue;
    const suffix = totalPages > 1 ? `_Trang_${page + 1}` : '';
    results.push({
      filename: `Bo_The_QR_${safeLabel}${suffix}.png`,
      blob,
      objectUrl: URL.createObjectURL(blob),
      cardCount: slice.length,
    });
  }

  return results;
}

export async function downloadBatchQrCardsPng(
  selectedPeople: Person[],
  classes: ParishClass[],
  sheetLabel: string,
): Promise<GeneratedQrImage[]> {
  const images = await generateBatchQrCardImages(selectedPeople, classes, sheetLabel);
  for (let i = 0; i < images.length; i++) {
    triggerBlobDownload(images[i].blob, images[i].filename);
    if (i < images.length - 1) {
      await new Promise((r) => window.setTimeout(r, 450));
    }
  }
  return images;
}

/**
 * Generates and downloads a clean Class Identification QR Card PNG (for classroom door / attendance binder).
 */
export async function downloadClassQrCardPng(
  cls: ParishClass,
  studentCount: number,
): Promise<boolean> {
  const logo = await loadBrandLogo();
  const W = 720;
  const H = 980;
  const pal = CARD_PALETTES[cls.division] || CARD_PALETTES.ALL;
  const divMeta = DIVISIONS[cls.division];
  const qrValue = `CLS:${cls.id}`;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  drawRoundedRect(ctx, 0, 0, W, H, 42);
  ctx.fillStyle = pal.softBg;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = pal.border;
  ctx.stroke();

  ctx.save();
  drawRoundedRect(ctx, 2, 2, W - 4, H - 4, 40);
  ctx.clip();

  ctx.fillStyle = pal.accent;
  ctx.fillRect(0, 0, W, 18);

  if (logo) {
    try {
      ctx.drawImage(logo, 48, 58, 78, 78);
    } catch {
      // ignore
    }
  }
  ctx.fillStyle = '#261B1D';
  ctx.font = '700 24px "Google Sans", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ĐOÀN TNTT THUẬN PHÁT', 142, 92);
  ctx.fillStyle = '#756266';
  ctx.font = '600 18px "Google Sans", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('MÃ QR LỚP HỌC · NIÊN KHÓA 2026–2027', 142, 122);

  // Division Pill
  ctx.textAlign = 'center';
  const pillLabel = `${divMeta.shortName} · ${studentCount} thiếu nhi`;
  ctx.font = '700 22px "Google Sans", "Plus Jakarta Sans", sans-serif';
  const pillW = Math.min(W - 96, ctx.measureText(pillLabel).width + 54);
  drawRoundedRect(ctx, (W - pillW) / 2, 174, pillW, 46, 23);
  ctx.fillStyle = pal.pillBg;
  ctx.fill();
  ctx.fillStyle = pal.pillFg;
  ctx.fillText(fitEllipsis(ctx, pillLabel, pillW - 32), W / 2, 205);

  // Class Name & Room
  ctx.fillStyle = '#261B1D';
  ctx.font = '700 44px "Google Sans", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(fitEllipsis(ctx, cls.name, W - 80), W / 2, 280);

  ctx.fillStyle = '#756266';
  ctx.font = '500 22px "Google Sans", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(fitEllipsis(ctx, cls.room ? `Phòng: ${cls.room}` : 'Nhà Mục Vụ Giáo Xứ', W - 96), W / 2, 322);

  // QR Box
  const qrBox = 430;
  const qrX = (W - qrBox) / 2;
  const qrY = 362;
  drawRoundedRect(ctx, qrX, qrY, qrBox, qrBox, 32);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = pal.border;
  ctx.stroke();

  const matrix = buildQrMatrix(qrValue);
  const n = matrix.length;
  const qrPad = 36;
  const cellSize = (qrBox - qrPad * 2) / n;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c] !== 1) continue;
      const isFinder = (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
      ctx.fillStyle = isFinder ? pal.accent : '#1F171A';
      ctx.fillRect(qrX + qrPad + c * cellSize, qrY + qrPad + r * cellSize, Math.ceil(cellSize), Math.ceil(cellSize));
    }
  }

  // Class Code Pill
  ctx.font = '700 24px ui-monospace, SFMono-Regular, Menlo, monospace';
  const idW = ctx.measureText(qrValue).width + 44;
  drawRoundedRect(ctx, (W - idW) / 2, 822, idW, 44, 22);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = pal.border;
  ctx.stroke();
  ctx.fillStyle = '#261B1D';
  ctx.fillText(qrValue, W / 2, 852);

  ctx.fillStyle = '#756266';
  ctx.font = '500 19px "Google Sans", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Quét mã để mở nhanh danh sách & điểm danh lớp học', W / 2, 912);
  ctx.restore();

  const blob = await canvasToBlob(canvas);
  if (!blob) return false;
  triggerBlobDownload(blob, `Ma_QR_Lop_${sanitizeFilename(cls.name)}.png`);
  return true;
}
