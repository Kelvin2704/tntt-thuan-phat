import type {
  DivisionCode,
  DivisionMeta,
  GradeMeta,
  InfoKey,
  ParishClass,
  PersonType,
  StaffTabKey,
  StudentDivisionCode,
} from '../types/parish';

export const STUDENT_DIV_TABS: DivisionCode[] = [
  'ALL',
  'CHIEN_CON',
  'AU_NHI',
  'THIEU_NHI',
  'NGHIA_SI',
  'HIEP_SI',
];

export const STUDENT_DIV_CODES: StudentDivisionCode[] = [
  'CHIEN_CON',
  'AU_NHI',
  'THIEU_NHI',
  'NGHIA_SI',
  'HIEP_SI',
];

export const STAFF_TABS: StaffTabKey[] = [
  'ALL',
  'PRIEST',
  'RELIGIOUS_SISTER',
  'SEMINARIAN',
  'CATECHIST_ALL',
];

export const DIVISIONS: Record<DivisionCode, DivisionMeta> = {
  ALL:          { code: 'ALL',          abbr: 'TC', shortName: 'Tất cả',          colorLabel: 'Trung tính', desc: 'Toàn bộ 5 ngành · các lớp giáo lý' },
  CHIEN_CON:    { code: 'CHIEN_CON',    abbr: 'CC', shortName: 'Chiên Con',       colorLabel: 'Hồng',       desc: 'Ngành Chiên Con · Lớp Khai Tâm' },
  AU_NHI:       { code: 'AU_NHI',       abbr: 'AN', shortName: 'Ấu Nhi',          colorLabel: 'Xanh lá',    desc: 'Ngành Ấu Nhi · Lớp Rước Lễ' },
  THIEU_NHI:    { code: 'THIEU_NHI',    abbr: 'TN', shortName: 'Thiếu Nhi',       colorLabel: 'Xanh dương', desc: 'Ngành Thiếu Nhi · Lớp Thêm Sức' },
  NGHIA_SI:     { code: 'NGHIA_SI',     abbr: 'NS', shortName: 'Nghĩa Sĩ',        colorLabel: 'Vàng',       desc: 'Ngành Nghĩa Sĩ · Lớp Bao Đồng' },
  HIEP_SI:      { code: 'HIEP_SI',      abbr: 'HS', shortName: 'Hiệp Sĩ',         colorLabel: 'Nâu',        desc: 'Ngành Hiệp Sĩ · Lớp Vào Đời' },
  HUYNH_TRUONG: { code: 'HUYNH_TRUONG', abbr: 'HT', shortName: 'Huynh Trưởng',    colorLabel: 'Đỏ',         desc: 'Ban Điều Hành & Huynh Trưởng / GLV' },
  CLERGY:       { code: 'CLERGY',       abbr: 'GX', shortName: 'Cha · Sơ · Thầy', colorLabel: 'Đen trầm',   desc: 'Cha Xứ, Quý Sơ và Quý Thầy' },
};

export const STAFF_GROUPS: Record<StaffTabKey, { code: StaffTabKey; label: string; divStyle: DivisionCode }> = {
  ALL:              { code: 'ALL',              label: 'Tất cả',       divStyle: 'ALL' },
  PRIEST:           { code: 'PRIEST',           label: 'Cha Xứ',       divStyle: 'CLERGY' },
  RELIGIOUS_SISTER: { code: 'RELIGIOUS_SISTER', label: 'Quý Sơ',       divStyle: 'CLERGY' },
  SEMINARIAN:       { code: 'SEMINARIAN',       label: 'Quý Thầy',     divStyle: 'CLERGY' },
  CATECHIST_ALL:    { code: 'CATECHIST_ALL',    label: 'Huynh Trưởng', divStyle: 'HUYNH_TRUONG' },
};

