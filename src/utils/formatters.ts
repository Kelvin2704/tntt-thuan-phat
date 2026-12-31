import { GRADES, PERSON_TYPES } from '../data/constants';
import type { ParishClass, Person, PersonType, ProfileAnalysis, ProfileCheck, YearEndOutcome } from '../types/parish';

export function normalizeVi(s: string | undefined | null): string {
  return (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function getRoleHonorific(personType?: PersonType): string {
  if (personType === 'PRIEST') return 'Cha';
  if (personType === 'RELIGIOUS_SISTER') return 'Sr.';
  if (personType === 'SEMINARIAN') return 'Thầy';
  return '';
}

export function stripHonorificFromSaint(saintName?: string | null): string {
  return (saintName || '').replace(/^(lm\.?|cha|sr\.?|soer|s[ơo]|th[ầa]y)\s+/i, '').trim();
}

export function getSaintWithHonorific(
  p: Pick<Person, 'saintName'> & { personType?: PersonType },
): string {
  const cleanSaint = stripHonorificFromSaint(p.saintName);
  const honorific = getRoleHonorific(p.personType);
  return [honorific, cleanSaint].filter(Boolean).join(' ').trim();
}

export function getFullName(p: Pick<Person, 'lastMiddleName' | 'firstName'>): string {
  return [p.lastMiddleName, p.firstName].filter(Boolean).join(' ').trim();
}

export function getDisplayWithSaint(
  p: Pick<Person, 'saintName' | 'lastMiddleName' | 'firstName'> & { personType?: PersonType },
): string {
  const cleanSaint = stripHonorificFromSaint(p.saintName);
  const honorific = getRoleHonorific(p.personType);
  return [honorific, cleanSaint, p.lastMiddleName, p.firstName].filter(Boolean).join(' ').trim();
}

export function getInitials(p: Pick<Person, 'lastMiddleName' | 'firstName'>): string {
  const first = (p.lastMiddleName || '').trim().split(' ')[0]?.[0] || '';
  const last = (p.firstName || '?').trim()[0] || '?';
  return (first + last).toUpperCase();
}

export function isValidPhone(ph: string | undefined | null): boolean {
  const d = (ph || '').replace(/\D/g, '');
  return d.length === 10 && d.startsWith('0');
}

export function calcAge(dob: string | undefined | null): number | null {
  if (!dob) return null;
  const y = parseInt(dob.split('/')[2], 10);
  return Number.isNaN(y) ? null : 2026 - y;
}

export function formatMaskedPhone(raw: string | undefined | null): string {
  const d = (raw || '').replace(/\D/g, '');
  if (!d) return '—';
  if (d.length <= 6) return d;
  const head = d.slice(0, 4);
  const tail = d.slice(-3);
  const midLen = Math.max(3, d.length - 7);
  return `${head} ${'•'.repeat(midLen)} ${tail}`;
}

export function formatFullPhone(raw: string | undefined | null): string {
  const d = (raw || '').replace(/\D/g, '');
  if (d.length === 10) return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}`;
  return raw || '—';
}

export function formatActivePeriod(p: Pick<Person, 'activeFrom' | 'activeTo' | 'isCurrentActive'>): string {
  if (!p.activeFrom && !p.activeTo && !p.isCurrentActive) return 'Chưa cập nhật';
  return `${p.activeFrom || '—'} – ${p.isCurrentActive ? 'Hiện tại' : p.activeTo || 'Hiện tại'}`;
}

export function analyzeProfile(p: Person): ProfileAnalysis {
  const isStaff = PERSON_TYPES[p.personType].isStaff;
  const checks: ProfileCheck[] = [];

  if (isStaff) {
    checks.push({ key: 'activePeriod', label: 'Thời gian hoạt động', ok: Boolean(p.activeFrom) });
    checks.push({ key: 'phone', label: 'SĐT', ok: Boolean(p.phone) && isValidPhone(p.phone) });
    checks.push({ key: 'dob', label: 'Ngày sinh', ok: Boolean(p.dob) });
    checks.push({ key: 'baptism', label: 'Rửa Tội', ok: Boolean(p.sacraments?.baptism?.date) });
  } else {
    const phones = (p.guardians?.phones || []).filter(Boolean);
    const badPhone = phones.find((ph) => !isValidPhone(ph)) || null;
    checks.push({ key: 'dob', label: 'Ngày sinh', ok: Boolean(p.dob) });
    checks.push({ key: 'parent', label: 'Cha/Mẹ', ok: Boolean(p.guardians?.father || p.guardians?.mother) });
    checks.push({ key: 'phone', label: 'SĐT PH', ok: phones.length > 0 && !badPhone, invalidPhone: badPhone });
    checks.push({ key: 'address', label: 'Địa chỉ', ok: Boolean(p.address) });
    checks.push({ key: 'baptism', label: 'Rửa Tội', ok: Boolean(p.sacraments?.baptism?.date) });
    if (['THIEU_NHI', 'NGHIA_SI', 'HIEP_SI'].includes(p.division)) {
      checks.push({ key: 'firstCommunion', label: 'Rước Lễ', ok: Boolean(p.sacraments?.firstCommunion?.date) });
    }
    if (['NGHIA_SI', 'HIEP_SI'].includes(p.division)) {
      checks.push({ key: 'confirmation', label: 'Thêm Sức', ok: Boolean(p.sacraments?.confirmation?.date) });
    }
  }

  const pct = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
  const missing = checks.filter((c) => !c.ok);
  const phones = isStaff ? (p.phone ? [p.phone] : []) : (p.guardians?.phones || []).filter(Boolean);

  return {
    pct,
    missing,
    hasMissingPhone: !isStaff && phones.length === 0,
    invalidPhone: phones.find((ph) => !isValidPhone(ph)) || null,
  };
}

export function formatDateTimeVi(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${mi}`;
}

export function resolveAcademicYear(
  classes: Array<{ academicYear?: string }>,
  people: Array<{ academicYear?: string }>,
  fallback = '2025-2026',
): string {
  const counts = new Map<string, number>();
  const tally = (yr?: string) => {
    const clean = (yr || '').trim();
    if (!clean) return;
    counts.set(clean, (counts.get(clean) || 0) + 1);
  };
  classes.forEach((c) => tally(c.academicYear));
  people.forEach((p) => tally(p.academicYear));
  let best = fallback;
  let max = 0;
  counts.forEach((count, yr) => {
    if (count > max) {
      max = count;
      best = yr;
    }
  });
  return best;
}

export function generateNextUserId(
  personType: PersonType,
  existingList: Array<Pick<Person, 'userId' | 'id'>>,
): string {
  const prefix = ['PRIEST', 'RELIGIOUS_SISTER', 'SEMINARIAN'].includes(personType)
    ? 'USR-CL-'
    : PERSON_TYPES[personType].isStaff
      ? 'USR-HT-'
      : 'USR-TN-';
  let maxNum = 0;
  existingList.forEach((p) => {
    const uid = p.userId || p.id || '';
    if (uid.startsWith(prefix)) {
      const n = parseInt(uid.slice(prefix.length), 10);
      if (!Number.isNaN(n) && n > maxNum) maxNum = n;
    }
  });
  return `${prefix}${String(maxNum + 1).padStart(4, '0')}`;
}

export function suggestNextClassId(
  classes: ParishClass[],
  currentClassId: string | null,
  outcome: YearEndOutcome,
): string {
  const cur = classes.find((c) => c.id === currentClassId);
  if (!cur) return classes[0]?.id || '';
  if (outcome === 'RETAINED') return cur.id;
  const curGradeIdx = GRADES.findIndex((g) => g.id === cur.gradeId);
  if (curGradeIdx < 0 || curGradeIdx >= GRADES.length - 1) return 'GRADUATED';
  const nextGrade = GRADES[curGradeIdx + 1];
  const nextGradeClasses = classes.filter((c) => c.gradeId === nextGrade.id);
  if (!nextGradeClasses.length) return cur.id;
  const suffix = cur.short.slice(-1);
  const matchingSuffix = nextGradeClasses.find((c) => c.short.endsWith(suffix));
  return (matchingSuffix || nextGradeClasses[0]).id;
}

export function downloadClassCsv(cls: ParishClass, students: Person[]): void {
  const rows = [...students].sort((a, b) => a.firstName.localeCompare(b.firstName, 'vi'));
  const esc = (v: unknown) => `"${String(v || '').replace(/"/g, '""')}"`;
  const headers = [
    'STT',
    'User ID',
    'Tên Thánh',
    'Họ & Tên đệm',
    'Tên',
    'Giới tính',
    'Ngày sinh',
    'Nơi sinh',
    'Rửa Tội',
    'Rước Lễ',
    'Thêm Sức',
    'Cha',
    'Mẹ',
    'Điện thoại',
    'Địa chỉ',
    'Lớp cũ',
  ];
  const lines = [headers.map(esc).join(',')];
  rows.forEach((p, i) => {
    lines.push(
      [
        i + 1,
        p.userId || p.memberCode,
        p.saintName,
        p.lastMiddleName,
        p.firstName,
        p.gender,
        p.dob,
        p.birthPlace,
        [p.sacraments?.baptism?.date, p.sacraments?.baptism?.parish].filter(Boolean).join(' - '),
        [p.sacraments?.firstCommunion?.date, p.sacraments?.firstCommunion?.parish].filter(Boolean).join(' - '),
        [p.sacraments?.confirmation?.date, p.sacraments?.confirmation?.parish].filter(Boolean).join(' - '),
        p.guardians?.father,
        p.guardians?.mother,
        (p.guardians?.phones || []).join(' / '),
        p.address,
        p.previousClass,
      ]
        .map(esc)
        .join(','),
    );
  });
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Danh_sach_${cls.name.replace(/\s+/g, '_')}_2026_2027.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Pure TypeScript ISO QR Code Version 2-L matrix generator (25x25).
 */
export function buildQrMatrix(text: string): number[][] {
  const N = 25;
  const bytes = Array.from(new TextEncoder().encode(text.slice(0, 30)));
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  bytes.forEach((b) => pushBits(b, 8));
  pushBits(0, Math.min(4, 34 * 8 - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const dataCW: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0;
    for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
    dataCW.push(v);
  }
  const pads = [0xec, 0x11];
  let pi = 0;
  while (dataCW.length < 34) dataCW.push(pads[pi++ % 2]);

  const exp = new Uint8Array(512);
  const log = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    exp[i] = x;
    log[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) exp[i] = exp[i - 255];
  const gfMul = (a: number, b: number) => (a === 0 || b === 0 ? 0 : exp[log[a] + log[b]]);

  let gen = [1];
  for (let i = 0; i < 10; i++) {
    const next = new Array<number>(gen.length + 1).fill(0);
    for (let j = 0; j < gen.length; j++) {
      next[j] ^= gen[j];
      next[j + 1] ^= gfMul(gen[j], exp[i]);
    }
    gen = next;
  }
  const rem = new Array<number>(10).fill(0);
  for (const b of dataCW) {
    const f = b ^ (rem.shift() ?? 0);
    rem.push(0);
    for (let j = 0; j < 10; j++) rem[j] ^= gfMul(gen[j + 1], f);
  }
  const bitStream: number[] = [];
  [...dataCW, ...rem].forEach((c) => {
    for (let i = 7; i >= 0; i--) bitStream.push((c >> i) & 1);
  });

  const mod: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  const reserved: boolean[][] = Array.from({ length: N }, () => new Array<boolean>(N).fill(false));
  const setFn = (r: number, c: number, v: number) => {
    if (r >= 0 && r < N && c >= 0 && c < N) {
      mod[r][c] = v;
      reserved[r][c] = true;
    }
  };

  [
    [0, 0],
    [0, N - 7],
    [N - 7, 0],
  ].forEach(([fr, fc]) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const inside = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const dark = inside && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        setFn(fr + r, fc + c, dark ? 1 : 0);
      }
    }
  });
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      setFn(18 + r, 18 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1 ? 1 : 0);
    }
  }
  for (let i = 8; i < N - 8; i++) {
    setFn(6, i, i % 2 === 0 ? 1 : 0);
    setFn(i, 6, i % 2 === 0 ? 1 : 0);
  }
  for (let i = 0; i < 9; i++) {
    if (!reserved[8][i]) setFn(8, i, 0);
    if (!reserved[i][8]) setFn(i, 8, 0);
  }
  for (let i = N - 8; i < N; i++) {
    setFn(8, i, 0);
    setFn(i, 8, 0);
  }
  setFn(17, 8, 1);

  let bi = 0;
  let up = true;
  for (let col = N - 1; col >= 1; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < N; step++) {
      const r = up ? N - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (!reserved[r][c]) {
          const bit = bi < bitStream.length ? bitStream[bi++] : 0;
          mod[r][c] = (r + c) % 2 === 0 ? bit ^ 1 : bit;
        }
      }
    }
    up = !up;
  }

  const fmt = '111011111000100'.split('').map(Number);
  const posA: [number, number][] = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  ];
  const posB: [number, number][] = [
    [24, 8], [23, 8], [22, 8], [21, 8], [20, 8], [19, 8], [18, 8],
    [8, 17], [8, 18], [8, 19], [8, 20], [8, 21], [8, 22], [8, 23], [8, 24],
  ];
  for (let i = 0; i < 15; i++) {
    mod[posA[i][0]][posA[i][1]] = fmt[i];
    mod[posB[i][0]][posB[i][1]] = fmt[i];
  }
  return mod;
}
