import type { Game } from '@org/contracts';
import { useLogHours } from '../../api/games';
import { formatHours } from '../../lib/game-display';
import {
  gameUpdateFailedToast,
  hoursLoggedToast,
  useToast,
} from '../../ui/toast';

/**
 * "Hours played" card on the game details page. "+1 h" asks the server to
 * add an hour (an untracked game starts from 0) and stays disabled until that
 * save settles, so one click is always exactly one hour. See
 * docs/hours-increment.md.
 */
export function HoursCard({
  game,
  className = '',
}: {
  game: Pick<Game, 'id' | 'title' | 'hoursPlayed'>;
  className?: string;
}) {
  const logHours = useLogHours(game.id);
  const showToast = useToast();

  const addHour = () =>
    logHours.mutate(
      { hours: 1 },
      {
        onSuccess: (saved) =>
          showToast(hoursLoggedToast(game.title, saved.hoursPlayed ?? 1)),
        onError: () => showToast(gameUpdateFailedToast()),
      },
    );

  return (
    <div
      className={`flex min-w-0 flex-col gap-3 rounded-[14px] border border-border bg-surface p-[18px] ${className}`}
    >
      <span className="text-[13px] text-ink-muted">Hours played</span>
      <span className="font-display text-[32px] font-semibold leading-none">
        {game.hoursPlayed !== null
          ? formatHours(game.hoursPlayed)
          : 'Not tracked'}
      </span>
      <div className="mt-auto flex gap-2">
        <button
          type="button"
          aria-label="Add 1 hour"
          disabled={logHours.isPending}
          onClick={addHour}
          className="inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[10px] border-0 bg-accent text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover disabled:cursor-wait disabled:opacity-60"
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="currentColor"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <path d="M5 1h2v10H5zM1 5h10v2H1z" />
          </svg>
          1 h
        </button>
      </div>
    </div>
  );
}
