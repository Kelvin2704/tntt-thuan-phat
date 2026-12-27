import React from 'react';
import { CaretRight } from '@phosphor-icons/react';
import type { Person } from '../types/parish';
import { getFullName, getInitials } from '../utils/formatters';

interface AssignedStaffSectionProps {
  staff: Person[];
  onOpenProfile: (personId: string) => void;
  highlightStaffId?: string;
  title?: string;
  emptyText?: string;
  /** Render inside a parent card with a top hairline divider, or as a standalone surface card */
  variant?: 'inline' | 'card';
}

/**
 * Shared consistent section for "Giáo lý viên phụ trách" across Class Detail & Profile pages.
 * Left: division-tinted initials avatar + Saint Name & Full Name. Right: Chevron Right to view staff profile.
 */
export const AssignedStaffSection: React.FC<AssignedStaffSectionProps> = ({
  staff,
  onOpenProfile,
  highlightStaffId,
  title = 'Giáo lý viên phụ trách',
  emptyText = 'Chưa phân công Giáo lý viên.',
  variant = 'inline',
}) => {
  const orderedStaff = highlightStaffId
    ? [...staff].sort((a, b) => (a.id === highlightStaffId ? -1 : b.id === highlightStaffId ? 1 : 0))
    : staff;

  const listContent =
    orderedStaff.length > 0 ? (
      <div className="p-divider">
        {orderedStaff.map((st) => {
          const isMe = Boolean(highlightStaffId && st.id === highlightStaffId);
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => onOpenProfile(st.id)}
              className={`div-${st.division} list-row w-full py-2.5 px-1 text-left flex items-center justify-between gap-3 cursor-pointer`}
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-9 h-9 rounded-full d-avatar flex items-center justify-center font-bold text-xs shrink-0">
                  {getInitials(st)}
                </div>
                <div className="min-w-0 flex-1">
                  {st.saintName && (
                    <div className="text-xs p-muted leading-tight clamp-1">{st.saintName}</div>
                  )}
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[15px] font-semibold leading-snug clamp-1">
                      {getFullName(st)}
                    </span>
                    {isMe && <span className="st-pill st-info shrink-0">Bạn</span>}
                  </div>
                </div>
              </div>
              <CaretRight size={16} className="p-muted shrink-0" />
            </button>
          );
        })}
      </div>
    ) : (
      <div className="text-xs p-muted py-1">{emptyText}</div>
    );

  if (variant === 'card') {
    return (
      <section className="p-surface rounded-[22px] p-4 p-shadow space-y-2">
        <h2 className="text-[15px] font-bold">{title}</h2>
        {listContent}
      </section>
    );
  }

  return (
    <div className="pt-2.5 space-y-1.5" style={{ borderTop: '1px solid var(--p-divider)' }}>
      <div className="text-xs p-muted font-medium">{title}</div>
      {listContent}
    </div>
  );
};