export const GRADES: GradeMeta[] = [
  { id: 'g-cc1', division: 'CHIEN_CON', name: 'Khai Tâm 1', birthYear: 2020, prevLabel: 'Mới vào' },
  { id: 'g-cc2', division: 'CHIEN_CON', name: 'Khai Tâm 2', birthYear: 2019, prevLabel: 'Khai Tâm 1' },
  { id: 'g-cc3', division: 'CHIEN_CON', name: 'Khai Tâm 3', birthYear: 2018, prevLabel: 'Khai Tâm 2' },
  { id: 'g-au1', division: 'AU_NHI',    name: 'Rước Lễ 1',  birthYear: 2018, prevLabel: 'Khai Tâm' },
  { id: 'g-au2', division: 'AU_NHI',    name: 'Rước Lễ 2',  birthYear: 2017, prevLabel: 'Rước Lễ 1' },
  { id: 'g-au3', division: 'AU_NHI',    name: 'Rước Lễ 3',  birthYear: 2016, prevLabel: 'Rước Lễ 2' },
  { id: 'g-ts1', division: 'THIEU_NHI', name: 'Thêm Sức 1', birthYear: 2015, prevLabel: 'Rước Lễ' },
  { id: 'g-ts2', division: 'THIEU_NHI', name: 'Thêm Sức 2', birthYear: 2014, prevLabel: 'Thêm Sức 1' },
  { id: 'g-ts3', division: 'THIEU_NHI', name: 'Thêm Sức 3', birthYear: 2013, prevLabel: 'Thêm Sức 2' },
  { id: 'g-ns1', division: 'NGHIA_SI',  name: 'Bao Đồng 1', birthYear: 2013, prevLabel: 'Thêm Sức' },
  { id: 'g-ns2', division: 'NGHIA_SI',  name: 'Bao Đồng 2', birthYear: 2012, prevLabel: 'Bao Đồng 1' },
  { id: 'g-ns3', division: 'NGHIA_SI',  name: 'Bao Đồng 3', birthYear: 2011, prevLabel: 'Bao Đồng 2' },
  { id: 'g-hs1', division: 'HIEP_SI',   name: 'Vào Đời 1',  birthYear: 2010, prevLabel: 'Bao Đồng' },
  { id: 'g-hs2', division: 'HIEP_SI',   name: 'Vào Đời 2',  birthYear: 2009, prevLabel: 'Vào Đời 1' },
  { id: 'g-hs3', division: 'HIEP_SI',   name: 'Vào Đời 3',  birthYear: 2008, prevLabel: 'Vào Đời 2' },
];

