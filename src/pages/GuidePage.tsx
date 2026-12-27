import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowsLeftRight,
  Books,
  CalendarBlank,
  CalendarSlash,
  CloudCheck,
  GraduationCap,
  HandSwipeRight,
  HandTap,
  House,
  MagnifyingGlass,
  MagnifyingGlassPlus,
  QrCode,
  SlidersHorizontal,
  UploadSimple,
  UserCircle,
  UsersThree,
  X,
} from '@phosphor-icons/react';
import { BackButton } from '../components/BackButton';
import { SearchableSelect } from '../components/SearchableSelect';
import { normalizeVi } from '../utils/formatters';

interface GuidePageProps {
  onBack: () => void;
  onLongPressBack?: () => void;
  onTryQrScanner: () => void;
  onTryQrBatch: () => void;
  onTryImport: () => void;
  onTryYearEnd: () => void;
  onTryHolidays: () => void;
  onTrySchedule: () => void;
  onTryAccount: () => void;
}

type GuideCategory =
  | 'ALL'
  | 'NAV'
  | 'GESTURES'
  | 'QR'
  | 'CLASSES'
  | 'SCHEDULE'
  | 'ACCOUNT';

interface GuideSectionItem {
  id: string;
  category: Exclude<GuideCategory, 'ALL'>;
  title: string;
  summary: string;
  accentBg: string;
  accentFg: string;
  Icon: typeof QrCode;
  steps: Array<{ title: string; desc: string }>;
  visual?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  keywords: string;
}

const CATEGORY_OPTIONS: Array<{ value: GuideCategory; label: string; subtitle: string }> = [
  { value: 'ALL', label: 'Tất cả hướng dẫn (7 mục)', subtitle: 'Xem trọn bộ cẩm nang sử dụng' },
  { value: 'NAV', label: 'Cấu trúc & Điều hướng', subtitle: '4 tab chính, Truy cập nhanh & nút QR' },
  { value: 'GESTURES', label: 'Cử chỉ vuốt trên điện thoại', subtitle: 'Vuốt chuyển trang, vuốt quay lại, nhấn giữ' },
  { value: 'QR', label: 'Quét QR & In thẻ điểm danh', subtitle: 'Điểm danh, tra cứu, Zoom camera, tải thẻ' },
  { value: 'CLASSES', label: 'Lớp học, Nhập file & Xét cuối năm', subtitle: 'Import PDF/Link, hồ sơ 360°, lên lớp' },
  { value: 'SCHEDULE', label: 'Lịch học & Ngày nghỉ lễ', subtitle: 'Lặp hàng tuần, miễn điểm danh ngày lễ' },
  { value: 'ACCOUNT', label: 'Tài khoản & Google Cloud', subtitle: 'Đồng bộ miễn phí, phân công lớp, cỡ chữ' },
];

