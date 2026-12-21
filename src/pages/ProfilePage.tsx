import React, { useState } from 'react';
import {
  CaretLeft,
  CaretRight,
  ChatCircle,
  Check,
  Eye,
  EyeSlash,
  GraduationCap,
  Info,
  PencilSimple,
  Phone,
  QrCode,
  Trash,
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

interface ProfilePageProps {
  person: Person;
  classes: ParishClass[];
  people: Person[];
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onOpenQr: () => void;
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
  onDelete,
  onOpenQr,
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
          className="font-mono text-[15px] font-semibold tabular-nums"
          style={{ color: ok ? 'var(--p-fg)' : 'var(--p-error)' }}
        >
          {shown ? formatFullPhone(rawPh) : formatMaskedPhone(rawPh)}
        </span>
        {!ok && <span className="st-pill st-error">{rawPh.replace(/\D/g, '').length} số</span>}
        <button
          type="button"
          onClick={() => setRevealed((prev) => ({ ...prev, [key]: !prev[key] }))}
          className="btn-ghost w-8 h-8 inline-flex items-center justify-center p-muted cursor-pointer"
          title={shown ? 'Ẩn số' : 'Hiện số đầy đủ'}
        >
          {shown ? <EyeSlash size={17} /> : <Eye size={17} />}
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
            className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
              ok ? 'st-success' : 'st-warning'
            }`}
          >
            {ok ? <Check size={14} weight="bold" /> : <WarningCircle size={15} weight="bold" />}
          </span>
          <div className="min-w-0">
            <div className="font-semibold text-[15px]">{label}</div>
            <div className="p-muted truncate">{parishTxt}</div>
          </div>
        </div>
        {ok ? (
          <span className="font-mono text-sm tabular-nums shrink-0">{rec?.date}</span>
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
      {/* Sticky Top Bar with 16px Top Padding */}
      <div
        className="sticky top-0 z-20 px-4 pt-4 pb-3 flex items-center justify-between gap-2 backdrop-blur-md"
        style={{ background: 'color-mix(in srgb, var(--p-canvas) 88%, transparent)' }}
      >
        <button
          type="button"
          onClick={onBack}
          className="btn-ghost px-2.5 py-1.5 text-sm font-semibold inline-flex items-center gap-1 cursor-pointer"
        >
          <CaretLeft size={18} weight="bold" />
          <span>Quay lại</span>
        </button>
        <button
          type="button"
          onClick={() => onCopy(p.userId, `Đã sao chép User ID ${p.userId}`)}
          className="btn-ghost px-2.5 py-1 text-sm font-mono p-muted cursor-pointer"
          title="Chạm để sao chép User ID"
        >
          ID: {p.userId}
        </button>
        <button
          type="button"
          onClick={onEdit}
          className="btn-ghost px-3 py-1.5 text-sm font-semibold inline-flex items-center gap-1 cursor-pointer"
        >
          <PencilSimple size={16} />
          <span>Sửa</span>
        </button>
      </div>

      <div className="px-4 pt-2 space-y-4">
        {/* Section 1: Hero Profile Card */}
        <section className="p-surface rounded-[22px] p-4 p-shadow space-y-4">
          <div className="flex items-center gap-3.5">
            <div
              className="rounded-full d-avatar flex items-center justify-center font-bold text-lg shrink-0"
              style={{ width: 62, height: 62 }}
            >
              {getInitials(p)}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-sm p-muted">{p.saintName || 'Chưa có Tên Thánh'}</div>
              <h1 className="text-xl font-bold tracking-tight leading-snug break-words">{getFullName(p)}</h1>
              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                <span className="d-pill px-3 py-0.5 rounded-full text-sm font-semibold">
                  {isStaff ? PERSON_TYPES[p.personType].label : `${div.shortName}${cls ? ` · ${cls.name}` : ''}`}
                </span>
                <span className="st-pill st-success">{p.status || 'Đang sinh hoạt'}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2.5" style={{ borderTop: '1px solid var(--p-divider)' }}>
            <button
              type="button"
              onClick={onOpenQr}
              className="btn-ghost py-2.5 text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <QrCode size={18} /> Thẻ QR
            </button>
            {primaryPhone ? (
              <>
                <a
                  href={`tel:${primaryPhone}`}
                  className="btn-ghost py-2.5 text-sm font-semibold flex items-center justify-center gap-1.5"
                  style={{ color: 'var(--p-success)' }}
                >
                  <Phone size={18} /> {isStaff ? 'Gọi điện' : 'Gọi PH'}
                </a>
                <button
                  type="button"
                  onClick={() => onCopy(primaryPhone, 'Đã sao chép SĐT để nhắn Zalo')}
                  className="btn-ghost py-2.5 text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ChatCircle size={18} /> Zalo
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onEdit}
                className="col-span-2 st-pill st-warning justify-center py-2.5 cursor-pointer"
              >
                + Bổ sung SĐT phụ huynh
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="p-muted inline-flex items-center gap-1">
                Độ hoàn thiện hồ sơ
                <button
                  type="button"
                  onClick={() => onOpenInfo('completeness')}
                  className="btn-ghost w-6 h-6 inline-flex items-center justify-center cursor-pointer"
                >
                  <Info size={16} />
                </button>
              </span>
              <span className={`st-pill ${pctBadgeClass}`}>{a.pct}%</span>
            </div>
            <div className="h-2 rounded-full p-subtle overflow-hidden">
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

        {/* Section 2: Personal Identity */}
        <section className="p-surface rounded-[22px] p-4 p-shadow space-y-3 text-sm">
          <h2 className="text-base font-bold">Thông tin cá nhân</h2>
          <div className="grid grid-cols-2 gap-y-3 gap-x-4">
            <div className="min-w-0">
              <div className="p-muted">Họ &amp; tên</div>
              <div className="font-semibold text-[15px] mt-0.5 break-words">{getFullName(p)}</div>
            </div>
            <div>
              <div className="p-muted">Giới tính</div>
              <div className="font-medium text-[15px] mt-0.5">{p.gender || '—'}</div>
            </div>
            <div>
              <div className="p-muted">Ngày sinh</div>
              <div className="font-medium text-[15px] mt-0.5">
                {p.dob ? `${p.dob}${age ? ` (${age}t)` : ''}` : <span className="st-pill st-warning">Chưa có</span>}
              </div>
            </div>
            <div className="min-w-0">
              <div className="p-muted">Nơi sinh</div>
              <div className="font-medium text-[15px] mt-0.5 break-words">{p.birthPlace || '—'}</div>
            </div>
            <div className="col-span-2 min-w-0">
              <div className="p-muted">Địa chỉ</div>
              <div className="font-medium text-[15px] mt-0.5 break-words">
                {p.address || <span className="st-pill st-warning">Chưa cập nhật</span>}
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Staff Tenure OR Student Family */}
        {isStaff ? (
          <section className="p-surface rounded-[22px] p-4 p-shadow space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Phục vụ &amp; Thời gian hoạt động</h2>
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
                <span className="p-muted shrink-0">Thời gian hoạt động</span>
                <span className="font-semibold text-[15px] tabular-nums">{formatActivePeriod(p)}</span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="p-muted shrink-0">Nhiệm vụ</span>
                <span className="font-medium text-[15px] text-right break-words">{p.roleTitle || '—'}</span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="p-muted inline-flex items-center gap-1 shrink-0">
                  Điện thoại
                  <button
                    type="button"
                    onClick={() => onOpenInfo('privacyPhone')}
                    className="btn-ghost w-6 h-6 inline-flex items-center justify-center cursor-pointer"
                  >
                    <Info size={15} />
                  </button>
                </span>
                <div>{p.phone ? renderPhoneChip(p.phone, 0) : '—'}</div>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="p-muted shrink-0">Email</span>
                <span className="font-medium text-[15px] truncate">{p.email || '—'}</span>
              </div>
            </div>
          </section>
        ) : (
          <section className="p-surface rounded-[22px] p-4 p-shadow space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Gia đình &amp; Phụ huynh</h2>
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
                  <span className="p-muted shrink-0">Cha</span>
                  <span className="font-semibold text-[15px] text-right break-words">{p.guardians?.father || '—'}</span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <span className="p-muted shrink-0">Mẹ</span>
                  <span className="font-semibold text-[15px] text-right break-words">{p.guardians?.mother || '—'}</span>
                </div>
                <div className="py-2.5 flex items-start justify-between gap-3">
                  <span className="p-muted shrink-0 pt-1">Điện thoại</span>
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
                <div className="p-muted">Anh / Chị / Em cùng sinh hoạt</div>
                <div className="flex flex-wrap gap-1.5">
                  {siblings.map((sb) => (
                    <button
                      key={sb.id}
                      type="button"
                      onClick={() => onOpenProfile(sb.id)}
                      className="btn-ghost px-3 py-1.5 text-sm font-semibold cursor-pointer"
                      style={{ border: '1px solid var(--p-border)' }}
                    >
                      {getDisplayWithSaint(sb)} · {classes.find((c) => c.id === sb.classId)?.name || ''}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Section 4: Sacraments */}
        <section className="p-surface rounded-[22px] p-4 p-shadow">
          <h2 className="text-base font-bold mb-1">Hành trình Bí tích</h2>
          <div className="p-divider">
            {renderSacrament('Bí tích Rửa Tội', p.sacraments?.baptism)}
            {renderSacrament('Rước Lễ Lần Đầu', p.sacraments?.firstCommunion)}
            {renderSacrament('Bí tích Thêm Sức', p.sacraments?.confirmation)}
          </div>
        </section>

        {/* Section 5: Class History & Year-End Promotion / Assigned Classes */}
        <section className="p-surface rounded-[22px] p-4 p-shadow space-y-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold">{isStaff ? 'Lớp đang phụ trách' : 'Lịch sử lớp học'}</h2>
            {!isStaff && (
              <button
                type="button"
                onClick={onOpenYearEnd}
                className="btn-ghost px-2.5 py-1 text-sm font-semibold inline-flex items-center gap-1 cursor-pointer"
                style={{ color: 'var(--p-brand-text)' }}
              >
                <GraduationCap size={17} />
                <span>{p.yearEndDecision ? 'Sửa xét lớp' : 'Xét cuối năm'}</span>
              </button>
            )}
          </div>

          {isStaff ? (
            <div className="flex flex-wrap gap-2 pt-1">
              {(p.assignedClasses || []).includes('ALL') ? (
                <span className="text-[15px] font-medium">Toàn bộ các lớp trong Xứ Đoàn</span>
              ) : (p.assignedClasses || []).length > 0 ? (
                (p.assignedClasses || []).map((cid) => {
                  const c = classes.find((x) => x.id === cid);
                  return c ? (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => onOpenClassDetail(cid)}
                      className={`div-${c.division} d-pill px-3.5 py-1.5 rounded-full text-sm font-semibold cursor-pointer`}
                    >
                      {c.name} →
                    </button>
                  ) : null;
                })
              ) : (
                <span className="p-muted">Chưa phân công lớp cụ thể.</span>
              )}
            </div>
          ) : (
            <>
              {p.yearEndDecision && (
                <div className="rounded-2xl p-3.5 space-y-1.5" style={{ background: 'var(--p-subtle)' }}>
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
                  <div className="text-[15px] font-semibold">Lớp năm mới: {p.yearEndDecision.nextClassName}</div>
                  {p.yearEndDecision.reason && (
                    <div className="p-muted leading-relaxed">Lý do: {p.yearEndDecision.reason}</div>
                  )}
                </div>
              )}

              <div className="p-divider">
                <div
                  onClick={() => cls && onOpenClassDetail(cls.id)}
                  className={`py-2.5 flex items-center justify-between gap-2 ${cls ? 'cursor-pointer' : ''}`}
                >
                  <span className="font-semibold text-[15px] break-words">
                    2026–2027 · {cls?.name || 'Chưa xếp lớp'}
                  </span>
                  <span className="st-pill st-success shrink-0">Hiện tại</span>
                </div>

                {(p.classHistory || []).map((h, i) => (
                  <div key={`${h.year}-${i}`} className="py-2.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[15px]">
                        {h.year} · {h.className}
                      </span>
                      <span
                        className={`st-pill ${h.outcome === 'PROMOTED' ? 'st-success' : 'st-warning'} shrink-0`}
                      >
                        {h.outcome === 'PROMOTED' ? 'Lên lớp' : 'Ở lại'}
                      </span>
                    </div>
                    {h.reason && <div className="text-sm p-muted">Lý do: {h.reason}</div>}
                  </div>
                ))}

                {p.previousClass && (
                  <div className="py-2.5 flex items-center justify-between p-muted">
                    <span>2025–2026 · {p.previousClass}</span>
                    <span>Lớp cũ</span>
                  </div>
                )}
              </div>

              {classStaff.length > 0 && (
                <div className="pt-2.5 space-y-1.5" style={{ borderTop: '1px solid var(--p-divider)' }}>
                  <div className="p-muted font-medium">Giáo lý viên phụ trách</div>
                  <div className="flex flex-col gap-1">
                    {classStaff.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => onOpenProfile(st.id)}
                        className="btn-ghost w-full px-2.5 py-2 text-left text-[15px] font-semibold flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <span className="break-words">{getDisplayWithSaint(st)}</span>
                        <CaretRight size={16} className="p-muted shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {/* Section 6: Notes & Destructive Ghost Delete */}
        <section className="p-surface rounded-[22px] p-4 p-shadow space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">Ghi chú mục vụ</h2>
            {!isStaff && (
              <span className="inline-flex items-center gap-1 p-muted">
                Chuyên cần
                <button
                  type="button"
                  onClick={() => onOpenInfo('attendancePreview')}
                  className="btn-ghost w-6 h-6 inline-flex items-center justify-center cursor-pointer"
                >
                  <Info size={16} />
                </button>
              </span>
            )}
          </div>
          <p className="text-[15px] p-muted leading-relaxed">{p.notes || 'Chưa có ghi chú.'}</p>
        </section>

        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={onDelete}
            className="btn-destructive-ghost px-4 py-2.5 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Trash size={16} /> Xóa hồ sơ này
          </button>
        </div>
      </div>
    </div>
  );
};
