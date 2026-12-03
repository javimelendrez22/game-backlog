import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { Game } from '@org/contracts';
import { metaLine, platformLine, ratingTier } from '../../lib/game-display';
import { GameCover } from '../../ui/GameCover';
import { StatusBadge } from '../../ui/StatusBadge';

const cardBase =
  'rounded-2xl border bg-surface text-ink no-underline hover:text-ink';
const cardClass = `${cardBase} border-border transition-colors hover:border-border-strong`;

/** Card in the "Your games" grid: border and hover glow follow the rating tier. */
export function GameCard({ game }: { game: Game }) {
  const tier = game.rating != null ? ratingTier(game.rating) : null;
  // .tier-card in styles.css reads these: --glow on hover, --edge at rest.
  const tierStyle = {
    '--glow': tier?.color ?? 'var(--color-border-strong)',
    '--edge': tier
      ? `color-mix(in srgb, ${tier.color} 35%, var(--color-border))`
      : 'var(--color-border)',
  } as CSSProperties;
  return (
    <Link
      to={`/games/${game.id}`}
      data-tier={tier?.id ?? 'none'}
      style={tierStyle}
      className={`tier-card flex flex-col gap-3 px-2.5 pt-2.5 pb-3.5 ${cardBase}`}
    >
      <div className="tier-cover rounded-[11px]">
        <GameCover game={game} />
      </div>
      <div className="flex flex-col gap-0.5 px-1">
        <span className="text-[15px] font-semibold">{game.title}</span>
        <span className="text-[13px] text-ink-muted">{platformLine(game)}</span>
      </div>
      <div className="mt-auto flex items-center justify-between gap-2 px-1 text-[13px]">
        <StatusBadge status={game.status} />
        <span className="text-ink-muted">{metaLine(game)}</span>
      </div>
    </Link>
  );
}

/** Wide card for the "Now playing" row. `progress` is 0–1 relative to the most-played game. */
export function NowPlayingCard({
  game,
  progress,
}: {
  game: Game;
  progress: number;
}) {
  const subtitle = [platformLine(game), game.genres[0]]
    .filter(Boolean)
    .join(' · ');
  return (
    <Link to={`/games/${game.id}`} className={`flex gap-4 p-3.5 ${cardClass}`}>
      <div className="w-[76px] flex-none">
        <GameCover game={game} size="sm" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <span className="text-base font-semibold">{game.title}</span>
          <span className="text-[13px] text-ink-muted">{subtitle}</span>
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] text-ink-muted">{metaLine(game)}</span>
          <div
            aria-hidden="true"
            className="h-1.5 overflow-hidden rounded-[3px] bg-border"
          >
            <div
              className="h-1.5 rounded-[3px] bg-accent"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
        </div>
      </div>
    </Link>
  );
}

export function GameCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex animate-pulse flex-col gap-3 rounded-2xl border border-border bg-surface px-2.5 pt-2.5 pb-3.5"
    >
      <div className="aspect-[3/4] rounded-[11px] bg-nav-selected" />
      <div className="mx-1 h-4 w-3/4 rounded bg-nav-selected" />
      <div className="mx-1 h-3 w-1/2 rounded bg-nav-selected" />
    </div>
  );
}
