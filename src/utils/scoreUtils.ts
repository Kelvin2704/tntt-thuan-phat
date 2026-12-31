import type {
  ClassScoreSheet,
  ParishClass,
  Person,
  ScoreColumnDef,
  ScoreRankRule,
  ScoreTerm,
  StudentDivisionCode,
} from '../types/parish';
import { getFullName } from './formatters';

export const DEFAULT_RANK_RULES: ScoreRankRule[] = [
  { id: 'rk-gioi', label: 'Giỏi', minScore: 8.0, pillClass: 'st-success' },
  { id: 'rk-kha', label: 'Khá', minScore: 6.5, pillClass: 'st-info' },
  { id: 'rk-tb', label: 'Trung bình', minScore: 5.0, pillClass: 'st-warning' },
  { id: 'rk-cd', label: 'Chưa đạt', minScore: 0, pillClass: 'st-error' },
];

export const PASS_FAIL_RANK_RULES: ScoreRankRule[] = [
  { id: 'rk-dat', label: 'Đạt', minScore: 5.0, pillClass: 'st-success' },
  { id: 'rk-cd', label: 'Chưa đạt', minScore: 0, pillClass: 'st-error' },
];

export function isJuniorDivision(div: StudentDivisionCode): boolean {
  return div === 'CHIEN_CON' || div === 'AU_NHI';
}

export function buildPresetColumns(preset: 'JUNIOR' | 'SENIOR'): ScoreColumnDef[] {
  if (preset === 'JUNIOR') {
    return [
      { id: 'hk1-kinh', term: 'HK1', name: 'Thuộc kinh / Trả bài', weight: 40 },
      { id: 'hk1-cc', term: 'HK1', name: 'Chuyên cần', weight: 30 },
      { id: 'hk1-thi', term: 'HK1', name: 'Thi HK1', weight: 30 },
      { id: 'hk2-kinh', term: 'HK2', name: 'Thuộc kinh / Trả bài', weight: 40 },
      { id: 'hk2-cc', term: 'HK2', name: 'Chuyên cần', weight: 30 },
      { id: 'hk2-thi', term: 'HK2', name: 'Thi HK2', weight: 30 },
    ];
  }
  return [
    { id: 'hk1-15p', term: 'HK1', name: 'Miệng / 15 phút', weight: 20 },
    { id: 'hk1-gk', term: 'HK1', name: 'Giữa kỳ (1 tiết)', weight: 30 },
    { id: 'hk1-thi', term: 'HK1', name: 'Thi HK1', weight: 50 },
    { id: 'hk2-15p', term: 'HK2', name: 'Miệng / 15 phút', weight: 20 },
    { id: 'hk2-gk', term: 'HK2', name: 'Giữa kỳ (1 tiết)', weight: 30 },
    { id: 'hk2-thi', term: 'HK2', name: 'Thi HK2', weight: 50 },
  ];
}

export function makeScoreSheetId(classId: string, academicYear: string): string {
  const yr = (academicYear || '2025-2026').trim() || '2025-2026';
  return `${classId}__${yr}`;
}

export function createDefaultClassScoreSheet(
  cls: ParishClass,
  academicYear = '2025-2026',
): ClassScoreSheet {
  const yr = (cls.academicYear || academicYear || '2025-2026').trim();
  const preset = isJuniorDivision(cls.division) ? 'JUNIOR' : 'SENIOR';
  return {
    id: makeScoreSheetId(cls.id, yr),
    classId: cls.id,
    academicYear: yr,
    hk1Weight: 40,
    rankingMode: 'DEFAULT',
    customRanks: DEFAULT_RANK_RULES.map((r) => ({ ...r })),
    columns: buildPresetColumns(preset),
    scores: {},
  };
}

export function roundScore1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function formatScore(val: number | null): string {
  if (val === null || Number.isNaN(val)) return '—';
  return val.toFixed(1).replace(/\.0$/, '');
}

export function clampScoreInput(raw: string): number | null {
  const trimmed = raw.trim().replace(',', '.');
  if (!trimmed) return null;
  const num = Number(trimmed);
  if (Number.isNaN(num) || !Number.isFinite(num)) return null;
  const clamped = Math.max(0, Math.min(10, num));
  return Math.round(clamped * 100) / 100;
}

