import React, { useEffect, useMemo, useState } from 'react';
import {
  CaretDown,
  Check,
  DownloadSimple,
  PencilSimple,
  SlidersHorizontal,
} from '@phosphor-icons/react';
import { BottomSheet } from './BottomSheet';
import { ScoreConfigSheet } from './sheets/ScoreConfigSheet';
import type {
  ClassScoreSheet,
  ParishClass,
  Person,
  ScoreTerm,
} from '../types/parish';
import { getFullName, getInitials, normalizeVi } from '../utils/formatters';
import {
  calcTermAverage,
  calcYearAverage,
  clampScoreInput,
  exportClassScoresCsv,
  formatScore,
  resolveScoreRank,
} from '../utils/scoreUtils';

interface ClassScoresTabProps {
  cls: ParishClass;
  students: Person[];
  sheet: ClassScoreSheet;
  search?: string;
  canManageScores: boolean;
  canExport: boolean;
  onSaveSheet: (updated: ClassScoreSheet) => void;
  onOpenProfile: (personId: string) => void;
  onToast: (msg: string) => void;
}

type TermView = ScoreTerm | 'YEAR';

export const ClassScoresTab: React.FC<ClassScoresTabProps> = ({
  cls,
  students,
  sheet,
  search = '',
  canManageScores,
  canExport,
  onSaveSheet,
  onOpenProfile,
  onToast,
}) => {
  const [termView, setTermView] = useState<TermView>('HK1');
  const [entryMode, setEntryMode] = useState<'SUMMARY' | 'ENTRY'>('SUMMARY');
  const [activeColId, setActiveColId] = useState<string>('');
  const [configOpen, setConfigOpen] = useState(false);
  const [colPickerOpen, setColPickerOpen] = useState(false);
  const [termPickerOpen, setTermPickerOpen] = useState(false);

  // Draft input strings while in ENTRY mode so typing "7." or "8,5" feels natural
  const [draftInputs, setDraftInputs] = useState<Record<string, string>>({});

  const termColumns = useMemo(
    () => (termView === 'YEAR' ? [] : sheet.columns.filter((c) => c.term === termView)),
    [sheet.columns, termView],
  );

  useEffect(() => {
    if (termView === 'YEAR') {
      setEntryMode('SUMMARY');
      return;
    }
    if (!termColumns.some((c) => c.id === activeColId)) {
      setActiveColId(termColumns[0]?.id || '');
    }
  }, [termView, termColumns, activeColId]);

  useEffect(() => {
    if (entryMode !== 'ENTRY' || !activeColId) return;
    const next: Record<string, string> = {};
    students.forEach((s) => {
      const val = sheet.scores[s.id]?.[activeColId];
      next[s.id] = typeof val === 'number' ? String(val) : '';
    });
    setDraftInputs(next);
  }, [entryMode, activeColId, students, sheet.scores]);

  const filteredStudents = useMemo(() => {
    const q = normalizeVi(search);
    return students.filter((s) => {
      if (!q) return true;
      return normalizeVi(`${s.saintName} ${s.lastMiddleName} ${s.firstName} ${s.userId}`).includes(q);
    });
  }, [students, search]);

  const isEntryDirty = useMemo(() => {
    if (entryMode !== 'ENTRY' || !activeColId) return false;
    return students.some((s) => {
      const prev = sheet.scores[s.id]?.[activeColId];
      const prevStr = typeof prev === 'number' ? String(prev) : '';
      const curParsed = clampScoreInput(draftInputs[s.id] ?? '');
      const curStr = curParsed !== null ? String(curParsed) : '';
      return prevStr !== curStr;
    });
  }, [entryMode, activeColId, students, sheet.scores, draftInputs]);

  const handleSaveAndExit = () => {
    if (activeColId && isEntryDirty) {
      const nextScores: Record<string, Record<string, number>> = { ...sheet.scores };
      students.forEach((s) => {
        const parsed = clampScoreInput(draftInputs[s.id] ?? '');
        const cur = { ...(nextScores[s.id] || {}) };
        if (parsed === null) {
          delete cur[activeColId];
        } else {
          cur[activeColId] = parsed;
        }
        if (Object.keys(cur).length === 0) {
          delete nextScores[s.id];
        } else {
          nextScores[s.id] = cur;
        }
      });
      onSaveSheet({
        ...sheet,
        scores: nextScores,
        updatedAt: new Date().toISOString(),
      });
      const colName = termColumns.find((c) => c.id === activeColId)?.name || 'cột điểm';
      onToast(`Đã lưu điểm "${colName}" (${cls.name})!`);
    }
    setEntryMode('SUMMARY');
  };

  return (
    <div className="flex-1 flex flex-col">
      {/* Compact 1-Line High-Contrast Controls Bar */}
      <div className="px-4 pt-3 pb-2.5 space-y-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTermPickerOpen(true)}
            className="flex-1 min-w-0 h-9 px-3.5 rounded-full p-surface p-shadow flex items-center justify-between gap-2 text-xs font-semibold cursor-pointer"
            style={{ border: '1px solid var(--p-border)', color: 'var(--p-fg)' }}
          >
            <span className="clamp-1">
              {termView === 'HK1'
                ? 'Học kỳ 1'
                : termView === 'HK2'
                  ? 'Học kỳ 2'
                  : 'Cả năm'}
            </span>
            <CaretDown size={14} weight="bold" className="p-muted shrink-0" />
          </button>

          {canManageScores && termView !== 'YEAR' && (
            <button
              type="button"
              onClick={() => {
                if (entryMode === 'ENTRY') {
                  handleSaveAndExit();
                } else {
                  setEntryMode('ENTRY');
                }
              }}
              className="btn-primary h-9 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1 shrink-0 cursor-pointer"
              title={entryMode === 'ENTRY' ? 'Lưu điểm và quay lại bảng tổng hợp' : 'Nhập điểm nhanh theo cột'}
            >
              {entryMode === 'ENTRY' ? <Check size={14} weight="bold" /> : <PencilSimple size={14} weight="bold" />}
              <span>{entryMode === 'ENTRY' ? (isEntryDirty ? 'Lưu' : 'Xong') : 'Nhập'}</span>
            </button>
          )}
          {canManageScores && (
            <button
              type="button"
              onClick={() => setConfigOpen(true)}
              className="w-9 h-9 rounded-full p-surface p-shadow flex items-center justify-center shrink-0 cursor-pointer"
              style={{ border: '1px solid var(--p-border)', color: 'var(--p-fg)' }}
              title="Cấu hình cột điểm & xếp loại"
              aria-label="Cấu hình cột điểm"
            >
              <SlidersHorizontal size={16} weight="bold" />
            </button>
          )}
          {canExport && (
            <button
              type="button"
              onClick={() => {
                exportClassScoresCsv(cls, students, sheet);
                onToast(`Đã xuất bảng điểm lớp ${cls.name} (.csv)!`);
              }}
              className="w-9 h-9 rounded-full p-surface p-shadow flex items-center justify-center shrink-0 cursor-pointer"
              style={{ border: '1px solid var(--p-border)', color: 'var(--p-fg)' }}
              title="Xuất bảng điểm .csv"
              aria-label="Xuất bảng điểm .csv"
            >
              <DownloadSimple size={16} weight="bold" />
            </button>
          )}
        </div>

        {/* Column Dropdown Picker when in ENTRY mode */}
        {entryMode === 'ENTRY' && termView !== 'YEAR' && termColumns.length > 0 && (
          <button
            type="button"
            onClick={() => setColPickerOpen(true)}
            className="w-full px-3.5 py-2 rounded-full p-surface p-shadow flex items-center justify-between gap-2 text-xs cursor-pointer"
          >
            <span className="clamp-1">
              <span className="p-muted">Cột đang nhập: </span>
              <span className="font-bold">
                {termColumns.find((c) => c.id === activeColId)?.name || 'Chọn cột'}
              </span>{' '}
              <span className="p-muted tabular-nums">
                ({termColumns.find((c) => c.id === activeColId)?.weight ?? 0}%)
              </span>
            </span>
            <CaretDown size={14} weight="bold" className="p-muted shrink-0" />
          </button>
        )}
      </div>

      {/* Edge-to-Edge Score List */}
      <div className="flex-1 p-surface" style={{ borderTop: '1px solid var(--p-divider)' }}>
        <div className="class-hdr px-4 py-2 flex items-center justify-between text-xs font-bold">
          <span>
            {entryMode === 'ENTRY' && termView !== 'YEAR'
              ? `Nhập điểm: ${termColumns.find((c) => c.id === activeColId)?.name || 'Chọn cột'} (0–10)`
              : termView === 'YEAR'
                ? `Tổng kết cả năm (${sheet.hk1Weight}/${100 - sheet.hk1Weight})`
                : `Bảng điểm ${termView}`}
          </span>
          <span className="tabular-nums">{filteredStudents.length} em</span>
        </div>

        <div className="p-divider">
          {filteredStudents.length === 0 ? (
            <div className="py-12 px-4 text-center text-sm p-muted">
              Chưa có thiếu nhi nào trong lớp này.
            </div>
          ) : (
            filteredStudents.map((p, idx) => {
              const pScores = sheet.scores[p.id];
              const hk1 = calcTermAverage(pScores, sheet.columns, 'HK1');
              const hk2 = calcTermAverage(pScores, sheet.columns, 'HK2');
              const yr = calcYearAverage(hk1, hk2, sheet.hk1Weight);
              const activeAvg = termView === 'HK1' ? hk1 : termView === 'HK2' ? hk2 : yr;
              const rank = resolveScoreRank(activeAvg, sheet);

              if (entryMode === 'ENTRY' && activeColId) {
                return (
                  <div
                    key={p.id}
                    className="px-4 py-2.5 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span className="w-5 text-right font-mono text-xs p-muted tabular-nums shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="w-8 h-8 rounded-full d-avatar flex items-center justify-center font-bold text-[11px] shrink-0">
                        {getInitials(p)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] p-muted leading-tight clamp-1">
                          {p.saintName || '—'}
                        </div>
                        <div className="text-[14.5px] font-semibold leading-snug clamp-1">
                          {getFullName(p)}
                        </div>
                      </div>
                    </div>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={draftInputs[p.id] ?? ''}
                      onChange={(e) =>
                        setDraftInputs((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                      onBlur={(e) => {
                        const clamped = clampScoreInput(e.target.value);
                        setDraftInputs((prev) => ({
                          ...prev,
                          [p.id]: clamped !== null ? String(clamped) : '',
                        }));
                      }}
                      placeholder="—"
                      className="p-input w-20 text-center font-bold tabular-nums shrink-0"
                    />
                  </div>
                );
              }

              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onOpenProfile(p.id)}
                  className="list-row w-full px-4 py-3 flex items-center justify-between gap-2.5 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className="w-5 text-right font-mono text-xs p-muted tabular-nums shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="w-9 h-9 rounded-full d-avatar flex items-center justify-center font-bold text-xs shrink-0">
                      {getInitials(p)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs p-muted leading-tight clamp-1">
                        {p.saintName || '—'}
                      </div>
                      <div className="text-[15px] font-semibold leading-snug mt-0.5 clamp-1">
                        {getFullName(p)}
                      </div>
                      {termView === 'YEAR' ? (
                        <div className="text-xs p-muted mt-0.5 tabular-nums clamp-1">
                          HK1: {formatScore(hk1)} · HK2: {formatScore(hk2)}
                        </div>
                      ) : (
                        termColumns.length > 0 && (
                          <div className="text-xs p-muted mt-0.5 tabular-nums clamp-1">
                            {termColumns
                              .map((c) => {
                                const v = pScores?.[c.id];
                                return `${c.name}: ${typeof v === 'number' ? v : '—'}`;
                              })
                              .join(' · ')}
                          </div>
                        )
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {rank && <span className={`st-pill ${rank.pillClass}`}>{rank.label}</span>}
                    <span
                      className="min-w-[40px] text-right text-[15px] font-bold tabular-nums"
                      style={{
                        color: activeAvg !== null ? 'var(--p-brand-text)' : 'var(--p-muted)',
                      }}
                    >
                      {formatScore(activeAvg)}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {entryMode === 'ENTRY' && canManageScores && activeColId && (
        <div
          className="sticky bottom-0 z-10 px-4 py-3 p-surface"
          style={{
            borderTop: '1px solid var(--p-divider)',
            boxShadow: '0 -6px 20px -10px rgba(0, 0, 0, 0.12)',
          }}
        >
          <button
            type="button"
            onClick={handleSaveAndExit}
            className="btn-primary w-full py-3 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Check size={17} weight="bold" />
            <span>{isEntryDirty ? 'Lưu & Xong' : 'Xong'}</span>
          </button>
        </div>
      )}

      <ScoreConfigSheet
        open={configOpen}
        onClose={() => setConfigOpen(false)}
        className={cls.name}
        sheet={sheet}
        onSave={(updated) => {
          onSaveSheet(updated);
          onToast(`Đã lưu cấu hình bảng điểm lớp ${cls.name}!`);
        }}
      />

      <BottomSheet
        open={colPickerOpen}
        onClose={() => setColPickerOpen(false)}
        title="Chọn cột điểm nhập nhanh"
        subtitle={`${cls.name} · ${termView}`}
      >
        <div className="p-surface rounded-2xl p-divider overflow-hidden">
          {termColumns.map((col) => {
            const active = col.id === activeColId;
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => {
                  setActiveColId(col.id);
                  setColPickerOpen(false);
                }}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left list-row cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold clamp-1">{col.name}</div>
                  <div className="text-xs p-muted tabular-nums">Trọng số: {col.weight}%</div>
                </div>
                {active && (
                  <Check size={18} weight="bold" style={{ color: 'var(--p-brand-text)' }} />
                )}
              </button>
            );
          })}
        </div>
      </BottomSheet>

      <BottomSheet
        open={termPickerOpen}
        onClose={() => setTermPickerOpen(false)}
        title="Chọn học kỳ hiển thị"
        subtitle={cls.name}
      >
        <div className="p-surface rounded-2xl p-divider overflow-hidden">
          {(
            [
              { id: 'HK1', label: 'Học kỳ 1', sub: `${sheet.columns.filter((c) => c.term === 'HK1').length} cột điểm` },
              { id: 'HK2', label: 'Học kỳ 2', sub: `${sheet.columns.filter((c) => c.term === 'HK2').length} cột điểm` },
              { id: 'YEAR', label: 'Cả năm', sub: `HK1 ${sheet.hk1Weight}% · HK2 ${100 - sheet.hk1Weight}%` },
            ] as const
          ).map((t) => {
            const active = termView === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTermView(t.id);
                  setTermPickerOpen(false);
                }}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left list-row cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold clamp-1">{t.label}</div>
                  <div className="text-xs p-muted">{t.sub}</div>
                </div>
                {active && (
                  <Check size={18} weight="bold" style={{ color: 'var(--p-brand-text)' }} />
                )}
              </button>
            );
          })}
        </div>
      </BottomSheet>
    </div>
  );
};
