import React, { useEffect, useMemo, useState } from 'react';
import { CaretDown, Check, MagnifyingGlass, X } from '@phosphor-icons/react';
import { BottomSheet } from './BottomSheet';
import { normalizeVi } from '../utils/formatters';

export interface SearchableOption {
  value: string;
  label: string;
  subtitle?: string;
  badgeText?: string;
  avatarText?: string;
  divClass?: string;
  keywords?: string;
  group?: string;
}

interface BaseProps {
  options: SearchableOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  sheetTitle?: string;
  sheetSubtitle?: string;
  emptyText?: string;
  allowClear?: boolean;
  clearLabel?: string;
  /** Compact pill-style trigger for filter bars (e.g. "Khối: Tất cả ▾") */
  compact?: boolean;
  prefixLabel?: string;
  /** Optional group filter inside the Picker BottomSheet (e.g. filter classes by TNTT division) */
  groupFilters?: Array<{ value: string; label: string }>;
  /** Hide removable pills below trigger in multi mode when caller displays selection elsewhere */
  hideSelectedPills?: boolean;
  /** Optional z-index for the picker BottomSheet (default 62) */
  zIndex?: number;
  /** Stretch compact trigger to full width of its container */
  fullWidth?: boolean;
  /** Use elevated white surface + soft shadow instead of subtle gray pill when placed on canvas */
  surface?: boolean;
}

interface SingleProps extends BaseProps {
  mode: 'single';
  value: string;
  onChange: (value: string) => void;
}

interface MultiProps extends BaseProps {
  mode: 'multi';
  values: string[];
  onChange: (values: string[]) => void;
  /** Optional exclusive option value (e.g. 'ALL') that clears other picks when selected */
  exclusiveValue?: string;
}

type SearchableSelectProps = SingleProps | MultiProps;

/**
 * Mobile-First Dropdown → Dedicated Stacked Bottom Sheet Picker (zIndex=62):
 * - Renders a clean, single-line Dropdown trigger (never overflows or truncates chips).
 * - Tapping opens a full dedicated BottomSheet with live Vietnamese search, optional group filter,
 *   full-width untruncated rows, and Select All / Clear + Confirm footer for multi-select.
 */
