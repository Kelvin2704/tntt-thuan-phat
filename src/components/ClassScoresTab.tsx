import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  DownloadSimple,
  MagnifyingGlass,
  PencilSimple,
  SlidersHorizontal,
} from '@phosphor-icons/react';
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
  canManageScores,
  canExport,
  onSaveSheet,
  onOpenProfile,
  onToast,
}) => {
  const [termView, setTermView] = useState<TermView>('HK1');
  const [entryMode, setEntryMode] = useState<'SUMMARY' | 'ENTRY'>('SUMMARY');
  const [activeColId, setActiveColId] = useState<string>('');
  const [search, setSearch] = useState('');
  const [configOpen, setConfigOpen] = useState(false);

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

  const handleSaveEntryColumn = () => {
    if (!activeColId) return;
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
  };

  return (
    <div className="flex-1 flex flex-col pb-12">
      {/* Controls & Term Picker */}
      <div className="px-4 pb-3 space-y-2.5">
        <div className="grid grid-cols-3 p-1 rounded-full p-subtle">
          {(
            [
              { id: 'HK1', label: 'Học kỳ 1' },
              { id: 'HK2', label: 'Học kỳ 2' },
              { id: 'YEAR', label: 'Cả năm' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTermView(t.id)}
              className={`py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
                termView === t.id ? 'p-surface p-shadow' : 'p-muted'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {canManageScores && termView !== 'YEAR' && (
            <button
              type="button"
              onClick={() => setEntryMode((m) => (m === 'ENTRY' ? 'SUMMARY' : 'ENTRY'))}
              className={`${
                entryMode === 'ENTRY' ? 'btn-primary' : 'btn-secondary'
              } flex-1 py-2 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer`}
            >
              <PencilSimple size={14} weight="bold" />
              <span>{entryMode === 'ENTRY' ? 'Đang nhập theo cột' : 'Nhập điểm nhanh'}</span>
            </button>
          )}
          {canManageScores && (
            <button
              type="button"
              onClick={() => setConfigOpen(true)}
              className="btn-secondary py-2 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <SlidersHorizontal size={14} weight="bold" />
              <span>Cấu hình</span>
            </button>
          )}
          {canExport && (
            <button
              type="button"
              onClick={() => {
                exportClassScoresCsv(cls, students, sheet);
                onToast(`Đã xuất bảng điểm lớp ${cls.name} (.csv)!`);
              }}
              className="btn-secondary py-2 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              title="Xuất bảng điểm .csv"
            >
              <DownloadSimple size={14} weight="bold" />
              <span>.csv</span>
            </button>
          )}
        </div>

        {/* Column Picker when in ENTRY mode */}
        {entryMode === 'ENTRY' && termView !== 'YEAR' && termColumns.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
            {termColumns.map((col) => {
              const active = col.id === activeColId;
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => setActiveColId(col.id)}
                  className={`drill-chip shrink-0 ${active ? 'is-active' : ''}`}
                >
                  <span>{col.name}</span>
                  <span className="opacity-75 tabular-nums">({col.weight}%)</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="relative">
          <MagnifyingGlass
            size={17}
            className="p-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Tìm trong ${students.length} em...`}
            className="w-full pl-10 pr-4 py-2.5 rounded-full p-surface p-shadow text-base outline-none"
            style={{ color: 'var(--p-fg)' }}
          />
        </div>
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

        {entryMode === 'ENTRY' && canManageScores && activeColId && (
          <div className="px-4 pt-4">
            <button
              type="button"
              onClick={handleSaveEntryColumn}
              className="btn-primary w-full py-3 text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check size={17} weight="bold" />
              <span>{isEntryDirty ? 'Lưu điểm vừa nhập' : 'Lưu bảng điểm'}</span>
            </button>
          </div>
        )}
      </div>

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
    </div>
  );
};
