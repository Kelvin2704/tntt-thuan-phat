import React, { useState } from 'react';
import {
  CaretLeft,
  CaretRight,
  ChatCircle,
  Check,
  Copy,
  DotsThree,
  Eye,
  EyeSlash,
  GraduationCap,
  Info,
  PencilSimple,
  Phone,
  QrCode,
  WarningCircle,
} from '@phosphor-icons/react';
import { DIVISIONS, PERSON_TYPES } from '../data/constants';
import type { InfoKey, ParishClass, Person, SacramentRecord } from '../types/parish';
import {
  analyzeProfile,
  calcAge,
  formatActivePeriod,
  formatFullPhone,
  formatMaskedPhone,
  getDisplayWithSaint,
  getFullName,
  getInitials,
  isValidPhone,
} from '../utils/formatters';

function getTextInitials(name?: string): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PH';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase();
}

interface ProfilePageProps {
  person: Person;
  classes: ParishClass[];
  people: Person[];
  onBack: () => void;
  onEdit: () => void;
  onOpenQr: () => void;
  onOpenMoreMenu: () => void;
  onOpenYearEnd: () => void;
  onOpenClassDetail: (classId: string) => void;
  onOpenProfile: (personId: string) => void;
  onOpenInfo: (key: InfoKey) => void;
  onCopy: (text: string, msg: string) => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  person: p,
  classes,
  people,
  onBack,
  onEdit,
  onOpenQr,
  onOpenMoreMenu,
  onOpenYearEnd,
  onOpenClassDetail,
  onOpenProfile,
  onOpenInfo,
  onCopy,
}) => {
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const div = DIVISIONS[p.division];
  const isStaff = PERSON_TYPES[p.personType].isStaff;
  const cls = classes.find((c) => c.id === p.classId);
  const a = analyzeProfile(p);
  const age = calcAge(p.dob);

  const siblings = isStaff
    ? []
    : people.filter((o) => {
        if (o.id === p.id || PERSON_TYPES[o.personType].isStaff) return false;
        const phones = (p.guardians?.phones || []).filter(Boolean);
        return phones.length > 0 && (o.guardians?.phones || []).some((ph) => phones.includes(ph));
      });

  const classStaff =
    !isStaff && p.classId
      ? people.filter((st) => PERSON_TYPES[st.personType].isStaff && (st.assignedClasses || []).includes(p.classId!))
      : [];

  const primaryPhone = isStaff ? p.phone || '' : p.guardians?.phones?.[0] || '';
  const pctBadgeClass = a.pct === 100 ? 'st-success' : a.hasMissingPhone || a.invalidPhone ? 'st-warning' : 'st-info';

  const renderPhoneChip = (rawPh: string, idx: number) => {
    const key = `${p.id}-${idx}`;
    const shown = Boolean(revealed[key]);
    const ok = isValidPhone(rawPh);
    return (
      <div key={key} className="inline-flex items-center gap-1.5">
        <span
          className="font-mono text-sm font-semibold tabular-nums"
          style={{ color: ok ? 'var(--p-fg)' : 'var(--p-error)' }}
        >
          {shown ? formatFullPhone(rawPh) : formatMaskedPhone(rawPh)}
        </span>
        {!ok && <span className="st-pill st-error">{rawPh.replace(/\D/g, '').length} số</span>}
        <button
          type="button"
          onClick={() => setRevealed((prev) => ({ ...prev, [key]: !prev[key] }))}
          className="btn-ghost w-7 h-7 inline-flex items-center justify-center p-muted cursor-pointer"
          title={shown ? 'Ẩn số' : 'Hiện số đầy đủ'}
        >
          {shown ? <EyeSlash size={16} /> : <Eye size={16} />}
        </button>
      </div>
    );
  };

  const renderSacrament = (label: string, rec?: SacramentRecord) => {
    const ok = Boolean(rec?.date);
    const parishTxt = ok ? rec?.parish || 'Chưa ghi nơi lãnh nhận' : 'Chưa cập nhật';
    return (
      <div className="py-3 flex items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
              ok ? 'st-success' : 'st-warning'
            }`}
          >
            {ok ? <Check size={13} weight="bold" /> : <WarningCircle size={14} weight="bold" />}
          </span>
          <div className="min-w-0">
            <div className="font-semibold text-[14.5px] clamp-1">{label}</div>
            <div className="text-xs p-muted clamp-1">{parishTxt}</div>
          </div>
        </div>
        {ok ? (
          <span className="font-mono text-xs tabular-nums shrink-0">{rec?.date}</span>
        ) : (
          <button type="button" onClick={onEdit} className="st-pill st-warning shrink-0 cursor-pointer">
            + Bổ sung
          </button>
        )}
      </div>
    );
  };

  return (
    <div className={`div-${p.division} page-enter flex-1 flex flex-col pb-12`}>
      {/* Standardized User Page Header: Icon Back + User Avatar + Saint Name & Full Name | Primary · Secondary · More */}
      <header
        className="sticky top-0 z-20 px-4 py-2.5 flex items-center justify-between gap-2 backdrop-blur-md"
        style={{
          background: 'color-mix(in srgb, var(--p-canvas) 90%, transparent)',
          borderBottom: '1px solid var(--p-divider)',
        }}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={onBack}
            className="btn-ghost w-9 h-9 -ml-1.5 flex items-center justify-center cursor-pointer shrink-0"
            title="Quay lại"
            aria-label="Quay lại"
          >
            <CaretLeft size={21} weight="bold" />
          </button>
          <div className="w-9 h-9 rounded-full d-avatar flex items-center justify-center font-bold text-xs shrink-0">
            {getInitials(p)}
          </div>
          <div className="min-w-0 flex-1">
            {p.saintName && (
              <div className="text-[11px] p-muted leading-tight clamp-1">{p.saintName}</div>
            )}
            <h1 className="text-[15px] font-bold tracking-tight leading-tight clamp-1">
              {getFullName(p)}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onEdit}
            className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
            style={{ color: 'var(--p-brand-text)' }}
            title="Chỉnh sửa hồ sơ"
            aria-label="Chỉnh sửa hồ sơ"
          >
            <PencilSimple size={20} weight="bold" />
          </button>
          <button
            type="button"
            onClick={onOpenQr}
            className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
            title="Xem & Tải thẻ QR"
            aria-label="Xem thẻ QR"
          >
            <QrCode size={20} />
          </button>
          <button
            type="button"
            onClick={onOpenMoreMenu}
            className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
            title="Thêm tùy chọn"
            aria-label="Thêm tùy chọn"
          >
            <DotsThree size={22} weight="bold" />
          </button>
        </div>
      </header>

      <div className="px-4 pt-4 space-y-4">
        {/* Section 1: Hero Profile Card */}
        <section className="p-surface rounded-[22px] p-4 p-shadow space-y-3.5">
          <div className="flex items-center gap-3.5">
            <div
              className="rounded-full d-avatar flex items-center justify-center font-bold text-lg shrink-0"
              style={{ width: 58, height: 58 }}
            >
              {getInitials(p)}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-xs p-muted clamp-1">{p.saintName || 'Chưa có Tên Thánh'}</div>
              <div className="text-lg font-bold tracking-tight leading-snug clamp-2">{getFullName(p)}</div>
              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                <span className="d-pill px-2.5 py-0.5 rounded-full text-xs font-semibold clamp-1">
                  {isStaff ? PERSON_TYPES[p.personType].label : `${div.shortName}${cls ? ` · ${cls.name}` : ''}`}
                </span>
                <span className="st-pill st-success">{p.status || 'Đang sinh hoạt'}</span>
              </div>
            </div>
          </div>

          {primaryPhone ? (
            <div className="grid grid-cols-2 gap-2 pt-2.5" style={{ borderTop: '1px solid var(--p-divider)' }}>
              <a
                href={`tel:${primaryPhone}`}
                className="btn-ghost py-2 text-sm font-semibold flex items-center justify-center gap-1.5"
                style={{ color: 'var(--p-success)' }}
              >
                <Phone size={17} /> {isStaff ? 'Gọi điện' : 'Gọi phụ huynh'}
              </a>
              <button
                type="button"
                onClick={() => onCopy(primaryPhone, 'Đã sao chép SĐT để nhắn Zalo')}
                className="btn-ghost py-2 text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ChatCircle size={17} /> Nhắn Zalo
              </button>
            </div>
          ) : (
            <div className="pt-2.5" style={{ borderTop: '1px solid var(--p-divider)' }}>
              <button
                type="button"
                onClick={onEdit}
                className="w-full st-pill st-warning justify-center py-2 cursor-pointer"
              >
                + Bổ sung SĐT phụ huynh
              </button>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="p-muted inline-flex items-center gap-1">
                Độ hoàn thiện hồ sơ
                <button
                  type="button"
                  onClick={() => onOpenInfo('completeness')}
                  className="btn-ghost w-5 h-5 inline-flex items-center justify-center cursor-pointer"
                >
                  <Info size={15} />
                </button>
              </span>
              <span className={`st-pill ${pctBadgeClass}`}>{a.pct}%</span>
            </div>
            <div className="h-1.5 rounded-full p-subtle overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${a.pct}%`,
                  background: a.pct === 100 ? '#16A34A' : a.hasMissingPhone || a.invalidPhone ? '#EA580C' : '#2563EB',
                }}
              />
            </div>
          </div>
        </section>

        {/* Section 2: Personal Identity (User ID placed neatly here as secondary user info!) */}
        <section className="p-surface rounded-[22px] p-4 p-shadow space-y-3 text-sm">
          <h2 className="text-[15px] font-bold">Thông tin cá nhân</h2>
          <div className="grid grid-cols-2 gap-y-3 gap-x-4">
            <div className="min-w-0">
              <div className="text-xs p-muted">Họ &amp; tên</div>
              <div className="font-semibold mt-0.5 clamp-2">{getFullName(p)}</div>
            </div>
            <div className="min-w-0">
              <div className="text-xs p-muted">Mã định danh (User ID)</div>
              <button
                type="button"
                onClick={() => onCopy(p.userId, `Đã sao chép ${p.userId}`)}
                className="mt-0.5 inline-flex items-center gap-1 font-mono text-xs font-semibold p-muted hover:underline cursor-pointer"
              >
                <span className="clamp-1">{p.userId}</span>
                <Copy size={13} className="shrink-0" />
              </button>
            </div>
            <div>
              <div className="text-xs p-muted">Giới tính</div>
              <div className="font-medium mt-0.5">{p.gender || '—'}</div>
            </div>
            <div>
              <div className="text-xs p-muted">Ngày sinh</div>
              <div className="font-medium mt-0.5">
                {p.dob ? `${p.dob}${age ? ` (${age}t)` : ''}` : <span className="st-pill st-warning">Chưa có</span>}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-xs p-muted">Nơi sinh</div>
              <div className="font-medium mt-0.5 clamp-1">{p.birthPlace || '—'}</div>
            </div>
            <div className="col-span-2 min-w-0">
              <div className="text-xs p-muted">Địa chỉ</div>
              <div className="font-medium mt-0.5 clamp-2">
                {p.address || <span className="st-pill st-warning">Chưa cập nhật</span>}
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Staff Tenure OR Student Family */}
        {isStaff ? (
          <section className="p-surface rounded-[22px] p-4 p-shadow space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-bold">Phục vụ &amp; Thời gian hoạt động</h2>
              <button
                type="button"
                onClick={() => onOpenInfo('tenure')}
                className="btn-ghost w-7 h-7 inline-flex items-center justify-center p-muted cursor-pointer"
              >
                <Info size={16} />
              </button>
            </div>
            <div className="p-divider">
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-xs p-muted shrink-0">Thời gian hoạt động</span>
                <span className="font-semibold tabular-nums clamp-1">{formatActivePeriod(p)}</span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-xs p-muted shrink-0">Nhiệm vụ</span>
                <span className="font-medium text-right clamp-2">{p.roleTitle || '—'}</span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-xs p-muted inline-flex items-center gap-1 shrink-0">
                  Điện thoại
                  <button
                    type="button"
                    onClick={() => onOpenInfo('privacyPhone')}
                    className="btn-ghost w-5 h-5 inline-flex items-center justify-center cursor-pointer"
                  >
                    <Info size={14} />
                  </button>
                </span>
                <div>{p.phone ? renderPhoneChip(p.phone, 0) : '—'}</div>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-xs p-muted shrink-0">Email</span>
                <span className="font-medium clamp-1">{p.email || '—'}</span>
              </div>
            </div>
          </section>
        ) : (
          <section className="p-surface rounded-[22px] p-4 p-shadow space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-bold">Gia đình &amp; Phụ huynh</h2>
              <button
                type="button"
                onClick={() => onOpenInfo('privacyPhone')}
                className="btn-ghost w-7 h-7 inline-flex items-center justify-center p-muted cursor-pointer"
              >
                <Info size={16} />
              </button>
            </div>
            {p.guardians?.father || p.guardians?.mother || p.guardians?.phones?.length ? (
              <div className="p-divider">
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-xs p-muted shrink-0">Cha</span>
                  {p.guardians?.father ? (
                    <div className="flex items-center gap-2 min-w-0 justify-end">
                      <span
                        className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
                        style={{ background: 'var(--p-subtle)', color: 'var(--p-fg)' }}
                      >
                        {getTextInitials(p.guardians.father)}
                      </span>
                      <span className="font-semibold text-right clamp-1">{p.guardians.father}</span>
                    </div>
                  ) : (
                    <span className="font-semibold">—</span>
                  )}
                </div>
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-xs p-muted shrink-0">Mẹ</span>
                  {p.guardians?.mother ? (
                    <div className="flex items-center gap-2 min-w-0 justify-end">
                      <span
                        className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
                        style={{ background: 'var(--p-subtle)', color: 'var(--p-fg)' }}
                      >
                        {getTextInitials(p.guardians.mother)}
                      </span>
                      <span className="font-semibold text-right clamp-1">{p.guardians.mother}</span>
                    </div>
                  ) : (
                    <span className="font-semibold">—</span>
                  )}
                </div>
                <div className="py-2.5 flex items-start justify-between gap-3">
                  <span className="text-xs p-muted shrink-0 pt-1">Điện thoại</span>
                  <div className="flex flex-col items-end gap-1">
                    {(p.guardians?.phones || []).map((phStr, i) => renderPhoneChip(phStr, i))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-2">
                <span className="st-pill st-warning">Chưa có thông tin phụ huynh</span>
              </div>
            )}

            {siblings.length > 0 && (
              <div className="pt-3 space-y-2" style={{ borderTop: '1px solid var(--p-divider)' }}>
                <div className="text-xs p-muted">Anh / Chị / Em cùng sinh hoạt</div>
                <div className="flex flex-wrap gap-2">
                  {siblings.map((sb) => (
                    <button
                      key={sb.id}
                      type="button"
                      onClick={() => onOpenProfile(sb.id)}
                      className={`div-${sb.division} btn-ghost pl-1.5 pr-3 py-1 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer max-w-full`}
                      style={{ border: '1px solid var(--p-border)' }}
                    >
                      <span className="w-6 h-6 rounded-full d-avatar flex items-center justify-center font-bold text-[10px] shrink-0">
                        {getInitials(sb)}
                      </span>
                      <span className="clamp-1">
                        {getDisplayWithSaint(sb)} · {classes.find((c) => c.id === sb.classId)?.name || ''}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Section 4: Sacraments */}
        <section className="p-surface rounded-[22px] p-4 p-shadow">
          <h2 className="text-[15px] font-bold mb-1">Hành trình Bí tích</h2>
          <div className="p-divider">
            {renderSacrament('Bí tích Rửa Tội', p.sacraments?.baptism)}
            {renderSacrament('Rước Lễ Lần Đầu', p.sacraments?.firstCommunion)}
            {renderSacrament('Bí tích Thêm Sức', p.sacraments?.confirmation)}
          </div>
        </section>

        {/* Section 5: Class History & Year-End Promotion / Assigned Classes */}
        <section className="p-surface rounded-[22px] p-4 p-shadow space-y-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-bold clamp-1">{isStaff ? 'Lớp đang phụ trách' : 'Lịch sử lớp học'}</h2>
            {!isStaff && (
              <button
                type="button"
                onClick={onOpenYearEnd}
                className="btn-ghost px-2.5 py-1 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                style={{ color: 'var(--p-brand-text)' }}
              >
                <GraduationCap size={16} />
                <span>{p.yearEndDecision ? 'Sửa xét lớp' : 'Xét cuối năm'}</span>
              </button>
            )}
          </div>

          {isStaff ? (
            <div className="flex flex-wrap gap-2 pt-1">
              {(p.assignedClasses || []).includes('ALL') ? (
                <span className="text-sm font-medium">Toàn bộ các lớp trong Xứ Đoàn</span>
              ) : (p.assignedClasses || []).length > 0 ? (
                (p.assignedClasses || []).map((cid) => {
                  const c = classes.find((x) => x.id === cid);
                  return c ? (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => onOpenClassDetail(cid)}
                      className={`div-${c.division} d-pill px-3 py-1 rounded-full text-xs font-semibold cursor-pointer`}
                    >
                      {c.name} →
                    </button>
                  ) : null;
                })
              ) : (
                <span className="text-xs p-muted">Chưa phân công lớp cụ thể.</span>
              )}
            </div>
          ) : (
            <>
              {p.yearEndDecision && (
                <div className="rounded-2xl p-3 space-y-1" style={{ background: 'var(--p-subtle)' }}>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`st-pill ${
                        p.yearEndDecision.outcome === 'PROMOTED' ? 'st-success' : 'st-warning'
                      }`}
                    >
                      {p.yearEndDecision.outcome === 'PROMOTED' ? 'Lên lớp' : 'Ở lại'} · 2027–2028
                    </span>
                    <span className="text-xs p-muted">{p.yearEndDecision.decidedAt}</span>
                  </div>
                  <div className="text-sm font-semibold clamp-1">Lớp năm mới: {p.yearEndDecision.nextClassName}</div>
                  {p.yearEndDecision.reason && (
                    <div className="text-xs p-muted leading-relaxed clamp-2">Lý do: {p.yearEndDecision.reason}</div>
                  )}
                </div>
              )}

              <div className="p-divider">
                <div
                  onClick={() => cls && onOpenClassDetail(cls.id)}
                  className={`py-2.5 flex items-center justify-between gap-2 ${cls ? 'cursor-pointer' : ''}`}
                >
                  <span className="font-semibold clamp-1">
                    2026–2027 · {cls?.name || 'Chưa xếp lớp'}
                  </span>
                  <span className="st-pill st-success shrink-0">Hiện tại</span>
                </div>

                {(p.classHistory || []).map((h, i) => (
                  <div key={`${h.year}-${i}`} className="py-2.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium clamp-1">
                        {h.year} · {h.className}
                      </span>
                      <span
                        className={`st-pill ${h.outcome === 'PROMOTED' ? 'st-success' : 'st-warning'} shrink-0`}
                      >
                        {h.outcome === 'PROMOTED' ? 'Lên lớp' : 'Ở lại'}
                      </span>
                    </div>
                    {h.reason && <div className="text-xs p-muted clamp-2">Lý do: {h.reason}</div>}
                  </div>
                ))}

                {p.previousClass && (
                  <div className="py-2.5 flex items-center justify-between text-xs p-muted">
                    <span className="clamp-1">2025–2026 · {p.previousClass}</span>
                    <span className="shrink-0">Lớp cũ</span>
                  </div>
                )}
              </div>

              {classStaff.length > 0 && (
                <div className="pt-2.5 space-y-1.5" style={{ borderTop: '1px solid var(--p-divider)' }}>
                  <div className="text-xs p-muted font-medium">Giáo lý viên phụ trách</div>
                  <div className="flex flex-col gap-1">
                    {classStaff.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => onOpenProfile(st.id)}
                        className={`div-${st.division} btn-ghost w-full px-2 py-2 text-left text-sm font-semibold flex items-center justify-between gap-2.5 cursor-pointer`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <span className="w-8 h-8 rounded-full d-avatar flex items-center justify-center font-bold text-xs shrink-0">
                            {getInitials(st)}
                          </span>
                          <div className="min-w-0 flex-1">
                            {st.saintName && (
                              <div className="text-[11px] p-muted leading-tight clamp-1">{st.saintName}</div>
                            )}
                            <div className="text-sm font-semibold leading-snug clamp-1">{getFullName(st)}</div>
                          </div>
                        </div>
                        <CaretRight size={15} className="p-muted shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {/* Section 6: Notes */}
        <section className="p-surface rounded-[22px] p-4 p-shadow space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-bold">Ghi chú mục vụ</h2>
            {!isStaff && (
              <span className="inline-flex items-center gap-1 text-xs p-muted">
                Chuyên cần
                <button
                  type="button"
                  onClick={() => onOpenInfo('attendancePreview')}
                  className="btn-ghost w-5 h-5 inline-flex items-center justify-center cursor-pointer"
                >
                  <Info size={14} />
                </button>
              </span>
            )}
          </div>
          <p className="text-sm p-muted leading-relaxed clamp-2">{p.notes || 'Chưa có ghi chú.'}</p>
        </section>
      </div>
    </div>
  );
};