export const SearchableSelect: React.FC<SearchableSelectProps> = (props) => {
  const {
    options,
    placeholder = 'Chọn từ danh sách...',
    searchPlaceholder = 'Tìm nhanh theo tên, mã...',
    sheetTitle,
    sheetSubtitle,
    emptyText = 'Không tìm thấy kết quả phù hợp.',
    allowClear = false,
    clearLabel = 'Không chọn',
    compact = false,
    prefixLabel,
    groupFilters,
    hideSelectedPills = false,
    surface = false,
  } = props;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState('ALL');
  const [draftMulti, setDraftMulti] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setGroupFilter('ALL');
    if (props.mode === 'multi') {
      setDraftMulti(props.values);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const selectedSingle = useMemo(() => {
    if (props.mode !== 'single') return null;
    return options.find((o) => o.value === props.value) || null;
  }, [props, options]);

  const selectedMultiList = useMemo(() => {
    if (props.mode !== 'multi') return [];
    const set = new Set(props.values);
    return options.filter((o) => set.has(o.value));
  }, [props, options]);

  const filtered = useMemo(() => {
    const q = normalizeVi(query);
    return options.filter((o) => {
      if (groupFilter !== 'ALL' && o.group && o.group !== groupFilter) return false;
      if (!q) return true;
      return normalizeVi([o.label, o.subtitle, o.badgeText, o.keywords].filter(Boolean).join(' ')).includes(q);
    });
  }, [options, query, groupFilter]);

  const handleToggleMulti = (opt: SearchableOption) => {
    if (props.mode !== 'multi') return;
    const { exclusiveValue } = props;
    setDraftMulti((prev) => {
      if (exclusiveValue && opt.value === exclusiveValue) {
        return prev.includes(exclusiveValue) ? [] : [exclusiveValue];
      }
      const cleaned = exclusiveValue ? prev.filter((v) => v !== exclusiveValue) : prev;
      return cleaned.includes(opt.value)
        ? cleaned.filter((v) => v !== opt.value)
        : [...cleaned, opt.value];
    });
  };

  const handleSelectAllFiltered = () => {
    if (props.mode !== 'multi') return;
    const { exclusiveValue } = props;
    const ids = filtered
      .filter((o) => !exclusiveValue || o.value !== exclusiveValue)
      .map((o) => o.value);
    setDraftMulti((prev) => {
      const cleaned = exclusiveValue ? prev.filter((v) => v !== exclusiveValue) : prev;
      return Array.from(new Set([...cleaned, ...ids]));
    });
  };

  const handleClearDraft = () => {
    setDraftMulti([]);
  };

  const commitMulti = () => {
    if (props.mode !== 'multi') return;
    props.onChange(draftMulti);
    setOpen(false);
  };

  const removeMultiValue = (val: string) => {
    if (props.mode !== 'multi') return;
    props.onChange(props.values.filter((v) => v !== val));
  };

  // Trigger display label
  const triggerText = (() => {
    if (props.mode === 'single') {
      return selectedSingle ? selectedSingle.label : placeholder;
    }
    if (selectedMultiList.length === 0) return placeholder;
    if (selectedMultiList.length === 1) return selectedMultiList[0].label;
    return `Đã chọn ${selectedMultiList.length} mục`;
  })();

  const hasValue =
    props.mode === 'single' ? Boolean(selectedSingle) : selectedMultiList.length > 0;

  return (
    <div className="space-y-2">
      {/* Clean Single-Line Dropdown Trigger */}
      {compact ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`${
            surface
              ? 'px-3.5 py-2.5 rounded-full p-surface p-shadow text-sm'
              : 'px-3 py-2 rounded-full p-subtle text-xs'
          } flex items-center justify-between gap-2 text-left font-semibold cursor-pointer min-w-0 max-w-full transition active:scale-[0.98] ${
            props.fullWidth ? 'w-full' : ''
          }`}
          style={{ color: 'var(--p-fg)' }}
        >
          <span className="clamp-1 min-w-0">
            {prefixLabel && <span className="p-muted font-medium mr-1">{prefixLabel}</span>}
            <span>{triggerText}</span>
          </span>
          <CaretDown size={13} weight="bold" className="p-muted shrink-0" />
        </button>
      ) : (
        <div className="relative flex items-center">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="p-input w-full flex items-center justify-between gap-2 text-left cursor-pointer"
            style={{
              paddingRight: props.mode === 'single' && allowClear && props.value ? 62 : 36,
            }}
          >
            <span className="flex items-center gap-2 min-w-0 flex-1">
              {props.mode === 'single' && selectedSingle?.avatarText && (
                <span
                  className={`${selectedSingle.divClass || ''} w-6 h-6 rounded-full d-avatar inline-flex items-center justify-center font-bold text-[10px] shrink-0`}
                >
                  {selectedSingle.avatarText.slice(0, 3)}
                </span>
              )}
              <span className={`clamp-1 text-[15px] ${hasValue ? 'font-medium' : 'p-muted'}`}>
                {prefixLabel && <span className="p-muted mr-1">{prefixLabel}</span>}
                {triggerText}
              </span>
            </span>
          </button>

          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5 pointer-events-none">
            {props.mode === 'single' && allowClear && props.value && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  props.onChange('');
                }}
                className="btn-ghost w-7 h-7 flex items-center justify-center p-muted cursor-pointer pointer-events-auto"
                aria-label="Xóa chọn"
              >
                <X size={14} weight="bold" />
              </button>
            )}
            <CaretDown size={15} weight="bold" className="p-muted shrink-0" />
          </div>
        </div>
      )}

      {/* Compact Removable Pills in Multi Mode (capped to 6 pills + summary to stay ultra clean) */}
      {props.mode === 'multi' && !compact && !hideSelectedPills && selectedMultiList.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedMultiList.slice(0, 6).map((item) => (
            <span
              key={item.value}
              className={`${item.divClass || ''} inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full text-xs font-semibold`}
              style={
                item.divClass
                  ? { background: 'var(--d-soft)', color: 'var(--d-fg)' }
                  : { background: 'var(--p-brand-soft)', color: 'var(--p-brand-text)' }
              }
            >
              <span className="clamp-1 max-w-[180px]">{item.label}</span>
              <button
                type="button"
                onClick={() => removeMultiValue(item.value)}
                className="w-4 h-4 rounded-full inline-flex items-center justify-center cursor-pointer shrink-0"
                aria-label={`Bỏ chọn ${item.label}`}
              >
                <X size={11} weight="bold" />
              </button>
            </span>
          ))}
          {selectedMultiList.length > 6 && (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="px-2.5 py-1 rounded-full text-xs font-semibold p-subtle p-muted cursor-pointer"
            >
              +{selectedMultiList.length - 6} khác
            </button>
          )}
        </div>
      )}

      {/* Dedicated Stacked Picker BottomSheet (zIndex=62) */}
      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        title={sheetTitle || placeholder}
        subtitle={
          sheetSubtitle ||
          (props.mode === 'multi' ? `Đang chọn ${draftMulti.length}/${options.length}` : undefined)
        }
        zIndex={props.zIndex ?? 62}
        footer={
          props.mode === 'multi' ? (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="btn-ghost w-full py-3 text-[15px] font-semibold cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={commitMulti}
                className="btn-primary w-full py-3 text-[15px] font-semibold cursor-pointer"
              >
                Lưu chọn ({draftMulti.length})
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="btn-ghost w-full py-2.5 text-sm font-semibold cursor-pointer"
            >
              Đóng
            </button>
          )
        }
      >
        <div className="space-y-3 pb-1">
          {/* Search Input (zero icon overlap!) + Optional Group Filter */}
          <div className="space-y-2">
            <div className="relative">
              <MagnifyingGlass
                size={16}
                className="p-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="p-input pl-10 pr-9 rounded-full"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="btn-ghost w-7 h-7 flex items-center justify-center p-muted absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                  aria-label="Xóa tìm kiếm"
                >
                  <X size={14} weight="bold" />
                </button>
              )}
            </div>

            {groupFilters && groupFilters.length > 0 && (
              <div className="flex items-center gap-2">
                <select
                  value={groupFilter}
                  onChange={(e) => setGroupFilter(e.target.value)}
                  className="p-input rounded-full flex-1"
                  aria-label="Lọc theo nhóm"
                >
                  {groupFilters.map((gf) => (
                    <option key={gf.value} value={gf.value}>
                      {gf.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {props.mode === 'multi' && (
              <div className="flex items-center justify-between gap-2 text-xs px-0.5">
                <span className="p-muted font-medium">
                  Hiển thị {filtered.length} mục
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={handleSelectAllFiltered}
                    className="btn-ghost px-2.5 py-1 text-xs font-semibold whitespace-nowrap cursor-pointer"
                    style={{ color: 'var(--p-brand-text)' }}
                  >
                    Chọn hết
                  </button>
                  <button
                    type="button"
                    onClick={handleClearDraft}
                    className="btn-ghost px-2.5 py-1 text-xs font-semibold p-muted whitespace-nowrap cursor-pointer"
                  >
                    Bỏ chọn
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Full-Width Untruncated Options List */}
          <div className="p-divider">
            {props.mode === 'single' && allowClear && !query && groupFilter === 'ALL' && (
              <button
                type="button"
                onClick={() => {
                  props.onChange('');
                  setOpen(false);
                }}
                className="list-row w-full py-3 px-2 flex items-center justify-between gap-2 text-left text-sm p-muted cursor-pointer"
              >
                <span>{clearLabel}</span>
                {!props.value && (
                  <Check size={16} weight="bold" style={{ color: 'var(--p-brand-text)' }} />
                )}
              </button>
            )}

            {filtered.length === 0 ? (
              <div className="py-10 text-center text-sm p-muted">{emptyText}</div>
            ) : (
              filtered.map((opt) => {
                const isSelected =
                  props.mode === 'single'
                    ? props.value === opt.value
                    : draftMulti.includes(opt.value);

                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      if (props.mode === 'single') {
                        props.onChange(opt.value);
                        setOpen(false);
                      } else {
                        handleToggleMulti(opt);
                      }
                    }}
                    className={`${opt.divClass || ''} list-row w-full py-3 px-2 flex items-center justify-between gap-3 text-left cursor-pointer`}
                    style={
                      isSelected
                        ? { background: 'var(--p-brand-soft)', borderRadius: 14 }
                        : undefined
                    }
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {props.mode === 'multi' && (
                        <span
                          className="w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition"
                          style={{
                            background: isSelected ? 'var(--p-brand)' : 'var(--p-subtle)',
                            color: isSelected ? 'var(--p-on-brand)' : 'transparent',
                          }}
                        >
                          <Check size={13} weight="bold" />
                        </span>
                      )}
                      {opt.avatarText && (
                        <div className="w-8 h-8 rounded-full d-avatar flex items-center justify-center font-bold text-[11px] shrink-0">
                          {opt.avatarText.slice(0, 3)}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-[15px] font-semibold leading-snug">{opt.label}</div>
                        {opt.subtitle && (
                          <div className="text-xs p-muted leading-snug mt-0.5">{opt.subtitle}</div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {opt.badgeText && (
                        <span className="d-pill px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums">
                          {opt.badgeText}
                        </span>
                      )}
                      {props.mode === 'single' && isSelected && (
                        <Check size={17} weight="bold" style={{ color: 'var(--p-brand-text)' }} />
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </BottomSheet>
    </div>
  );
};
