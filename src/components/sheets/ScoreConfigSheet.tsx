import React, { useEffect, useState } from 'react';
import { Plus, SlidersHorizontal, Sparkle, Trash } from '@phosphor-icons/react';
import { BottomSheet } from '../BottomSheet';
import type {
  ClassScoreSheet,
  ScoreColumnDef,
  ScorePillClass,
  ScoreRankingMode,
  ScoreRankRule,
  ScoreTerm,
} from '../../types/parish';
import {
  buildPresetColumns,
  DEFAULT_RANK_RULES,
  PASS_FAIL_RANK_RULES,
} from '../../utils/scoreUtils';

interface ScoreConfigSheetProps {
  open: boolean;
  onClose: () => void;
  className: string;
  sheet: ClassScoreSheet;
  onSave: (updated: ClassScoreSheet) => void;
}

const RANK_COLOR_OPTIONS: Array<{ value: ScorePillClass; label: string }> = [
  { value: 'st-success', label: 'Xanh lá' },
  { value: 'st-info', label: 'Xanh dương' },
  { value: 'st-warning', label: 'Cam / Vàng' },
  { value: 'st-error', label: 'Đỏ' },
  { value: 'st-purple', label: 'Tím' },
];

export const ScoreConfigSheet: React.FC<ScoreConfigSheetProps> = ({
  open,
  onClose,
  className,
  sheet,
  onSave,
}) => {
  const [termTab, setTermTab] = useState<ScoreTerm>('HK1');
  const [hk1Weight, setHk1Weight] = useState(sheet.hk1Weight);
  const [columns, setColumns] = useState<ScoreColumnDef[]>(sheet.columns);
  const [rankingMode, setRankingMode] = useState<ScoreRankingMode>(sheet.rankingMode);
  const [customRanks, setCustomRanks] = useState<ScoreRankRule[]>(sheet.customRanks);

  useEffect(() => {
    if (!open) return;
    setHk1Weight(sheet.hk1Weight ?? 40);
    setColumns(sheet.columns.map((c) => ({ ...c })));
    setRankingMode(sheet.rankingMode ?? 'DEFAULT');
    setCustomRanks(
      (sheet.customRanks?.length ? sheet.customRanks : DEFAULT_RANK_RULES).map((r) => ({ ...r })),
    );
  }, [open, sheet]);

  const termCols = columns.filter((c) => c.term === termTab);
  const termWeightSum = termCols.reduce((sum, c) => sum + (Number(c.weight) || 0), 0);

  const handleAddColumn = () => {
    const id = `${termTab.toLowerCase()}-${Date.now().toString(36)}`;
    setColumns((prev) => [
      ...prev,
      { id, term: termTab, name: 'Cột điểm mới', weight: 20 },
    ]);
  };

  const handleUpdateColumn = (id: string, patch: Partial<ScoreColumnDef>) => {
    setColumns((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const handleRemoveColumn = (id: string) => {
    setColumns((prev) => prev.filter((c) => c.id !== id));
  };

  const handleAddCustomRank = () => {
    setCustomRanks((prev) => [
      ...prev,
      {
        id: `rk-${Date.now().toString(36)}`,
        label: 'Mức mới',
        minScore: 5.0,
        pillClass: 'st-info',
      },
    ]);
  };

  const handleSave = () => {
    const cleanedCols = columns
      .map((c) => ({
        ...c,
        name: c.name.trim() || 'Cột điểm',
        weight: Math.max(0, Math.min(100, Number(c.weight) || 0)),
      }))
      .filter((c) => c.name.length > 0);

    const cleanedRanks = customRanks
      .map((r) => ({
        ...r,
        label: r.label.trim() || 'Mức',
        minScore: Math.max(0, Math.min(10, Number(r.minScore) || 0)),
      }))
      .sort((a, b) => b.minScore - a.minScore);

    onSave({
      ...sheet,
      hk1Weight,
      columns: cleanedCols,
      rankingMode,
      customRanks: cleanedRanks.length > 0 ? cleanedRanks : DEFAULT_RANK_RULES.map((r) => ({ ...r })),
      updatedAt: new Date().toISOString(),
    });
    onClose();
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Cấu hình bảng điểm"
      subtitle={`${className} · Thang điểm 10`}
      footer={
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost w-full py-3 text-sm font-semibold cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="btn-primary w-full py-3 text-sm font-semibold cursor-pointer"
          >
            Lưu cấu hình
          </button>
        </div>
      }
    >
      <div className="space-y-4 text-sm pb-2">
        {/* 1. Quick Presets */}
        <div className="rounded-[18px] p-3.5 space-y-2" style={{ border: '1px solid var(--p-border)' }}>
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider p-muted">
            <Sparkle size={14} weight="bold" style={{ color: 'var(--p-brand-text)' }} />
            <span>1. Áp nhanh mẫu cột điểm</span>
          </div>
          <div className="space-y-1.5">
            {(
              [
                {
                  key: 'JUNIOR' as const,
                  title: 'Khối nhỏ',
                  scope: 'Khai Tâm · Rước Lễ',
                  formula: 'Đọc kinh 40% · Chuyên cần 30% · Thi 30%',
                },
                {
                  key: 'SENIOR' as const,
                  title: 'Khối lớn',
                  scope: 'Thêm Sức → Vào Đời',
                  formula: '15p 20% · Giữa kỳ 30% · Thi 50%',
                },
              ] as const
            ).map((preset) => (
              <button
                key={preset.key}
                type="button"
                onClick={() => setColumns(buildPresetColumns(preset.key))}
                className="w-full rounded-[14px] px-3 py-2.5 flex items-center justify-between gap-2 text-left transition active:scale-[0.99] cursor-pointer p-subtle"
                style={{ border: '1px solid var(--p-border)' }}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="font-bold shrink-0">{preset.title}</span>
                    <span className="p-muted clamp-1">· {preset.scope}</span>
                  </div>
                  <div className="text-[11px] p-muted mt-0.5 tabular-nums clamp-1">
                    {preset.formula}
                  </div>
                </div>
                <span
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 p-surface"
                  style={{ border: '1px solid var(--p-border)', color: 'var(--p-brand-text)' }}
                >
                  Áp dụng
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* 2. Term Columns */}
        <div className="rounded-[18px] p-3.5 space-y-3" style={{ border: '1px solid var(--p-border)' }}>
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-bold uppercase tracking-wider p-muted">
              2. Cột điểm theo học kỳ
            </div>
            <span
              className={`st-pill tabular-nums ${
                termWeightSum === 100 ? 'st-success' : 'st-warning'
              }`}
            >
              Tổng {termTab}: {termWeightSum}%
            </span>
          </div>

          <div className="grid grid-cols-2 p-1 rounded-full p-subtle">
            {(['HK1', 'HK2'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTermTab(t)}
                className={`py-2 rounded-full text-xs font-semibold cursor-pointer transition ${
                  termTab === t ? 'p-surface p-shadow' : 'p-muted'
                }`}
              >
                {t === 'HK1' ? 'Học kỳ 1' : 'Học kỳ 2'}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            {termCols.length === 0 ? (
              <div className="py-4 text-center text-xs p-muted">
                Chưa có cột điểm nào cho {termTab}.
              </div>
            ) : (
              termCols.map((col) => (
                <div key={col.id} className="flex items-center gap-2">
                  <input
                    value={col.name}
                    onChange={(e) => handleUpdateColumn(col.id, { name: e.target.value })}
                    placeholder="Tên cột điểm..."
                    className="p-input flex-1 min-w-0"
                  />
                  <div className="relative w-20 shrink-0">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={col.weight}
                      onChange={(e) =>
                        handleUpdateColumn(col.id, {
                          weight: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                        })
                      }
                      className="p-input pr-6 text-right tabular-nums"
                    />
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs p-muted pointer-events-none">
                      %
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveColumn(col.id)}
                    className="btn-destructive-ghost w-9 h-9 flex items-center justify-center shrink-0 cursor-pointer"
                    aria-label="Xóa cột"
                  >
                    <Trash size={16} />
                  </button>
                </div>
              ))
            )}
          </div>

          <button
            type="button"
            onClick={handleAddColumn}
            className="btn-secondary w-full py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus size={14} weight="bold" /> Thêm cột điểm {termTab}
          </button>
        </div>

        {/* 3. Year Ratio */}
        <div className="rounded-[18px] p-3.5 space-y-2" style={{ border: '1px solid var(--p-border)' }}>
          <div className="text-xs font-bold uppercase tracking-wider p-muted">
            3. Tỷ lệ tổng kết cả năm (HK1 / HK2)
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { w1: 40, label: '40% / 60%' },
              { w1: 50, label: '50% / 50%' },
              { w1: 30, label: '30% / 70%' },
            ].map((opt) => (
              <button
                key={opt.w1}
                type="button"
                onClick={() => setHk1Weight(opt.w1)}
                className={`div-ALL filter-grid-chip ${hk1Weight === opt.w1 ? 'is-active' : ''}`}
              >
                <span className="tabular-nums">{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 4. Optional Auto-Ranking Config */}
        <div className="rounded-[18px] p-3.5 space-y-3" style={{ border: '1px solid var(--p-border)' }}>
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider p-muted">
            <SlidersHorizontal size={14} weight="bold" />
            <span>4. Xếp loại tự động (Tùy chọn)</span>
          </div>

          <div className="grid grid-cols-3 p-1 rounded-full p-subtle">
            {(
              [
                { id: 'NONE', label: 'Không dùng' },
                { id: 'DEFAULT', label: 'Mặc định' },
                { id: 'CUSTOM', label: 'Tùy chọn' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setRankingMode(m.id)}
                className={`py-2 px-1.5 rounded-full text-xs font-semibold cursor-pointer transition ${
                  rankingMode === m.id ? 'p-surface p-shadow' : 'p-muted'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {rankingMode === 'NONE' && (
            <p className="text-xs p-muted leading-relaxed">
              Chỉ hiển thị điểm trung bình số (thang 10), không gắn nhãn xếp loại.
            </p>
          )}

          {rankingMode === 'DEFAULT' && (
            <div className="flex flex-wrap gap-1.5">
              {DEFAULT_RANK_RULES.map((r) => (
                <span key={r.id} className={`st-pill ${r.pillClass}`}>
                  {r.label} (≥ {r.minScore})
                </span>
              ))}
            </div>
          )}

          {rankingMode === 'CUSTOM' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs p-muted">Thiết lập mức điểm tối thiểu:</span>
                <button
                  type="button"
                  onClick={() => setCustomRanks(PASS_FAIL_RANK_RULES.map((r) => ({ ...r })))}
                  className="btn-ghost px-2 py-1 text-[11px] font-semibold cursor-pointer"
                  style={{ color: 'var(--p-brand-text)' }}
                >
                  Mẫu Đạt / Chưa đạt
                </button>
              </div>
              {customRanks.map((rule) => (
                <div key={rule.id} className="grid grid-cols-[1fr_72px_96px_36px] gap-1.5 items-center">
                  <input
                    value={rule.label}
                    onChange={(e) =>
                      setCustomRanks((prev) =>
                        prev.map((x) => (x.id === rule.id ? { ...x, label: e.target.value } : x)),
                      )
                    }
                    placeholder="Tên mức..."
                    className="p-input"
                  />
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={10}
                    value={rule.minScore}
                    onChange={(e) =>
                      setCustomRanks((prev) =>
                        prev.map((x) =>
                          x.id === rule.id
                            ? { ...x, minScore: Math.max(0, Math.min(10, Number(e.target.value) || 0)) }
                            : x,
                        ),
                      )
                    }
                    className="p-input text-right tabular-nums"
                  />
                  <select
                    value={rule.pillClass}
                    onChange={(e) =>
                      setCustomRanks((prev) =>
                        prev.map((x) =>
                          x.id === rule.id
                            ? { ...x, pillClass: e.target.value as ScorePillClass }
                            : x,
                        ),
                      )
                    }
                    className="p-input text-xs"
                  >
                    {RANK_COLOR_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      setCustomRanks((prev) => prev.filter((x) => x.id !== rule.id))
                    }
                    className="btn-destructive-ghost w-9 h-9 flex items-center justify-center cursor-pointer"
                    aria-label="Xóa mức"
                  >
                    <Trash size={15} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={handleAddCustomRank}
                className="btn-secondary w-full py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus size={14} weight="bold" /> Thêm mức xếp loại
              </button>
            </div>
          )}
        </div>
      </div>
    </BottomSheet>
  );
};
