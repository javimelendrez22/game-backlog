import { useId } from 'react';
import type { Game } from '@org/contracts';
import { useUpdateGame } from '../../api/games';
import { ratingTier } from '../../lib/game-display';
import {
  gameUpdateFailedToast,
  ratingSavedToast,
  useToast,
} from '../../ui/toast';

const SCALE = Array.from({ length: 10 }, (_, i) => i + 1);

const EMPTY_BG = 'var(--color-border)';

/**
 * "Your rating" card on the game details page: ten numbered buttons whose
 * colors follow the loot tier of each score. A pick saves right away.
 */
export function RatingPicker({
  game,
  className = '',
}: {
  game: Pick<Game, 'id' | 'title' | 'rating'>;
  className?: string;
}) {
  const labelId = useId();
  const update = useUpdateGame(game.id);
  const showToast = useToast();
  const { rating } = game;
  const tier = rating !== null ? ratingTier(rating) : null;

  const pick = (n: number) => {
    if (n === rating) return;
    update.mutate(
      { rating: n },
      {
        onSuccess: () => showToast(ratingSavedToast(game.title, n)),
        onError: () => showToast(gameUpdateFailedToast()),
      },
    );
  };

  return (
    <div
      className={`flex min-w-0 flex-col gap-3 rounded-[14px] border bg-surface p-[18px] transition-[border-color,box-shadow] duration-200 ${className}`}
      style={{
        borderColor: tier?.color ?? 'var(--color-border)',
        boxShadow: tier
          ? `0 0 18px 0 color-mix(in srgb, ${tier.color} 25%, transparent)`
          : 'none',
      }}
    >
      <span id={labelId} className="text-[13px] text-ink-muted">
        Your rating
      </span>
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-display text-[32px] font-semibold leading-none">
          {rating !== null ? `${rating} / 10` : 'Not rated'}
        </span>
        {tier && (
          <span
            className="inline-flex h-[26px] items-center gap-1.5 rounded-md border px-2.5 text-xs font-bold uppercase tracking-[0.08em]"
            style={{ borderColor: tier.color, color: tier.color }}
          >
            <span
              aria-hidden="true"
              className="size-[7px]"
              style={{ background: tier.color }}
            />
            {tier.name}
          </span>
        )}
      </div>
      <div
        role="group"
        aria-labelledby={labelId}
        className="grid grid-cols-10 gap-1"
      >
        {SCALE.map((n) => {
          const { name, color } = ratingTier(n);
          const on = rating !== null && n <= rating;
          return (
            <button
              key={n}
              type="button"
              aria-pressed={rating === n}
              aria-label={`Rate ${n} out of 10, ${name}`}
              onClick={() => pick(n)}
              className={`min-h-10 cursor-pointer rounded border-0 border-b-[3px] border-solid p-0 text-[13px] font-semibold transition-colors duration-150 ${
                on ? 'text-on-accent' : 'text-ink-muted'
              }`}
              style={{
                background: on ? color : EMPTY_BG,
                borderBottomColor: on
                  ? color
                  : `color-mix(in srgb, ${color} 45%, ${EMPTY_BG})`,
              }}
            >
              {n}
            </button>
          );
        })}
      </div>
    </div>
  );
}
