import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowCounterClockwise,
  ArrowLeft,
  CalendarHeart,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  Trash,
  X,
} from '@phosphor-icons/react';
import { BackButton } from '../components/BackButton';
import { BottomSheet } from '../components/BottomSheet';
import { ConfirmSheet } from '../components/ConfirmSheet';
import { DEFAULT_SAINT_FEASTS } from '../data/saintDefaults';
import type { SaintFeastConfig } from '../types/parish';
import { normalizeVi } from '../utils/formatters';

interface SaintsConfigPageProps {
  saintFeasts: SaintFeastConfig[];
  canManage: boolean;
  onBack: () => void;
  onLongPressBack?: () => void;
  onSaveSaintFeasts: (next: SaintFeastConfig[]) => void;
  onToast: (msg: string) => void;
}

export const SaintsConfigPage: React.FC<SaintsConfigPageProps> = ({
  saintFeasts,
  canManage,
  onBack,
  onLongPressBack,
  onSaveSaintFeasts,
  onToast,
}) => {
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SaintFeastConfig | null>(null);
  const [saintName, setSaintName] = useState('');
  const [feastDay, setFeastDay] = useState('');
  const [feastTitle, setFeastTitle] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<SaintFeastConfig | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const q = normalizeVi(search);
  const filtered = useMemo(() => {
    const list = [...saintFeasts].sort((a, b) => a.saintName.localeCompare(b.saintName, 'vi'));
    if (!q) return list;
    return list.filter((s) =>
      normalizeVi([s.saintName, s.feastDay, s.feastTitle || ''].join(' ')).includes(q),
    );
  }, [saintFeasts, q]);

  const openCreate = () => {
    setEditing(null);
    setSaintName('');
    setFeastDay('');
    setFeastTitle('');
    setFormOpen(true);
  };

  const openEdit = (item: SaintFeastConfig) => {
    setEditing(item);
    setSaintName(item.saintName);
    setFeastDay(item.feastDay);
    setFeastTitle(item.feastTitle || '');
    setFormOpen(true);
  };

  const normalizeFeastDay = (raw: string): string | null => {
    const m = raw.trim().match(/^(\d{1,2})[/.-](\d{1,2})$/);
    if (!m) return null;
    const d = Number(m[1]);
    const mo = Number(m[2]);
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    return `${String(d).padStart(2, '0')}/${String(mo).padStart(2, '0')}`;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = saintName.trim();
    const cleanDay = normalizeFeastDay(feastDay);
    if (!cleanName) {
      onToast('Vui lòng nhập Tên Thánh.');
      return;
    }
    if (!cleanDay) {
      onToast('Ngày bổn mạng cần đúng định dạng DD/MM (ví dụ: 19/03).');
      return;
    }

    if (editing) {
      const next = saintFeasts.map((s) =>
        s.id === editing.id
          ? { ...s, saintName: cleanName, feastDay: cleanDay, feastTitle: feastTitle.trim() }
          : s,
      );
      onSaveSaintFeasts(next);
      onToast(`Đã cập nhật Tên Thánh ${cleanName} (${cleanDay}).`);
    } else {
      const newItem: SaintFeastConfig = {
        id: `st-${Date.now().toString(36)}`,
        saintName: cleanName,
        feastDay: cleanDay,
        feastTitle: feastTitle.trim(),
      };
      onSaveSaintFeasts([...saintFeasts, newItem]);
      onToast(`Đã thêm Tên Thánh ${cleanName} (${cleanDay}).`);
    }
    setFormOpen(false);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    onSaveSaintFeasts(saintFeasts.filter((s) => s.id !== deleteTarget.id));
    onToast(`Đã xóa Tên Thánh ${deleteTarget.saintName}.`);
    setDeleteTarget(null);
  };

  const handleRestoreDefaults = () => {
    onSaveSaintFeasts(DEFAULT_SAINT_FEASTS.map((s) => ({ ...s })));
    setResetConfirmOpen(false);
    onToast('Đã khôi phục danh mục Tên Thánh mặc định.');
  };

  return (
    <div className="page-enter flex-1 flex flex-col pb-12">
      <header
        className="sticky top-0 z-20 px-4 py-2.5 flex items-center justify-between gap-2 backdrop-blur-md"
        style={{
          background: 'var(--p-surface)',
          borderBottom: '1px solid var(--p-divider)',
        }}
      >
        {searchOpen ? (
          <div className="flex items-center gap-2 w-full h-9">
            <button
              type="button"
              onClick={() => {
                setSearchOpen(false);
                setSearch('');
              }}
              className="btn-ghost w-9 h-9 flex items-center justify-center shrink-0 cursor-pointer"
              title="Đóng tìm kiếm"
              aria-label="Đóng tìm kiếm"
            >
              <ArrowLeft size={20} weight="bold" />
            </button>
            <div className="relative flex-1 min-w-0">
              <MagnifyingGlass
                size={16}
                className="p-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Tìm trong ${saintFeasts.length} Tên Thánh...`}
                className="w-full h-9 pl-9 pr-8 rounded-full p-subtle text-sm outline-none"
                style={{ color: 'var(--p-fg)' }}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    searchInputRef.current?.focus();
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center p-muted cursor-pointer"
                  aria-label="Xóa từ khóa"
                >
                  <X size={14} weight="bold" />
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-1 min-w-0 flex-1">
              <BackButton onBack={onBack} onLongPress={onLongPressBack} />
              <h1 className="text-lg font-bold tracking-tight clamp-1">Tên Thánh &amp; Bổn Mạng</h1>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(true);
                  window.setTimeout(() => searchInputRef.current?.focus(), 40);
                }}
                className="btn-ghost w-9 h-9 relative flex items-center justify-center cursor-pointer"
                title="Tìm Tên Thánh"
                aria-label="Tìm Tên Thánh"
              >
                <MagnifyingGlass size={20} weight={search ? 'bold' : 'regular'} />
                {search.trim() && (
                  <span
                    className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
                    style={{ background: 'var(--p-brand)' }}
                  />
                )}
              </button>
              {canManage && (
                <>
                  <button
                    type="button"
                    onClick={() => setResetConfirmOpen(true)}
                    className="btn-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
                    title="Khôi phục danh mục mặc định"
                    aria-label="Khôi phục danh mục mặc định"
                  >
                    <ArrowCounterClockwise size={18} weight="bold" />
                  </button>
                  <button
                    type="button"
                    onClick={openCreate}
                    className="header-btn-primary w-9 h-9 flex items-center justify-center cursor-pointer"
                    title="Thêm Tên Thánh"
                    aria-label="Thêm Tên Thánh"
                  >
                    <Plus size={19} weight="bold" />
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </header>

      <div className="px-4 pt-3.5 pb-3">
        <div className="rounded-[18px] p-3.5 p-subtle flex items-start gap-2.5 text-xs">
          <CalendarHeart size={18} style={{ color: 'var(--p-brand-text)' }} className="shrink-0 mt-0.5" />
          <p className="p-muted leading-relaxed">
            Khi chọn Tên Thánh cho thiếu nhi hoặc Giáo lý viên, hệ thống tự động điền{' '}
            <strong style={{ color: 'var(--p-fg)' }}>Ngày bổn mạng</strong> tương ứng và nhắc trước trên Trang chủ.
          </p>
        </div>
      </div>

      <div className="flex-1 p-surface" style={{ borderTop: '1px solid var(--p-divider)' }}>
        <div className="class-hdr px-4 py-2 flex items-center justify-between text-xs font-bold">
          <span>Danh mục Tên Thánh</span>
          <span className="tabular-nums">{filtered.length} mục</span>
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 px-4 text-center text-sm p-muted">
            Không tìm thấy Tên Thánh phù hợp.
          </div>
        ) : (
          <div className="p-divider">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="list-row px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[15px] font-semibold clamp-1">{item.saintName}</span>
                    <span className="st-pill st-info tabular-nums shrink-0">{item.feastDay}</span>
                  </div>
                  {item.feastTitle && (
                    <div className="text-xs p-muted clamp-1">{item.feastTitle}</div>
                  )}
                </div>
                {canManage && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="btn-ghost w-8 h-8 flex items-center justify-center cursor-pointer"
                      aria-label={`Sửa ${item.saintName}`}
                    >
                      <PencilSimple size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="btn-destructive-ghost w-8 h-8 flex items-center justify-center cursor-pointer"
                      aria-label={`Xóa ${item.saintName}`}
                    >
                      <Trash size={16} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Bottom Sheet */}
      <BottomSheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Chỉnh sửa Tên Thánh' : 'Thêm Tên Thánh mới'}
        subtitle="Gắn ngày bổn mạng (DD/MM) để tự động nhận diện trên hồ sơ"
        footer={
          <div className="flex flex-col gap-2">
            <button
              type="submit"
              form="saint-feast-form"
              className="btn-primary w-full py-3 text-sm font-semibold cursor-pointer"
            >
              {editing ? 'Lưu thay đổi' : 'Thêm Tên Thánh'}
            </button>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="btn-ghost w-full py-2.5 text-sm font-semibold cursor-pointer"
            >
              Hủy
            </button>
          </div>
        }
      >
        <form id="saint-feast-form" onSubmit={handleSubmit} className="space-y-3.5 text-sm">
          <div>
            <label className="block p-muted mb-1.5">Tên Thánh *</label>
            <input
              required
              value={saintName}
              onChange={(e) => setSaintName(e.target.value)}
              placeholder="VD: Giuse, Maria, Têrêsa..."
              className="p-input"
            />
          </div>
          <div>
            <label className="block p-muted mb-1.5">Ngày bổn mạng (DD/MM) *</label>
            <input
              required
              value={feastDay}
              onChange={(e) => setFeastDay(e.target.value)}
              placeholder="VD: 19/03"
              className="p-input tabular-nums"
            />
          </div>
          <div>
            <label className="block p-muted mb-1.5">Tên lễ / Ghi chú</label>
            <input
              value={feastTitle}
              onChange={(e) => setFeastTitle(e.target.value)}
              placeholder="VD: Thánh Giuse, Bạn Trăm Năm Đức Maria"
              className="p-input"
            />
          </div>
        </form>
      </BottomSheet>

      <ConfirmSheet
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Xóa Tên Thánh khỏi danh mục?"
        description={
          deleteTarget
            ? `Tên Thánh "${deleteTarget.saintName} (${deleteTarget.feastDay})" sẽ bị xóa khỏi danh mục gợi ý. Hồ sơ đã lưu trước đó vẫn giữ nguyên.`
            : ''
        }
        confirmLabel="Xóa Tên Thánh"
        variant="danger"
        onConfirm={handleDelete}
      />

      <ConfirmSheet
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        title="Khôi phục danh mục Tên Thánh mặc định?"
        description="Thao tác này sẽ khôi phục 24 Tên Thánh & ngày bổn mạng Công Giáo phổ biến."
        confirmLabel="Khôi phục"
        onConfirm={handleRestoreDefaults}
      />
    </div>
  );
};
