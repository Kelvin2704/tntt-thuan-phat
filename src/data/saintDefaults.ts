import type { Person, SaintFeastConfig } from '../types/parish';
import { normalizeVi, stripHonorificFromSaint } from '../utils/formatters';

export const DEFAULT_SAINT_FEASTS: SaintFeastConfig[] = [
  { id: 'st-giuse', saintName: 'Giuse', feastDay: '19/03', feastTitle: 'Thánh Giuse, Bạn Trăm Năm Đức Maria' },
  { id: 'st-giuse-tho', saintName: 'Giuse Thợ', feastDay: '01/05', feastTitle: 'Thánh Giuse Thợ' },
  { id: 'st-maria', saintName: 'Maria', feastDay: '15/08', feastTitle: 'Đức Mẹ Hồn Xác Lên Trời' },
  { id: 'st-maria-mc', saintName: 'Maria Mân Côi', feastDay: '07/10', feastTitle: 'Đức Mẹ Mân Côi' },
  { id: 'st-maria-vn', saintName: 'Maria Vô Nhiễm', feastDay: '08/12', feastTitle: 'Đức Mẹ Vô Nhiễm Nguyên Tội' },
  { id: 'st-teresa', saintName: 'Têrêsa', feastDay: '01/10', feastTitle: 'Thánh Têrêsa Hài Đồng Giêsu' },
  { id: 'st-px', saintName: 'Phanxicô Xaviê', feastDay: '03/12', feastTitle: 'Thánh Phanxicô Xaviê' },
  { id: 'st-pa', saintName: 'Phanxicô Assisi', feastDay: '04/10', feastTitle: 'Thánh Phanxicô thành Assisi' },
  { id: 'st-phero', saintName: 'Phêrô', feastDay: '29/06', feastTitle: 'Thánh Phêrô Tông Đồ' },
  { id: 'st-phaolo', saintName: 'Phaolô', feastDay: '29/06', feastTitle: 'Thánh Phaolô Tông Đồ' },
  { id: 'st-gioan-bt', saintName: 'Gioan Baotixita', feastDay: '24/06', feastTitle: 'Sinh Nhật Thánh Gioan Tẩy Giả' },
  { id: 'st-gioan', saintName: 'Gioan', feastDay: '27/12', feastTitle: 'Thánh Gioan Tông Đồ' },
  { id: 'st-anna', saintName: 'Anna', feastDay: '26/07', feastTitle: 'Thánh Anna, Thân Mẫu Đức Maria' },
  { id: 'st-micae', saintName: 'Micae', feastDay: '29/09', feastTitle: 'Tổng Lãnh Thiên Thần Micae' },
  { id: 'st-anton', saintName: 'Antôn', feastDay: '13/06', feastTitle: 'Thánh Antôn Padua' },
  { id: 'st-cecilia', saintName: 'Cecilia', feastDay: '22/11', feastTitle: 'Thánh Cecilia, Quan Thầy Ca Đoàn' },
  { id: 'st-daminh', saintName: 'Đaminh', feastDay: '08/08', feastTitle: 'Thánh Đa Minh' },
  { id: 'st-toma', saintName: 'Tôma', feastDay: '03/07', feastTitle: 'Thánh Tôma Tông Đồ' },
  { id: 'st-vinhson', saintName: 'Vinhsơn', feastDay: '27/09', feastTitle: 'Thánh Vinh Sơn Phaolô' },
  { id: 'st-matta', saintName: 'Matta', feastDay: '29/07', feastTitle: 'Thánh Matta' },
  { id: 'st-agatha', saintName: 'Agatha', feastDay: '05/02', feastTitle: 'Thánh Agatha' },
  { id: 'st-ane', saintName: 'Anê', feastDay: '21/01', feastTitle: 'Thánh Anê' },
  { id: 'st-laurenso', saintName: 'Laurensô', feastDay: '10/08', feastTitle: 'Thánh Laurensô Phó Tế' },
  { id: 'st-mattheo', saintName: 'Matthêu', feastDay: '21/09', feastTitle: 'Thánh Matthêu Tông Đồ' },
];

export function findSaintFeastConfig(
  saintName: string,
  configs: SaintFeastConfig[],
): SaintFeastConfig | undefined {
  const target = normalizeVi(stripHonorificFromSaint(saintName));
  if (!target) return undefined;
  return configs.find((c) => normalizeVi(c.saintName) === target);
}

export function resolvePersonFeastDay(
  person: Pick<Person, 'saintName' | 'feastDay'>,
  configs: SaintFeastConfig[],
): { feastDay: string; feastTitle?: string; isCustom: boolean } | null {
  const matched = findSaintFeastConfig(person.saintName, configs);
  const custom = (person.feastDay || '').trim();
  if (custom) {
    return {
      feastDay: custom,
      feastTitle: matched?.feastTitle,
      isCustom: !matched || matched.feastDay !== custom,
    };
  }
  if (matched) {
    return {
      feastDay: matched.feastDay,
      feastTitle: matched.feastTitle,
      isCustom: false,
    };
  }
  return null;
}

export interface UpcomingFeastMatch {
  person: Person;
  feastDay: string;
  feastTitle?: string;
  daysUntil: number;
}

export function getUpcomingFeastPeople(
  people: Person[],
  configs: SaintFeastConfig[],
  withinDays = 7,
): UpcomingFeastMatch[] {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const out: UpcomingFeastMatch[] = [];

  people.forEach((person) => {
    const resolved = resolvePersonFeastDay(person, configs);
    if (!resolved) return;
    const m = resolved.feastDay.match(/^(\d{1,2})\/(\d{1,2})$/);
    if (!m) return;
    const day = Number(m[1]);
    const month = Number(m[2]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return;

    let candidate = new Date(today.getFullYear(), month - 1, day);
    if (candidate < today) {
      candidate = new Date(today.getFullYear() + 1, month - 1, day);
    }
    const diffDays = Math.round((candidate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays >= 0 && diffDays <= withinDays) {
      out.push({
        person,
        feastDay: `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}`,
        feastTitle: resolved.feastTitle,
        daysUntil: diffDays,
      });
    }
  });

  return out.sort((a, b) => a.daysUntil - b.daysUntil);
}
