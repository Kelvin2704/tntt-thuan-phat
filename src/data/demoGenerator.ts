import { GRADES, PERSON_TYPES } from './constants';
import type { ParishClass, Person } from '../types/parish';

type PersonDraft = Omit<Person, 'id' | 'userId' | 'memberCode'>;

/**
 * Deterministic 100% synthetic Vietnamese Catholic dataset generator.
 * Contains ZERO real personal data (safe for public GitHub & Vercel demos).
 */
export function createDemoPeople(classesList: ParishClass[]): Person[] {
  const staff: PersonDraft[] = [
    {
      personType: 'PRIEST',
      division: 'CLERGY',
      classId: null,
      saintName: 'Lm. Giuse',
      lastMiddleName: 'Nguyễn Văn',
      firstName: 'Minh',
      gender: 'Nam',
      dob: '15/03/1978',
      birthPlace: 'TP.HCM',
      phone: '0903000101',
      email: 'chaxu@demo.gxthuanphat.org',
      address: 'Nhà Xứ Giáo Xứ Thuận Phát, Quận 7, TP.HCM',
      roleTitle: 'Cha Xứ · Cha Tuyên Úy Xứ Đoàn TNTT',
      assignedClasses: ['ALL'],
      activeFrom: '09/2021',
      activeTo: '',
      isCurrentActive: true,
      status: 'Đang phục vụ',
      sacraments: {
        baptism: { date: '20/04/1978', parish: 'GX Tân Định' },
        firstCommunion: { date: '1986', parish: 'GX Tân Định' },
        confirmation: { date: '1991', parish: 'GX Tân Định' },
      },
      notes: 'Phụ trách chung Ban Giáo Lý và Xứ Đoàn TNTT.',
    },
    {
      personType: 'RELIGIOUS_SISTER',
      division: 'CLERGY',
      classId: null,
      saintName: 'Sr. Maria',
      lastMiddleName: 'Trần Ngọc Thanh',
      firstName: 'Mai',
      gender: 'Nữ',
      dob: '12/08/1990',
      birthPlace: 'Đồng Nai',
      phone: '0908000102',
      email: 'sr.thanhmai@demo.gxthuanphat.org',
      address: 'Cộng đoàn Nữ tu, Quận 7, TP.HCM',
      roleTitle: 'GLV Phụ trách lớp Nghĩa Sĩ 2A & 2B',
      assignedClasses: ['bd-2a', 'ns-2b'],
      activeFrom: '08/2024',
      activeTo: '',
      isCurrentActive: true,
      status: 'Đang phục vụ',
      sacraments: {
        baptism: { date: '15/09/1990', parish: 'GX Xuân Lộc' },
        firstCommunion: { date: '1998', parish: 'GX Xuân Lộc' },
        confirmation: { date: '2003', parish: 'GX Xuân Lộc' },
      },
      notes: 'Đồng hành chuyên môn khối Nghĩa Sĩ.',
    },
    {
      personType: 'RELIGIOUS_SISTER',
      division: 'CLERGY',
      classId: null,
      saintName: 'Sr. Têrêsa',
      lastMiddleName: 'Phạm Thị Hồng',
      firstName: 'Ngọc',
      gender: 'Nữ',
      dob: '21/05/1988',
      birthPlace: 'Lâm Đồng',
      phone: '0907000103',
      email: 'sr.hongngoc@demo.gxthuanphat.org',
      address: 'Cộng đoàn Nữ tu, Quận 7, TP.HCM',
      roleTitle: 'Đặc trách khối Chiên Con & Ấu Nhi',
      assignedClasses: ['cc-1a', 'cc-1b', 'cc-2a', 'cc-2b'],
      activeFrom: '08/2023',
      activeTo: '',
      isCurrentActive: true,
      status: 'Đang phục vụ',
      sacraments: {
        baptism: { date: '10/06/1988', parish: 'GX Bảo Lộc' },
        firstCommunion: { date: '1996', parish: 'GX Bảo Lộc' },
        confirmation: { date: '2001', parish: 'GX Bảo Lộc' },
      },
      notes: 'Phụ trách chuyên môn giáo lý khối Khai Tâm.',
    },
    {
      personType: 'SEMINARIAN',
      division: 'CLERGY',
      classId: null,
      saintName: 'Thầy Phaolô',
      lastMiddleName: 'Trần Quang',
      firstName: 'Huy',
      gender: 'Nam',
      dob: '04/11/1996',
      birthPlace: 'TP.HCM',
      phone: '0912000104',
      email: 'thay.huy@demo.gxthuanphat.org',
      address: 'Nhà Xứ Giáo Xứ Thuận Phát, Quận 7',
      roleTitle: 'Thầy Giúp Xứ · Đồng hành Thêm Sức & Hiệp Sĩ',
      assignedClasses: ['ts-1a', 'ts-db', 'ts-2c', 'hs-1a', 'hs-2a'],
      activeFrom: '09/2025',
      activeTo: '06/2027',
      isCurrentActive: false,
      status: 'Đang phục vụ',
      sacraments: {
        baptism: { date: '10/12/1996', parish: 'GX Thị Nghè' },
        firstCommunion: { date: '2004', parish: 'GX Thị Nghè' },
        confirmation: { date: '2009', parish: 'GX Thị Nghè' },
      },
      notes: 'Thực tập mục vụ 2 niên khóa.',
    },
    {
      personType: 'EXECUTIVE_LEADER',
      division: 'HUYNH_TRUONG',
      classId: null,
      saintName: 'Giuse',
      lastMiddleName: 'Lê Hoàng',
      firstName: 'Nam',
      gender: 'Nam',
      dob: '22/06/1998',
      birthPlace: 'TP.HCM',
      phone: '0938000201',
      email: 'nam.le@demo.gxthuanphat.org',
      address: 'Phường Tân Kiểng, Quận 7, TP.HCM',
      roleTitle: 'Xứ Đoàn Trưởng · Phụ trách Hiệp Sĩ 1A & 2A',
      assignedClasses: ['hs-1a', 'hs-2a'],
      activeFrom: '06/2019',
      activeTo: '',
      isCurrentActive: true,
      status: 'Đang phục vụ',
      sacraments: {
        baptism: { date: '12/07/1998', parish: 'GX Thuận Phát' },
        firstCommunion: { date: '2007', parish: 'GX Thuận Phát' },
        confirmation: { date: '2011', parish: 'GX Thuận Phát' },
      },
      notes: 'Điều phối chung hoạt động 5 Ngành TNTT.',
    },
    {
      personType: 'CATECHIST',
      division: 'HUYNH_TRUONG',
      classId: null,
      saintName: 'Phêrô',
      lastMiddleName: 'Nguyễn Minh',
      firstName: 'Khang',
      gender: 'Nam',
      dob: '14/09/2001',
      birthPlace: 'TP.HCM',
      phone: '0909000202',
      email: 'minhkhang@demo.gxthuanphat.org',
      address: 'Phường Tân Kiểng, Quận 7, TP.HCM',
      roleTitle: 'Huynh Trưởng · GLV Phụ trách Nghĩa Sĩ 2A',
      assignedClasses: ['bd-2a'],
      activeFrom: '09/2022',
      activeTo: '',
      isCurrentActive: true,
      status: 'Đang phục vụ',
      sacraments: {
        baptism: { date: '20/10/2001', parish: 'GX Thuận Phát' },
        firstCommunion: { date: '2010', parish: 'GX Thuận Phát' },
        confirmation: { date: '2014', parish: 'GX Thuận Phát' },
      },
      notes: 'Phụ trách lớp Nghĩa Sĩ 2A.',
    },
    {
      personType: 'CATECHIST',
      division: 'HUYNH_TRUONG',
      classId: null,
      saintName: 'Maria',
      lastMiddleName: 'Phạm Thảo',
      firstName: 'Vy',
      gender: 'Nữ',
      dob: '03/02/2002',
      birthPlace: 'TP.HCM',
      phone: '0976000203',
      email: 'thaovy@demo.gxthuanphat.org',
      address: 'Phường Tân Quy, Quận 7, TP.HCM',
      roleTitle: 'Ngành Trưởng Chiên Con · GLV Chiên Con 1A & 1B',
      assignedClasses: ['cc-1a', 'cc-1b'],
      activeFrom: '09/2022',
      activeTo: '',
      isCurrentActive: true,
      status: 'Đang phục vụ',
      sacraments: {
        baptism: { date: '18/03/2002', parish: 'GX Thuận Phát' },
        firstCommunion: { date: '2011', parish: 'GX Thuận Phát' },
        confirmation: { date: '2015', parish: 'GX Thuận Phát' },
      },
      notes: '',
    },
    {
      personType: 'CATECHIST',
      division: 'HUYNH_TRUONG',
      classId: null,
      saintName: 'Têrêsa',
      lastMiddleName: 'Võ Ngọc Khánh',
      firstName: 'Linh',
      gender: 'Nữ',
      dob: '17/04/2003',
      birthPlace: 'TP.HCM',
      phone: '0906000204',
      email: 'khanhlinh@demo.gxthuanphat.org',
      address: 'Phường Tân Kiểng, Quận 7, TP.HCM',
      roleTitle: 'GLV Phụ trách Chiên Con 2A & 2B',
      assignedClasses: ['cc-2a', 'cc-2b'],
      activeFrom: '09/2023',
      activeTo: '',
      isCurrentActive: true,
      status: 'Đang phục vụ',
      sacraments: {
        baptism: { date: '01/06/2003', parish: 'GX Thuận Phát' },
        firstCommunion: { date: '2012', parish: 'GX Thuận Phát' },
        confirmation: { date: '2016', parish: 'GX Thuận Phát' },
      },
      notes: '',
    },
    {
      personType: 'CATECHIST',
      division: 'HUYNH_TRUONG',
      classId: null,
      saintName: 'Anna',
      lastMiddleName: 'Đặng Quỳnh',
      firstName: 'Như',
      gender: 'Nữ',
      dob: '09/10/2001',
      birthPlace: 'TP.HCM',
      phone: '0918000205',
      email: 'quynhnhu@demo.gxthuanphat.org',
      address: 'Phường Tân Thuận Tây, Quận 7, TP.HCM',
      roleTitle: 'Ngành Trưởng Ấu Nhi · GLV Ấu 1A & 1B',
      assignedClasses: ['au-1a', 'au-1b'],
      activeFrom: '09/2021',
      activeTo: '',
      isCurrentActive: true,
      status: 'Đang phục vụ',
      sacraments: {
        baptism: { date: '20/11/2001', parish: 'GX Thuận Phát' },
        firstCommunion: { date: '2010', parish: 'GX Thuận Phát' },
        confirmation: { date: '2014', parish: 'GX Thuận Phát' },
      },
      notes: '',
    },
    {
      personType: 'CATECHIST',
      division: 'HUYNH_TRUONG',
      classId: null,
      saintName: 'Antôn',
      lastMiddleName: 'Huỳnh Đức',
      firstName: 'Tài',
      gender: 'Nam',
      dob: '27/07/2002',
      birthPlace: 'TP.HCM',
      phone: '0932000206',
      email: 'ductai@demo.gxthuanphat.org',
      address: 'Phường Tân Thuận Tây, Quận 7, TP.HCM',
      roleTitle: 'GLV Phụ trách Ấu 2A & 2B',
      assignedClasses: ['au-2a', 'au-2b'],
      activeFrom: '09/2022',
      activeTo: '',
      isCurrentActive: true,
      status: 'Đang phục vụ',
      sacraments: {
        baptism: { date: '15/09/2002', parish: 'GX Thuận Phát' },
        firstCommunion: { date: '2011', parish: 'GX Thuận Phát' },
        confirmation: { date: '2015', parish: 'GX Thuận Phát' },
      },
      notes: '',
    },
    {
      personType: 'CATECHIST',
      division: 'HUYNH_TRUONG',
      classId: null,
      saintName: 'Gioan',
      lastMiddleName: 'Bùi Minh',
      firstName: 'Khoa',
      gender: 'Nam',
      dob: '11/01/2000',
      birthPlace: 'TP.HCM',
      phone: '0902000207',
      email: 'minhkhoa@demo.gxthuanphat.org',
      address: 'Phường Bình Thuận, Quận 7, TP.HCM',
      roleTitle: 'Ngành Trưởng Thiếu Nhi · GLV Thêm Sức 1A, 1B & Đặc Biệt',
      assignedClasses: ['ts-1a', 'ts-1b', 'ts-db'],
      activeFrom: '09/2020',
      activeTo: '',
      isCurrentActive: true,
      status: 'Đang phục vụ',
      sacraments: {
        baptism: { date: '28/02/2000', parish: 'GX Thuận Phát' },
        firstCommunion: { date: '2009', parish: 'GX Thuận Phát' },
        confirmation: { date: '2013', parish: 'GX Thuận Phát' },
      },
      notes: '',
    },
    {
      personType: 'CATECHIST',
      division: 'HUYNH_TRUONG',
      classId: null,
      saintName: 'Maria',
      lastMiddleName: 'Trương Bảo',
      firstName: 'Trâm',
      gender: 'Nữ',
      dob: '30/08/2001',
      birthPlace: 'TP.HCM',
      phone: '0963000208',
      email: 'baotram@demo.gxthuanphat.org',
      address: 'Phường Tân Kiểng, Quận 7, TP.HCM',
      roleTitle: 'GLV Phụ trách Thêm Sức 2A, 2B & 2C',
      assignedClasses: ['ts-2a', 'ts-2b', 'ts-2c'],
      activeFrom: '09/2022',
      activeTo: '',
      isCurrentActive: true,
      status: 'Đang phục vụ',
      sacraments: {
        baptism: { date: '15/10/2001', parish: 'GX Thuận Phát' },
        firstCommunion: { date: '2010', parish: 'GX Thuận Phát' },
        confirmation: { date: '2014', parish: 'GX Thuận Phát' },
      },
      notes: '',
    },
    {
      personType: 'EXECUTIVE_LEADER',
      division: 'HUYNH_TRUONG',
      classId: null,
      saintName: 'Đaminh',
      lastMiddleName: 'Phan Quốc',
      firstName: 'Bảo',
      gender: 'Nam',
      dob: '19/03/1999',
      birthPlace: 'TP.HCM',
      phone: '0908000209',
      email: 'quocbao@demo.gxthuanphat.org',
      address: 'Phường Tân Quy, Quận 7, TP.HCM',
      roleTitle: 'Xứ Đoàn Phó · Ngành Trưởng Nghĩa Sĩ',
      assignedClasses: ['ns-1a', 'ns-1b', 'ns-2b', 'ns-3'],
      activeFrom: '09/2019',
      activeTo: '',
      isCurrentActive: true,
      status: 'Đang phục vụ',
      sacraments: {
        baptism: { date: '25/04/1999', parish: 'GX Thuận Phát' },
        firstCommunion: { date: '2008', parish: 'GX Thuận Phát' },
        confirmation: { date: '2012', parish: 'GX Thuận Phát' },
      },
      notes: '',
    },
    {
      personType: 'CATECHIST',
      division: 'HUYNH_TRUONG',
      classId: null,
      saintName: 'Cêcilia',
      lastMiddleName: 'Ngô Thanh',
      firstName: 'Huyền',
      gender: 'Nữ',
      dob: '05/12/2000',
      birthPlace: 'TP.HCM',
      phone: '0979000210',
      email: 'thanhhuyen@demo.gxthuanphat.org',
      address: 'Phường Tân Thuận Đông, Quận 7, TP.HCM',
      roleTitle: 'GLV Phụ trách Hiệp Sĩ 1B & 2B',
      assignedClasses: ['hs-1b', 'hs-2b'],
      activeFrom: '09/2021',
      activeTo: '',
      isCurrentActive: true,
      status: 'Đang phục vụ',
      sacraments: {
        baptism: { date: '14/01/2001', parish: 'GX Thuận Phát' },
        firstCommunion: { date: '2009', parish: 'GX Thuận Phát' },
        confirmation: { date: '2013', parish: 'GX Thuận Phát' },
      },
      notes: '',
    },
  ];

  let seed = 20260705;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
  const pad2 = (n: number) => String(n).padStart(2, '0');

  const SURNAMES = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý', 'Đào', 'Trương', 'Đinh', 'Mai'];
  const SAINTS_M = ['Giuse', 'Phêrô', 'Phaolô', 'Gioan', 'Đaminh', 'Antôn', 'Phanxicô Xaviê', 'Vinh Sơn', 'Tôma', 'Micae', 'Augustinô', 'Gioan Baotixita', 'Stêphanô', 'Luy', 'Anrê'];
  const SAINTS_F = ['Maria', 'Têrêsa', 'Anna', 'Cêcilia', 'Catarina', 'Agata', 'Lucia', 'Mônica', 'Isave', 'Madalena', 'Clara', 'Mácta', 'Anê', 'Maria Goretti'];
  const MID_M = ['Minh', 'Gia', 'Hoàng', 'Quốc', 'Tuấn', 'Đức', 'Anh', 'Bảo', 'Thành', 'Nhật', 'Phúc', 'Đăng', 'Hải', 'Thiên', 'Khánh', 'Hữu', 'Ngọc Minh', 'Trần Gia'];
  const MID_F = ['Ngọc', 'Thị Minh', 'Bảo', 'Khánh', 'Phương', 'Thùy', 'Hoàng', 'Thanh', 'Thiên', 'Quỳnh', 'Gia', 'Minh', 'Hồng', 'Thảo', 'Ngọc Bảo', 'Trần Nhã'];
  const FIRST_M = ['An', 'Anh', 'Bảo', 'Bình', 'Danh', 'Đăng', 'Đạt', 'Đức', 'Dũng', 'Duy', 'Hải', 'Hiếu', 'Hoàng', 'Huy', 'Hưng', 'Khang', 'Khánh', 'Khoa', 'Khôi', 'Kiệt', 'Lâm', 'Long', 'Luân', 'Minh', 'Nam', 'Nghĩa', 'Nhân', 'Nhật', 'Phát', 'Phong', 'Phúc', 'Quân', 'Quang', 'Sơn', 'Tài', 'Tâm', 'Thái', 'Thành', 'Thiện', 'Thịnh', 'Thông', 'Toàn', 'Trí', 'Trọng', 'Trung', 'Tuấn', 'Tùng', 'Vinh', 'Vũ'];
  const FIRST_F = ['An', 'Anh', 'Ánh', 'Ân', 'Châu', 'Chi', 'Diệp', 'Dung', 'Duyên', 'Giang', 'Hà', 'Hân', 'Hạnh', 'Hằng', 'Hiền', 'Hoa', 'Hương', 'Huyền', 'Khánh', 'Khuê', 'Lam', 'Lan', 'Linh', 'Ly', 'Mai', 'My', 'Nga', 'Ngân', 'Ngọc', 'Nhi', 'Như', 'Oanh', 'Phương', 'Quỳnh', 'Tâm', 'Thanh', 'Thảo', 'Thơ', 'Thư', 'Thủy', 'Tiên', 'Trang', 'Trâm', 'Trân', 'Trinh', 'Trúc', 'Tú', 'Uyên', 'Vân', 'Vy', 'Yến'];
  const FATHER_NAMES = ['Văn Hùng', 'Minh Tuấn', 'Quốc Dũng', 'Thanh Hải', 'Văn Cường', 'Hoàng Nam', 'Đức Thịnh', 'Văn Thắng', 'Công Khanh', 'Ngọc Toàn', 'Tấn Phát', 'Xuân Sơn', 'Văn Bình', 'Hữu Nghĩa', 'Minh Triết', 'Đình Khoa'];
  const MOTHER_NAMES = ['Thị Thu Hà', 'Thị Thanh Vân', 'Thị Ngọc Mai', 'Thị Hồng Gấm', 'Thị Mỹ Hạnh', 'Thị Lan Phương', 'Thị Bích Ngọc', 'Thị Kim Dung', 'Thị Thảo Nguyên', 'Thị Thùy Trang', 'Thị Xuân Hương', 'Thị Ánh Tuyết', 'Thị Cẩm Tiên', 'Thị Hoàng Yến'];
  const STREETS = [
    'Huỳnh Tấn Phát, P. Tân Thuận Tây, Q7',
    'Lâm Văn Bền, P. Tân Kiểng, Q7',
    'Trần Xuân Soạn, P. Tân Kiểng, Q7',
    'Nguyễn Thị Thập, P. Bình Thuận, Q7',
    'Lê Văn Lương, P. Tân Phong, Q7',
    'Bùi Văn Ba, P. Tân Thuận Đông, Q7',
    'Đường số 15, P. Tân Quy, Q7',
    'Đường số 17, P. Tân Thuận Tây, Q7',
    'Đường Tân Mỹ, P. Tân Phú, Q7',
    'Nguyễn Văn Linh, P. Bình Thuận, Q7',
    'Đào Trí, P. Phú Thuận, Q7',
    'Huỳnh Tấn Phát, TT Nhà Bè',
  ];
  const PARISHES = ['GX Thuận Phát', 'GX Thuận Phát', 'GX Thuận Phát', 'GX Mẫu Tâm', 'GX Tân Mỹ', 'GX Bình Xuyên', 'GX Mông Triệu', 'GX Gia Định'];
  const PREFIXES = ['090', '091', '093', '096', '097', '098', '038', '070', '083'];

  const genPhone = () => {
    let num = pick(PREFIXES);
    for (let i = 0; i < 7; i++) num += Math.floor(rand() * 10);
    return num;
  };

  const generatedStudents: PersonDraft[] = [
    {
      personType: 'STUDENT',
      division: 'NGHIA_SI',
      classId: 'bd-2a',
      previousClass: 'Nghĩa Sĩ 1A',
      saintName: 'Maria',
      lastMiddleName: 'Nguyễn Minh Hoài',
      firstName: 'An',
      gender: 'Nữ',
      dob: '18/04/2012',
      birthPlace: 'TP.HCM',
      sacraments: {
        baptism: { date: '22/06/2012', parish: 'GX Thuận Phát' },
        firstCommunion: { date: '11/06/2023', parish: 'GX Thuận Phát' },
        confirmation: { date: '06/07/2025', parish: 'GX Thuận Phát' },
      },
      guardians: {
        father: 'Giuse Nguyễn Minh Quân',
        mother: 'Maria Trần Thị Thu Hà',
        phones: ['0900112233'],
      },
      address: '54 Đường số 15, P. Tân Phong, Q7',
      status: 'Đang sinh hoạt',
      notes: 'Chị gái của Minh Châu (Chiên Con 1A).',
    },
    {
      personType: 'STUDENT',
      division: 'CHIEN_CON',
      classId: 'cc-1a',
      previousClass: 'Mới vào',
      saintName: 'Têrêsa',
      lastMiddleName: 'Nguyễn Minh',
      firstName: 'Châu',
      gender: 'Nữ',
      dob: '14/05/2020',
      birthPlace: 'TP.HCM',
      sacraments: {
        baptism: { date: '20/07/2020', parish: 'GX Thuận Phát' },
        firstCommunion: { date: '', parish: '' },
        confirmation: { date: '', parish: '' },
      },
      guardians: {
        father: 'Giuse Nguyễn Minh Quân',
        mother: 'Maria Trần Thị Thu Hà',
        phones: ['0900112233'],
      },
      address: '54 Đường số 15, P. Tân Phong, Q7',
      status: 'Đang sinh hoạt',
      notes: 'Em gái của Hoài An (Nghĩa Sĩ 2A).',
    },
  ];

  classesList.forEach((cls) => {
    const grade = GRADES.find((g) => g.id === cls.gradeId);
    const baseYear = grade?.birthYear || 2014;
    const startIdx = cls.id === 'cc-1a' || cls.id === 'bd-2a' ? 2 : 1;
    const total = cls.targetCount || 30;

    for (let i = startIdx; i <= total; i++) {
      const isMale = rand() < 0.5;
      const surname = pick(SURNAMES);
      const mid = isMale ? pick(MID_M) : pick(MID_F);
      const firstName = isMale ? pick(FIRST_M) : pick(FIRST_F);
      const saintName = isMale ? pick(SAINTS_M) : pick(SAINTS_F);
      const y = baseYear + (rand() < 0.2 ? 1 : 0);
      const m = 1 + Math.floor(rand() * 12);
      const d = 1 + Math.floor(rand() * 28);
      const missingRoll = rand();
      const missingPhone = missingRoll < 0.08;
      const missingBap = missingRoll >= 0.08 && missingRoll < 0.16;
      const missingDob = missingRoll >= 0.16 && missingRoll < 0.20;

      const bapMonth = Math.min(12, m + 1 + Math.floor(rand() * 2));
      const bapYear = bapMonth < m ? y + 1 : y;
      const hasFC = ['THIEU_NHI', 'NGHIA_SI', 'HIEP_SI'].includes(cls.division);
      const hasCF = ['NGHIA_SI', 'HIEP_SI'].includes(cls.division);
      const motherSur = pick(SURNAMES);
      const phones = missingPhone ? [] : rand() < 0.45 ? [genPhone(), genPhone()] : [genPhone()];
      const houseNo = `${12 + Math.floor(rand() * 480)}${rand() < 0.35 ? '/' + (1 + Math.floor(rand() * 45)) : ''}`;

      generatedStudents.push({
        personType: 'STUDENT',
        division: cls.division,
        classId: cls.id,
        previousClass: cls.id === 'ts-db' ? 'Chuyển xứ về' : grade?.prevLabel || '',
        saintName,
        lastMiddleName: `${surname} ${mid}`,
        firstName,
        gender: isMale ? 'Nam' : 'Nữ',
        dob: missingDob ? '' : `${pad2(d)}/${pad2(m)}/${y}`,
        birthPlace: rand() < 0.8 ? 'TP.HCM' : pick(['Đồng Nai', 'Long An', 'Tiền Giang', 'Bình Định', 'Lâm Đồng']),
        sacraments: {
          baptism: missingBap
            ? { date: '', parish: '' }
            : { date: `${pad2(1 + Math.floor(rand() * 28))}/${pad2(bapMonth)}/${bapYear}`, parish: pick(PARISHES) },
          firstCommunion: hasFC ? { date: `11/06/${y + 10}`, parish: 'GX Thuận Phát' } : { date: '', parish: '' },
          confirmation: hasCF ? { date: `06/07/${y + 13}`, parish: 'GX Thuận Phát' } : { date: '', parish: '' },
        },
        guardians: missingPhone
          ? { father: '', mother: '', phones: [] }
          : {
              father: `${pick(SAINTS_M)} ${surname} ${pick(FATHER_NAMES)}`,
              mother: `${pick(SAINTS_F)} ${motherSur} ${pick(MOTHER_NAMES)}`,
              phones,
            },
        address: missingPhone ? '' : `${houseNo} ${pick(STREETS)}`,
        status: 'Đang sinh hoạt',
        notes: cls.id === 'ts-db' && i <= 3 ? 'Học lớp Thêm Sức Đặc Biệt (bù chương trình).' : '',
      });
    }
  });

  let clSeq = 0;
  let htSeq = 0;
  let tnSeq = 0;

  return [...staff, ...generatedStudents].map((p) => {
    const isClergy = ['PRIEST', 'RELIGIOUS_SISTER', 'SEMINARIAN'].includes(p.personType);
    const isStaff = PERSON_TYPES[p.personType].isStaff;
    const uid = isClergy
      ? `USR-CL-${String(++clSeq).padStart(4, '0')}`
      : isStaff
        ? `USR-HT-${String(++htSeq).padStart(4, '0')}`
        : `USR-TN-${String(++tnSeq).padStart(4, '0')}`;
    return { ...p, id: uid, userId: uid, memberCode: uid };
  });
}