export const DEFAULT_CLASSES: ParishClass[] = [
  // Chiên Con — Khai Tâm (4 lớp)
  { id: 'cc-1a', gradeId: 'g-cc1', division: 'CHIEN_CON', name: 'Khai Tâm 1A',       short: '1A', room: 'Nhà Mục Vụ · P.101', targetCount: 30 },
  { id: 'cc-1b', gradeId: 'g-cc1', division: 'CHIEN_CON', name: 'Khai Tâm 1B',       short: '1B', room: 'Nhà Mục Vụ · P.102', targetCount: 29 },
  { id: 'cc-2a', gradeId: 'g-cc2', division: 'CHIEN_CON', name: 'Khai Tâm 2A',       short: '2A', room: 'Nhà Mục Vụ · P.103', targetCount: 31 },
  { id: 'cc-2b', gradeId: 'g-cc2', division: 'CHIEN_CON', name: 'Khai Tâm 2B',       short: '2B', room: 'Nhà Mục Vụ · P.104', targetCount: 28 },
  // Ấu Nhi — Rước Lễ (4 lớp)
  { id: 'au-1a', gradeId: 'g-au1', division: 'AU_NHI',    name: 'Rước Lễ 1A',        short: '1A', room: 'Lầu 1 · P.105', targetCount: 31 },
  { id: 'au-1b', gradeId: 'g-au1', division: 'AU_NHI',    name: 'Rước Lễ 1B',        short: '1B', room: 'Lầu 1 · P.106', targetCount: 30 },
  { id: 'au-2a', gradeId: 'g-au2', division: 'AU_NHI',    name: 'Rước Lễ 2A',        short: '2A', room: 'Lầu 1 · P.107', targetCount: 32 },
  { id: 'au-2b', gradeId: 'g-au2', division: 'AU_NHI',    name: 'Rước Lễ 2B',        short: '2B', room: 'Lầu 1 · P.108', targetCount: 29 },
  // Thiếu Nhi — Thêm Sức (6 lớp)
  { id: 'ts-1a', gradeId: 'g-ts1', division: 'THIEU_NHI', name: 'Thêm Sức 1A',       short: '1A', room: 'Lầu 2 · P.201', targetCount: 31 },
  { id: 'ts-1b', gradeId: 'g-ts1', division: 'THIEU_NHI', name: 'Thêm Sức 1B',       short: '1B', room: 'Lầu 2 · P.202', targetCount: 30 },
  { id: 'ts-db', gradeId: 'g-ts1', division: 'THIEU_NHI', name: 'Thêm Sức Đặc Biệt', short: 'ĐB', room: 'Lầu 2 · P.203', targetCount: 28 },
  { id: 'ts-2a', gradeId: 'g-ts2', division: 'THIEU_NHI', name: 'Thêm Sức 2A',       short: '2A', room: 'Lầu 2 · P.204', targetCount: 32 },
  { id: 'ts-2b', gradeId: 'g-ts2', division: 'THIEU_NHI', name: 'Thêm Sức 2B',       short: '2B', room: 'Lầu 2 · P.205', targetCount: 30 },
  { id: 'ts-2c', gradeId: 'g-ts2', division: 'THIEU_NHI', name: 'Thêm Sức 2C',       short: '2C', room: 'Lầu 2 · P.206', targetCount: 29 },
  // Nghĩa Sĩ — Bao Đồng (5 lớp)
  { id: 'ns-1a', gradeId: 'g-ns1', division: 'NGHIA_SI',  name: 'Bao Đồng 1A',       short: '1A', room: 'Nhà Mục Vụ · P.301', targetCount: 31 },
  { id: 'ns-1b', gradeId: 'g-ns1', division: 'NGHIA_SI',  name: 'Bao Đồng 1B',       short: '1B', room: 'Nhà Mục Vụ · P.302', targetCount: 29 },
  { id: 'bd-2a', gradeId: 'g-ns2', division: 'NGHIA_SI',  name: 'Bao Đồng 2A',       short: '2A', room: 'Nhà Mục Vụ · P.303', targetCount: 30 },
  { id: 'ns-2b', gradeId: 'g-ns2', division: 'NGHIA_SI',  name: 'Bao Đồng 2B',       short: '2B', room: 'Nhà Mục Vụ · P.304', targetCount: 30 },
  { id: 'ns-3',  gradeId: 'g-ns3', division: 'NGHIA_SI',  name: 'Bao Đồng 3',        short: '3',  room: 'Nhà Mục Vụ · P.305', targetCount: 29 },
  // Hiệp Sĩ — Vào Đời (4 lớp)
  { id: 'hs-1a', gradeId: 'g-hs1', division: 'HIEP_SI',   name: 'Vào Đời 1A',        short: '1A', room: 'Hội Trường · P.401', targetCount: 30 },
  { id: 'hs-1b', gradeId: 'g-hs1', division: 'HIEP_SI',   name: 'Vào Đời 1B',        short: '1B', room: 'Hội Trường · P.402', targetCount: 29 },
  { id: 'hs-2a', gradeId: 'g-hs2', division: 'HIEP_SI',   name: 'Vào Đời 2A',        short: '2A', room: 'Hội Trường · P.403', targetCount: 28 },
  { id: 'hs-2b', gradeId: 'g-hs2', division: 'HIEP_SI',   name: 'Vào Đời 2B',        short: '2B', room: 'Hội Trường · P.404', targetCount: 28 },
];

