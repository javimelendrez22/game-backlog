import { useId } from 'react';
import type { Game, GameStatus } from '@org/contracts';
import { useUpdateGame } from '../../api/games';
import { STATUS_META, STATUSES } from '../../lib/game-display';
import { SegmentedControl } from '../../ui/SegmentedControl';
import { StatusDot } from '../../ui/StatusBadge';
import {
  gameUpdateFailedToast,
  statusChangedToast,
  useToast,
} from '../../ui/toast';

const OPTIONS = STATUSES.map((status) => ({
  value: status,
  label: (
    <>
      <StatusDot status={status} />
      {STATUS_META[status].label}
    </>
  ),
}));

/** "Status" pill group on the game details page; a pick saves right away. */
export function StatusPicker({
  game,
}: {
  game: Pick<Game, 'id' | 'title' | 'status' | 'hoursPlayed'>;
}) {
  const labelId = useId();
  const update = useUpdateGame(game.id);
  const showToast = useToast();

  const pick = (status: GameStatus) => {
    if (status === game.status) return;
    update.mutate(
      { status },
      {
        onSuccess: () =>
          showToast(statusChangedToast(game.title, status, game.hoursPlayed)),
        onError: () => showToast(gameUpdateFailedToast()),
      },
    );
  };

  return (
    <div className="flex flex-col gap-2.5">
      <span
        id={labelId}
        className="text-[13px] font-semibold uppercase tracking-[0.08em] text-ink-muted"
      >
        Status
      </span>
      <SegmentedControl
        labelledBy={labelId}
        size="lg"
        options={OPTIONS}
        value={game.status}
        onChange={pick}
      />
    </div>
  );
}
