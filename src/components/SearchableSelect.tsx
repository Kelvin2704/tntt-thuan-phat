import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CaretDown, Check, MagnifyingGlass, X } from '@phosphor-icons/react';
import { normalizeVi } from '../utils/formatters';

export interface SearchableOption {
  value: string;
  label: string;
  subtitle?: string;
  avatarText?: string;
  divClass?: string;
  keywords?: string;
}

interface BaseProps {
  options: SearchableOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  allowClear?: boolean;
  clearLabel?: string;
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
 * Searchable Combobox / Dropdown:
 * - Type directly in the input to live-filter options by Vietnamese text (name, ID, division, etc.)
 * - Supports both Single-select and Multi-select (with removable selected chips)
 * - Replaces long scrolling lists inside forms with a clean, fast searchable dropdown.
 */
export const SearchableSelect: React.FC<SearchableSelectProps> = (props) => {
  const {
    options,
    placeholder = 'Chọn hoặc gõ để tìm...',
    emptyText = 'Không tìm thấy kết quả phù hợp.',
    allowClear = false,
    clearLabel = 'Không chọn',
  } = props;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const selectedSingle = useMemo(() => {
    if (props.mode !== 'single') return null;
    return options.find((o) => o.value === props.value) || null;
  }, [props, options]);

  const selectedMultiList = useMemo(() => {
    if (props.mode !== 'multi') return [];
    const set = new Set(props.values);
    return options.filter((o) => set.has(o.value));
  }, [props, options]);

  // Close dropdown on outside click/tap
  useEffect(() => {
    if (!open) return;
    const onDocDown = (e: MouseEvent | TouchEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', onDocDown);
    document.addEventListener('touchstart', onDocDown, { passive: true });
    return () => {
      document.removeEventListener('mousedown', onDocDown);
      document.removeEventListener('touchstart', onDocDown);
    };
  }, [open]);

  const filtered = useMemo(() => {
    const q = normalizeVi(query);
    if (!q) return options;
    return options.filter((o) =>
      normalizeVi([o.label, o.subtitle, o.keywords].filter(Boolean).join(' ')).includes(q),
    );
  }, [options, query]);

  const handleSelectOption = (opt: SearchableOption) => {
    if (props.mode === 'single') {
      props.onChange(opt.value);
      setQuery('');
      setOpen(false);
      inputRef.current?.blur();
      return;
    }

    const { values, onChange, exclusiveValue } = props;
    if (exclusiveValue && opt.value === exclusiveValue) {
      onChange(values.includes(exclusiveValue) ? [] : [exclusiveValue]);
    } else {
      const cleaned = exclusiveValue ? values.filter((v) => v !== exclusiveValue) : values;
      onChange(
        cleaned.includes(opt.value)
          ? cleaned.filter((v) => v !== opt.value)
          : [...cleaned, opt.value],
      );
    }
    setQuery('');
  };

  const removeMultiValue = (val: string) => {
    if (props.mode !== 'multi') return;
    props.onChange(props.values.filter((v) => v !== val));
  };

  const displayInputValue = open
    ? query
    : props.mode === 'single'
      ? selectedSingle?.label || ''
      : query;

  return (
    <div ref={wrapRef} className="relative space-y-2">
      {/* Multi-select compact removable pills */}
      {props.mode === 'multi' && selectedMultiList.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedMultiList.map((item) => (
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
                className="w-4 h-4 rounded-full inline-flex items-center justify-center hover:bg-black/10 cursor-pointer shrink-0"
                aria-label={`Bỏ chọn ${item.label}`}
              >
                <X size={11} weight="bold" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Searchable Input Trigger */}
      <div className="relative">
        <MagnifyingGlass
          size={16}
          className="p-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
        />
        <input
          ref={inputRef}
          type="text"
          value={displayInputValue}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          }}
          placeholder={
            props.mode === 'single' && selectedSingle && open
              ? selectedSingle.label
              : placeholder
          }
          className="p-input pl-9 pr-14"
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
          {((open && query) || (props.mode === 'single' && allowClear && props.value)) && (
            <button
              type="button"
              onClick={() => {
                if (query) {
                  setQuery('');
                  inputRef.current?.focus();
                } else if (props.mode === 'single' && allowClear) {
                  props.onChange('');
                }
              }}
              className="btn-ghost w-7 h-7 flex items-center justify-center p-muted cursor-pointer"
              aria-label="Xóa"
            >
              <X size={14} weight="bold" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const next = !open;
              setOpen(next);
              if (next) inputRef.current?.focus();
              else setQuery('');
            }}
            className="btn-ghost w-7 h-7 flex items-center justify-center p-muted cursor-pointer"
            aria-label="Mở danh sách"
          >
            <CaretDown
              size={15}
              weight="bold"
              className={`transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      </div>

      {/* Live-Filtered Dropdown Panel */}
      {open && (
        <div
          className="rounded-[18px] p-surface p-shadow overflow-hidden max-h-56 overflow-y-auto p-divider"
          style={{ border: '1px solid var(--p-border)' }}
        >
          {props.mode === 'single' && allowClear && !query && (
            <button
              type="button"
              onClick={() => {
                props.onChange('');
                setQuery('');
                setOpen(false);
              }}
              className="list-row w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left text-sm p-muted cursor-pointer"
            >
              <span>{clearLabel}</span>
              {!props.value && <Check size={15} weight="bold" style={{ color: 'var(--p-brand-text)' }} />}
            </button>
          )}

          {filtered.length === 0 ? (
            <div className="px-3.5 py-5 text-center text-xs p-muted">{emptyText}</div>
          ) : (
            filtered.slice(0, 60).map((opt) => {
              const isSelected =
                props.mode === 'single'
                  ? props.value === opt.value
                  : props.values.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleSelectOption(opt)}
                  className={`${opt.divClass || ''} list-row w-full px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left cursor-pointer`}
                  style={isSelected ? { background: 'var(--p-brand-soft)' } : undefined}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    {opt.avatarText && (
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 ${
                          opt.divClass ? 'd-avatar' : 'p-subtle'
                        }`}
                      >
                        {opt.avatarText}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold leading-snug clamp-1">{opt.label}</div>
                      {opt.subtitle && (
                        <div className="text-xs p-muted leading-tight clamp-1">{opt.subtitle}</div>
                      )}
                    </div>
                  </div>
                  {isSelected && (
                    <Check
                      size={16}
                      weight="bold"
                      style={{ color: 'var(--p-brand-text)' }}
                      className="shrink-0"
                    />
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
