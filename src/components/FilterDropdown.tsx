import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export interface DropdownOption {
  value: string;
  label: string;
  group?: string;
}

interface FilterDropdownProps {
  id: string;
  label: string;
  options: DropdownOption[];
  value: string;
  onChange: (value: string) => void;
  maxWidthClass?: string;
  variant?: 'pill' | 'form';
}

/** Custom combobox that opens downward, scrollable, and never escapes its container. */
export function FilterDropdown({
  id,
  label,
  options,
  value,
  onChange,
  maxWidthClass = 'max-w-[200px]',
  variant = 'pill',
}: FilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClick = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const selected = options.find((o) => o.value === value);
  const groups = Array.from(new Set(options.map((o) => o.group ?? '')));
  const isForm = variant === 'form';

  return (
    <div className={`relative ${isForm ? 'w-full min-w-0' : ''}`} ref={rootRef}>
      <button
        type="button"
        id={id}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        title={selected?.label ?? label}
        onClick={() => setOpen((prev) => !prev)}
        className={
          isForm
            ? `w-full pl-3.5 pr-9 py-2 text-sm font-medium bg-white dark:bg-slate-800 text-slate-900 dark:text-white border rounded-xl text-left cursor-pointer truncate relative transition-colors focus:outline-none ${
                open
                  ? 'border-emerald-500 ring-2 ring-emerald-500/25'
                  : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/25'
              }`
            : `w-full ${maxWidthClass} pl-3 pr-8 py-2.5 text-sm font-semibold bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-xl border text-left cursor-pointer truncate relative transition-colors focus:outline-none ${
                open
                  ? 'border-emerald-400 ring-2 ring-emerald-500/30'
                  : 'border-transparent focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/40'
              }`
        }
      >
        <span className="block truncate">{selected?.label ?? label}</span>
        <ChevronDown
          className={`w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none transition-transform ${open ? 'rotate-180 text-emerald-600 dark:text-emerald-400' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={label}
          className={`absolute left-0 right-0 mt-1.5 max-h-60 overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl py-1.5 slide-left-enter ${
            isForm ? 'z-50 w-full max-w-full' : 'z-40 min-w-full w-max max-w-[260px]'
          }`}
        >
          {groups.map((group) => {
            const groupOptions = options.filter((o) => (o.group ?? '') === group);
            return (
              <div key={group || 'default'}>
                {group && (
                  <div className="px-3.5 pt-2 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    {group}
                  </div>
                )}
                {groupOptions.map((opt) => {
                  const active = value === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={active}
                      title={opt.label}
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className={`w-full max-w-full text-left px-3.5 py-2 text-sm font-semibold truncate flex items-center justify-between gap-2 transition-colors ${
                        active
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      {active && <Check className="w-3.5 h-3.5 shrink-0 text-emerald-600" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