export const GuidePage: React.FC<GuidePageProps> = ({
  onBack,
  onLongPressBack,
  onTryQrScanner,
  onTryQrBatch,
  onTryImport,
  onTryYearEnd,
  onTryHolidays,
  onTrySchedule,
  onTryAccount,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<GuideCategory>('ALL');

  const sections: GuideSectionItem[] = useMemo(
    () => [
      {
        id: 'nav-overview',
        category: 'NAV',
        title: '1. Cấu trúc 4 trang chính & Nút Quét QR',
        summary: 'Mọi thao tác hàng tuần nằm gọn dưới ngón cái.',
        accentBg: 'var(--p-brand-soft)',
        accentFg: 'var(--p-brand-text)',
        Icon: House,
        keywords: 'tong quan lop hoc lich hoc tai khoan thanh dieu huong nav fab qr',
        visual: (
          <div className="rounded-2xl p-3 p-subtle space-y-2">
            <div className="flex items-center gap-2">
              <div
                className="flex-1 h-12 rounded-full px-2 grid grid-cols-4 items-center text-[10px] font-bold"
                style={{ background: 'var(--p-dock-bg)', color: 'rgba(255,255,255,0.8)' }}
              >
                <span className="h-9 rounded-full flex flex-col items-center justify-center bg-white text-[#1F1A1C]">
                  <House size={14} weight="fill" />
                  <span>Tổng quan</span>
                </span>
                <span className="flex flex-col items-center justify-center">
                  <Books size={14} />
                  <span>Lớp học</span>
                </span>
                <span className="flex flex-col items-center justify-center">
                  <CalendarBlank size={14} />
                  <span>Lịch học</span>
                </span>
                <span className="flex flex-col items-center justify-center">
                  <UserCircle size={14} />
                  <span>Tài khoản</span>
                </span>
              </div>
              <span
                className="w-12 h-12 rounded-full flex items-center justify-center shrink-0 shadow-md"
                style={{ background: 'var(--p-brand)', color: 'var(--p-on-brand)' }}
              >
                <QrCode size={21} weight="bold" />
              </span>
            </div>
            <div className="text-[11.5px] p-muted text-center">
              Chạm hoặc <strong>vuốt trái / phải</strong> để đổi 4 trang chính · Nút đỏ bên phải mở{' '}
              <strong>Quét QR 1 chạm</strong>
            </div>
          </div>
        ),
        steps: [
          {
            title: 'Tổng quan & Truy cập nhanh',
            desc: 'Xem sĩ số toàn Xứ Đoàn, 5 khối ngành và 8 lối tắt nhanh (Thiếu nhi, Ban Giáo Lý, Ngày nghỉ, Nhập lớp, Tải QR...).',
          },
          {
            title: 'Lớp học & Lịch học',
            desc: 'Hai phân hệ dùng mỗi tuần: quản lý từng lớp, xem lịch Chúa Nhật / Thứ Năm và bấm điểm danh trực tiếp.',
          },
          {
            title: 'Nút dấu + trên góc phải Header',
            desc: 'Dùng để tạo mới tương ứng theo từng trang (Tạo lớp, Thêm thiếu nhi, Thêm buổi học / ngày nghỉ).',
          },
        ],
      },
      {
        id: 'mobile-gestures',
        category: 'GESTURES',
        title: '2. Bộ 4 cử chỉ vuốt & nhấn giữ cực nhanh',
        summary: 'Thao tác bằng 1 tay mượt mà như ứng dụng gốc trên iPhone.',
        accentBg: 'rgba(37, 99, 235, 0.12)',
        accentFg: '#2563EB',
        Icon: HandSwipeRight,
        keywords: 'vuot quay lai chuyen trang nhan giu back lich su dieu huong cu chi gesture',
        visual: (
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-2xl p-3 p-subtle space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold" style={{ color: '#2563EB' }}>
                <ArrowsLeftRight size={15} weight="bold" />
                <span>Vuốt trái / phải</span>
              </div>
              <p className="text-[11.5px] p-muted leading-snug">
                Chuyển nhanh giữa 4 trang chính, đổi tuần lịch học hoặc đổi thiếu nhi kế tiếp.
              </p>
            </div>
            <div className="rounded-2xl p-3 p-subtle space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--p-brand-text)' }}>
                <HandSwipeRight size={15} weight="bold" />
                <span>Vuốt từ mép trái</span>
              </div>
              <p className="text-[11.5px] p-muted leading-snug">
                Kéo nhẹ từ cạnh trái màn hình sang phải để quay lại trang trước (giữ đúng vị trí cuộn).
              </p>
            </div>
            <div className="rounded-2xl p-3 p-subtle space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold" style={{ color: '#9333EA' }}>
                <HandTap size={15} weight="bold" />
                <span>Nhấn giữ nút &lt;</span>
              </div>
              <p className="text-[11.5px] p-muted leading-snug">
                Giữ nút quay lại ~0.4 giây để mở lộ trình trang và nhảy thẳng về <strong>Trang chủ</strong>.
              </p>
            </div>
            <div className="rounded-2xl p-3 p-subtle space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold" style={{ color: '#16A34A' }}>
                <MagnifyingGlassPlus size={15} weight="bold" />
                <span>Chụm 2 ngón (QR)</span>
              </div>
              <p className="text-[11.5px] p-muted leading-snug">
                Phóng to / thu nhỏ Camera từ 1× đến 3× ngay trong màn hình quét QR nền tối.
              </p>
            </div>
          </div>
        ),
        steps: [
          {
            title: 'Quay lại đúng tab & vị trí cũ',
            desc: 'Ví dụ đang ở tab Điểm danh của hồ sơ rồi bấm xem chi tiết buổi, khi vuốt quay lại vẫn giữ đúng tab Điểm danh.',
          },
        ],
      },
      {
        id: 'qr-scanner',
        category: 'QR',
        title: '3. Quét mã QR điểm danh nền tối toàn màn hình',
        summary: 'Mở 1 chạm từ nút tròn đỏ — tự nhận buổi học hôm nay.',
        accentBg: 'rgba(20, 20, 26, 0.90)',
        accentFg: '#F5A3AE',
        Icon: QrCode,
        keywords: 'quet qr diem danh camera zoom den pin tra cuu ho so hoan tac co phep',
        visual: (
          <div className="rounded-2xl p-3.5 bg-[#121216] text-white space-y-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="px-2.5 py-1 rounded-full bg-white text-[#141418] font-bold">
                Điểm danh
              </span>
              <span className="text-white/65">Tra cứu</span>
              <span className="inline-flex items-center gap-1 text-[#F5A3AE] font-semibold">
                <SlidersHorizontal size={13} weight="bold" /> Tùy chọn
              </span>
            </div>
            <div className="flex items-center justify-center gap-2 py-2">
              <div className="w-16 h-16 rounded-2xl border-2 border-emerald-400/80 flex items-center justify-center relative">
                <QrCode size={28} className="text-white/90" />
              </div>
              <div className="text-xs space-y-1 flex-1 min-w-0">
                <div className="font-bold text-emerald-400">Zoom 1× · 1.5× · 2× · 3×</div>
                <div className="text-[11px] text-white/70 leading-snug">
                  Quét liên tiếp hoặc từng em · Ghi <strong>Có mặt</strong> / <strong>Có phép</strong> · Có nút <strong>Hoàn tác</strong> nếu quét nhầm.
                </div>
              </div>
            </div>
          </div>
        ),
        steps: [
          {
            title: 'Tự chọn buổi học hôm nay',
            desc: 'Mỗi Chúa Nhật bấm nút QR là máy tự chọn sẵn Thánh lễ hoặc Giáo lý theo giờ hiện tại. Có thể chạm thanh phía trên để đổi buổi hoặc lọc lớp.',
          },
          {
            title: 'Chế độ Tra cứu nhanh',
            desc: 'Đổi sang tab "Tra cứu" để quét thẻ của bất kỳ em nào (hoặc mã QR dán cửa lớp) và mở thẳng Hồ sơ 360° mà không ghi điểm danh.',
          },
          {
            title: 'Quét từ ảnh hoặc Nhập mã',
            desc: 'Nếu thẻ bị mờ hoặc chưa mở camera, bấm "Ảnh thẻ" để quét từ ảnh có sẵn hoặc "Nhập mã" để tìm tên em ghi điểm danh nhanh.',
          },
        ],
        actionLabel: 'Mở màn hình Quét QR ngay',
        onAction: onTryQrScanner,
      },
      {
        id: 'qr-cards',
        category: 'QR',
        title: '4. Tải & In thẻ QR định danh (Employee Card)',
        summary: 'Mỗi em có 1 thẻ QR phân màu nhẹ theo ngành, sẵn sàng in.',
        accentBg: 'rgba(184, 58, 75, 0.12)',
        accentFg: 'var(--p-brand-text)',
        Icon: UsersThree,
        keywords: 'in the qr tai the employee card hang loat png',
        steps: [
          {
            title: 'Tải hàng loạt theo lớp',
            desc: 'Vào Truy cập nhanh → "Tải thẻ QR", chọn 1 hoặc nhiều lớp qua ô Dropdown tìm kiếm. Hệ thống tự ghép tối đa 9 thẻ/trang PNG sắc nét để đem đi in.',
          },
          {
            title: 'Tải thẻ riêng từng em hoặc mã QR lớp',
            desc: 'Mở Hồ sơ 360° để quét trực tiếp hoặc tải thẻ lẻ; mở tab Thông tin trong Chi tiết lớp để tải mã QR định danh của lớp.',
          },
        ],
        actionLabel: 'Mở Tải thẻ QR theo lớp',
        onAction: onTryQrBatch,
      },
      {
        id: 'import-and-yearend',
        category: 'CLASSES',
        title: '5. Nhập danh sách từ File / Link & Xét lên lớp cuối năm',
        summary: 'Không cần gõ tay — nhập nguyên lớp trong 10 giây.',
        accentBg: 'rgba(22, 163, 74, 0.12)',
        accentFg: '#16A34A',
        Icon: UploadSimple,
        keywords: 'nhap file pdf csv google sheets link template xet len lop o lai cuoi nam',
        steps: [
          {
            title: 'Nhập từ File PDF / CSV hoặc đường dẫn',
            desc: 'Vào "Nhập lớp", tải file Template mẫu chuẩn hoặc tải lên file PDF/link danh sách. Hệ thống tự tách Tên Thánh, Họ tên, phụ huynh, Bí tích và tự cấp User ID (USR-TN-...).',
          },
          {
            title: 'Xét lên lớp / Ở lại cuối năm',
            desc: 'Vào "Xét cuối năm" (hoặc trong menu More của lớp), chọn lớp, chọn hàng loạt em lên lớp hay ở lại, nhập lý do và lưu vào Lịch sử lớp học.',
          },
        ],
        actionLabel: 'Mở Nhập danh sách lớp',
        onAction: onTryImport,
      },
      {
        id: 'schedule-holidays',
        category: 'SCHEDULE',
        title: '6. Lịch học lặp hàng tuần & Cấu hình ngày nghỉ lễ',
        summary: 'Tạo 1 lần cho cả học kỳ — ngày nghỉ tự động miễn điểm danh.',
        accentBg: 'rgba(147, 51, 234, 0.12)',
        accentFg: '#9333EA',
        Icon: CalendarSlash,
        keywords: 'lich hoc lap hang tuan ngay nghi le mien diem danh thanh le chao co',
        steps: [
          {
            title: 'Tạo nhanh lịch lặp mỗi tuần',
            desc: 'Trong tab Lịch học, bấm dấu `+` và bật tùy chọn "Lặp lại hàng tuần" (4, 8, 12 tuần...) hoặc bấm tạo nhanh 4 Chúa Nhật tới trong menu More.',
          },
          {
            title: 'Gắn ngày nghỉ / lễ trùng lịch',
            desc: 'Vào "Ngày nghỉ" để thêm ngày lễ/nghỉ Tết/nghỉ hè. Mọi buổi học trùng ngày sẽ tự động chuyển sang trạng thái Miễn điểm danh mà không phải xóa từng buổi.',
          },
          {
            title: 'Quy tắc điểm danh ngày tương lai / quá khứ',
            desc: 'Ngày chưa tới chỉ cho phép ghi nhận Xin phép trước; ngày hôm nay và quá khứ cho phép quét QR hoặc cập nhật đầy đủ.',
          },
        ],
        actionLabel: 'Mở Lịch học & Điểm danh',
        onAction: onTrySchedule,
      },
      {
        id: 'account-cloud',
        category: 'ACCOUNT',
        title: '7. Tài khoản, Phân công lớp & Lưu trữ Google Cloud',
        summary: 'Đồng bộ miễn phí giữa điện thoại và máy tính, bảo toàn dữ liệu.',
        accentBg: 'rgba(13, 148, 136, 0.13)',
        accentFg: '#0D9488',
        Icon: CloudCheck,
        keywords: 'tai khoan google cloud firestore dang nhap dong bo phan cong giao ly vien co chu giao dien toi',
        steps: [
          {
            title: 'Đăng nhập Google Cloud miễn phí',
            desc: 'Vào tab Tài khoản → Đăng nhập Google để tự động sao lưu toàn bộ lớp, thiếu nhi, lịch học và điểm danh lên Firestore.',
          },
          {
            title: 'Tự gán lớp phụ trách đồng bộ 2 chiều',
            desc: 'Vào "Lớp đang phụ trách", chọn các lớp của bạn qua Dropdown và bấm "Lưu phân công" — tên bạn sẽ tự động xuất hiện trong mục Giáo lý viên phụ trách của từng lớp đó.',
          },
          {
            title: 'Tùy chỉnh cỡ chữ & Giao diện Sáng / Tối',
            desc: 'Vào Cài đặt (góc phải tab Tài khoản) để đổi cỡ chữ Nhỏ · Vừa · Lớn cho dễ đọc ngoài sân nhà thờ và bật/tắt chế độ Tối.',
          },
        ],
        actionLabel: 'Mở tab Tài khoản',
        onAction: onTryAccount,
      },
    ],
    [onTryQrScanner, onTryQrBatch, onTryImport, onTrySchedule, onTryAccount],
  );

  const visibleSections = useMemo(() => {
    const q = normalizeVi(search);
    return sections.filter((s) => {
      if (category !== 'ALL' && s.category !== category) return false;
      if (!q) return true;
      const hay = normalizeVi(
        [s.title, s.summary, s.keywords, ...s.steps.map((st) => `${st.title} ${st.desc}`)].join(' '),
      );
      return hay.includes(q);
    });
  }, [sections, category, search]);

  return (
    <div className="page-enter flex-1 flex flex-col pb-12">
      {/* Standardized Subpage Header */}
      <header
        className="sticky top-0 z-20 px-4 py-3 flex items-center justify-between gap-2 backdrop-blur-md"
        style={{
          background: 'var(--p-surface)',
          borderBottom: '1px solid var(--p-divider)',
        }}
      >
        <div className="flex items-center gap-1 min-w-0">
          <BackButton onBack={onBack} onLongPress={onLongPressBack} />
          <h1 className="text-lg font-bold tracking-tight clamp-1">Hướng dẫn sử dụng</h1>
        </div>
        <button
          type="button"
          onClick={onTryQrScanner}
          className="header-btn-primary w-9 h-9 flex items-center justify-center cursor-pointer shrink-0"
          title="Thử Quét QR ngay"
          aria-label="Mở Quét QR"
        >
          <QrCode size={19} weight="bold" />
        </button>
      </header>

      <div className="px-4 pt-4 space-y-4">
        {/* Search + Category Dropdown Filter */}
        <div className="space-y-2.5">
          <div className="relative">
            <MagnifyingGlass
              size={17}
              className="p-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm hướng dẫn: QR, vuốt, nhập file, ngày nghỉ..."
              className="p-input pl-10 pr-9 rounded-full p-surface p-shadow"
              style={{ borderColor: 'transparent' }}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="btn-ghost w-7 h-7 flex items-center justify-center p-muted absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                aria-label="Xóa tìm kiếm"
              >
                <X size={14} weight="bold" />
              </button>
            )}
          </div>

          <SearchableSelect
            mode="single"
            value={category}
            onChange={(val) => setCategory(val as GuideCategory)}
            prefixLabel="Chủ đề:"
            sheetTitle="Chọn chủ đề hướng dẫn"
            searchPlaceholder="Tìm chủ đề..."
            options={CATEGORY_OPTIONS}
          />
        </div>

        {/* Quick Shortcuts Banner */}
        {category === 'ALL' && !search && (
          <section className="p-surface rounded-[22px] p-4 p-shadow space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider p-muted">
              Lối tắt thực hành nhanh
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onTryHolidays}
                className="btn-secondary py-2.5 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CalendarSlash size={15} weight="bold" />
                <span>Cấu hình ngày nghỉ</span>
              </button>
              <button
                type="button"
                onClick={onTryYearEnd}
                className="btn-secondary py-2.5 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <GraduationCap size={15} weight="bold" />
                <span>Xét cuối năm</span>
              </button>
            </div>
          </section>
        )}

        {/* Guide Cards */}
        {visibleSections.length === 0 ? (
          <section className="p-surface rounded-[22px] p-8 p-shadow text-center space-y-2">
            <div className="text-sm font-bold">Không tìm thấy hướng dẫn phù hợp</div>
            <p className="text-xs p-muted">
              Thử tìm bằng từ khóa khác như &ldquo;QR&rdquo;, &ldquo;vuốt&rdquo;, &ldquo;Google&rdquo;, hoặc &ldquo;lên lớp&rdquo;.
            </p>
          </section>
        ) : (
          visibleSections.map((sec) => {
            const Icon = sec.Icon;
            return (
              <section
                key={sec.id}
                className="p-surface rounded-[22px] p-4 p-shadow space-y-3.5"
              >
                <div className="flex items-start gap-3">
                  <span
                    className="w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0 mt-0.5"
                    style={{ background: sec.accentBg, color: sec.accentFg }}
                  >
                    <Icon size={21} weight="fill" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-[15.5px] font-bold leading-snug">{sec.title}</h2>
                    <p className="text-xs p-muted mt-0.5 leading-relaxed">{sec.summary}</p>
                  </div>
                </div>

                {sec.visual && <div>{sec.visual}</div>}

                <div className="space-y-2.5">
                  {sec.steps.map((st, idx) => (
                    <div key={st.title} className="flex items-start gap-2.5 text-sm">
                      <span
                        className="w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 mt-0.5 tabular-nums"
                        style={{ background: 'var(--p-brand-soft)', color: 'var(--p-brand-text)' }}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-[14px] leading-snug">{st.title}</div>
                        <p className="text-xs p-muted leading-relaxed mt-0.5">{st.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {sec.actionLabel && sec.onAction && (
                  <button
                    type="button"
                    onClick={sec.onAction}
                    className="btn-secondary w-full py-2.5 px-4 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    style={{ color: 'var(--p-brand-text)' }}
                  >
                    <span>{sec.actionLabel}</span>
                    <ArrowRight size={14} weight="bold" />
                  </button>
                )}
              </section>
            );
          })
        )}
      </div>
    </div>
  );
};