export function calcTermAverage(
  personScores: Record<string, number> | undefined,
  columns: ScoreColumnDef[],
  term: ScoreTerm,
): number | null {
  if (!personScores) return null;
  const termCols = columns.filter((c) => c.term === term && c.weight > 0);
  let weightedSum = 0;
  let weightTotal = 0;
  for (const col of termCols) {
    const val = personScores[col.id];
    if (typeof val === 'number' && !Number.isNaN(val)) {
      weightedSum += val * col.weight;
      weightTotal += col.weight;
    }
  }
  if (weightTotal <= 0) return null;
  return roundScore1(weightedSum / weightTotal);
}

export function calcYearAverage(
  hk1Avg: number | null,
  hk2Avg: number | null,
  hk1Weight = 40,
): number | null {
  if (hk1Avg === null || hk2Avg === null) return null;
  const w1 = Math.max(0, Math.min(100, hk1Weight));
  const w2 = 100 - w1;
  if (w1 + w2 <= 0) return null;
  return roundScore1((hk1Avg * w1 + hk2Avg * w2) / 100);
}

export function resolveScoreRank(
  avg: number | null,
  sheet: Pick<ClassScoreSheet, 'rankingMode' | 'customRanks'>,
): ScoreRankRule | null {
  if (avg === null || sheet.rankingMode === 'NONE') return null;
  const rules =
    sheet.rankingMode === 'CUSTOM' && sheet.customRanks.length > 0
      ? sheet.customRanks
      : DEFAULT_RANK_RULES;
  const sorted = [...rules].sort((a, b) => b.minScore - a.minScore);
  for (const r of sorted) {
    if (avg >= r.minScore) return r;
  }
  return sorted[sorted.length - 1] || null;
}

export function exportClassScoresCsv(
  cls: ParishClass,
  students: Person[],
  sheet: ClassScoreSheet,
): void {
  const hk1Cols = sheet.columns.filter((c) => c.term === 'HK1');
  const hk2Cols = sheet.columns.filter((c) => c.term === 'HK2');
  const headers = [
    'STT',
    'User ID',
    'Tên Thánh',
    'Họ & Tên',
    ...hk1Cols.map((c) => `HK1 - ${c.name} (${c.weight}%)`),
    'TB HK1',
    ...hk2Cols.map((c) => `HK2 - ${c.name} (${c.weight}%)`),
    'TB HK2',
    `TB Cả năm (${sheet.hk1Weight}/${100 - sheet.hk1Weight})`,
    ...(sheet.rankingMode !== 'NONE' ? ['Xếp loại'] : []),
  ];

  const esc = (v: unknown) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };

  const rows = [...students].sort((a, b) => a.firstName.localeCompare(b.firstName, 'vi'));
  const lines = [headers.map(esc).join(',')];

  rows.forEach((p, idx) => {
    const pScores = sheet.scores[p.id] || {};
    const hk1 = calcTermAverage(pScores, sheet.columns, 'HK1');
    const hk2 = calcTermAverage(pScores, sheet.columns, 'HK2');
    const yr = calcYearAverage(hk1, hk2, sheet.hk1Weight);
    const rank = resolveScoreRank(yr ?? hk2 ?? hk1, sheet);
    const line: Array<string | number> = [
      idx + 1,
      p.userId,
      p.saintName,
      getFullName(p),
      ...hk1Cols.map((c) => (typeof pScores[c.id] === 'number' ? pScores[c.id] : '')),
      hk1 !== null ? hk1.toFixed(1) : '',
      ...hk2Cols.map((c) => (typeof pScores[c.id] === 'number' ? pScores[c.id] : '')),
      hk2 !== null ? hk2.toFixed(1) : '',
      yr !== null ? yr.toFixed(1) : '',
      ...(sheet.rankingMode !== 'NONE' ? [rank ? rank.label : ''] : []),
    ];
    lines.push(line.map(esc).join(','));
  });

  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Bang_diem_${cls.name.replace(/\s+/g, '_')}_${sheet.academicYear}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