const LEGACY_CLASS_NAME_MAP: Record<string, string> = {
  'Chiên Con 1A': 'Khai Tâm 1A',
  'Chiên Con 1B': 'Khai Tâm 1B',
  'Chiên Con 2A': 'Khai Tâm 2A',
  'Chiên Con 2B': 'Khai Tâm 2B',
  'Ấu 1A': 'Rước Lễ 1A',
  'Ấu 1B': 'Rước Lễ 1B',
  'Ấu 2A': 'Rước Lễ 2A',
  'Ấu 2B': 'Rước Lễ 2B',
  'Nghĩa Sĩ 1A': 'Bao Đồng 1A',
  'Nghĩa Sĩ 1B': 'Bao Đồng 1B',
  'Nghĩa Sĩ 2A': 'Bao Đồng 2A',
  'Nghĩa Sĩ 2B': 'Bao Đồng 2B',
  'Nghĩa Sĩ 3': 'Bao Đồng 3',
  'Hiệp Sĩ 1A': 'Vào Đời 1A',
  'Hiệp Sĩ 1B': 'Vào Đời 1B',
  'Hiệp Sĩ 2A': 'Vào Đời 2A',
  'Hiệp Sĩ 2B': 'Vào Đời 2B',
};

export function migrateLegacyClassNames(classes: ParishClass[]): ParishClass[] {
  return classes.map((c) => {
    const renamed = LEGACY_CLASS_NAME_MAP[c.name];
    return renamed ? { ...c, name: renamed } : c;
  });
}

export const PERSON_TYPES: Record<PersonType, { label: string; isStaff: boolean }> = {
  PRIEST:           { label: 'Cha Xứ / Tuyên Úy',  isStaff: true },
  RELIGIOUS_SISTER: { label: 'Quý Sơ',             isStaff: true },
  SEMINARIAN:       { label: 'Quý Thầy',           isStaff: true },
  EXECUTIVE_LEADER: { label: 'Ban Điều Hành',      isStaff: true },
  CATECHIST:        { label: 'Huynh Trưởng / GLV', isStaff: true },
  STUDENT:          { label: 'Thiếu Nhi',          isStaff: false },
};

export const INFO_CONTENT: Record<InfoKey, { title: string; body: string }> = {
  about: {
    title: 'Đoàn TNTT Thuận Phát · Quản lý Con người',
    body: 'Nền tảng quản lý Thiếu Nhi Thánh Thể & Giáo lý (React + TypeScript) tập trung vào Hồ sơ 360°, phân cấp 5 ngành – 23 lớp, nhập danh sách từ Template/PDF tự cấp User ID và xét lên lớp cuối năm. Dữ liệu được lưu cục bộ trên trình duyệt của bạn.',
  },
  completeness: {
    title: 'Độ hoàn thiện hồ sơ',
    body: 'Tự động kiểm tra Ngày sinh, tên & SĐT phụ huynh hợp lệ (10 số), Địa chỉ và các Bí tích tương ứng theo từng ngành để Huynh trưởng bổ sung kịp thời.',
  },
  tenure: {
    title: 'Thời gian hoạt động',
    body: 'Lưu mốc thời gian phục vụ (Từ – Đến) của Quý Cha, Quý Sơ, Quý Thầy và Huynh Trưởng tại Giáo xứ.',
  },
  privacyPhone: {
    title: 'Bảo mật số điện thoại',
    body: 'Số điện thoại mặc định được ẩn bớt các chữ số ở giữa để tránh lộ thông tin khi xem danh sách nơi đông người. Bấm biểu tượng con mắt để xem đầy đủ khi cần liên hệ.',
  },
  attendancePreview: {
    title: 'Chuyên cần (Giai đoạn 2)',
    body: 'Ở giai đoạn tiếp theo, mã QR định danh sẽ kết nối trực tiếp với Lịch học & Thánh lễ (Có mặt · Vắng có phép · Vắng không phép).',
  },
};

export const APP_VERSION = 'v26.01';
