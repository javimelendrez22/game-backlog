import type { ReactNode } from 'react';

export interface SegmentOption<T extends string> {
  value: T;
  label: ReactNode;
}

const SIZES = {
  md: {
    group: 'rounded-xl',
    button: 'min-h-9 rounded-[9px] px-3.5 text-sm',
  },
  // The game details status picker: bigger touch targets.
  lg: {
    group: 'self-start rounded-[14px]',
    button: 'min-h-11 rounded-[10px] px-[18px] text-[15px]',
  },
} as const;

/** The pill row from the design: a group of toggle buttons, one pressed. */
export function SegmentedControl<T extends string>({
  label,
  labelledBy,
  options,
  value,
  onChange,
  size = 'md',
}: {
  /** Accessible name for the group, when no visible label names it. */
  label?: string;
  /** Id of a visible element naming the group; wins over `label`. */
  labelledBy?: string;
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: keyof typeof SIZES;
}) {
  const s = SIZES[size];
  return (
    <div
      role="group"
      aria-label={labelledBy ? undefined : label}
      aria-labelledby={labelledBy}
      className={`flex flex-wrap gap-1.5 border border-border bg-surface p-1 ${s.group}`}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={`inline-flex items-center gap-2 font-medium transition-colors ${s.button} ${
              on
                ? 'bg-selected text-ink'
                : 'bg-transparent text-ink-muted hover:text-ink'
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
