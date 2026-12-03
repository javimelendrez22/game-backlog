import { useEffect, useRef, useState } from 'react';
import {
  LIBRARY_SORTS,
  librarySortOption,
  type LibrarySort,
} from '../../lib/library-sort';
import { CheckIcon, ChevronDownIcon } from '../../ui/icons';

/** "Sort by" dropdown from the "Library" artboard. */
export function SortMenu({
  value,
  onChange,
}: {
  value: LibrarySort;
  onChange: (value: LibrarySort) => void;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const current = librarySortOption(value);

  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };

  // Escape closes the menu wherever focus is while it's open.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <div className="flex items-center gap-2.5">
      <span
        id="sort-label"
        className="text-[13px] font-semibold uppercase tracking-[0.08em] text-ink-muted"
      >
        Sort by
      </span>
      <div className="relative">
        <button
          ref={trigger}
          type="button"
          aria-haspopup="true"
          aria-expanded={open}
          aria-labelledby="sort-label sort-current"
          onClick={() => setOpen((o) => !o)}
          className={`inline-flex min-h-11 min-w-[210px] items-center justify-between gap-3 rounded-xl border bg-surface px-3.5 text-sm font-medium text-ink transition-colors ${
            open ? 'border-accent' : 'border-border hover:border-border-strong'
          }`}
        >
          <span id="sort-current">{current.label}</span>
          <ChevronDownIcon
            className={`text-ink-muted transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </button>

        {open && (
          <>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Close sort menu"
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-20 cursor-default border-0 bg-transparent p-0"
            />
            <ul
              aria-label="Sort options"
              className="absolute right-0 top-[calc(100%+6px)] z-[21] m-0 flex min-w-[240px] list-none flex-col gap-0.5 rounded-xl border border-border-strong bg-surface p-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.5)]"
            >
              {LIBRARY_SORTS.map((o) => {
                const on = o.id === value;
                return (
                  <li key={o.id} className="m-0">
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        onChange(o.id);
                        close();
                      }}
                      className={`flex min-h-10 w-full items-center justify-between gap-3 rounded-lg border-0 px-3 text-left text-sm ${
                        on
                          ? 'bg-selected font-semibold text-ink'
                          : 'bg-transparent font-medium text-ink-soft hover:bg-nav-selected hover:text-ink'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className={`size-2 ${o.swatchClass}`}
                        />
                        {o.label}
                      </span>
                      {on && <CheckIcon className="text-accent" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
