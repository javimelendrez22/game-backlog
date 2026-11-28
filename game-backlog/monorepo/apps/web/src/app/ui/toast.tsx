import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from 'react';
import type { GameStatus } from '@org/contracts';
import { useToastState, type ActiveToast, type ToastData } from './toast-state';

// Toast banners from the "Toasts" artboard: drop in from the top, successes
// clear themselves, errors shake and stay until dismissed.

const ERROR_COLOR = 'var(--color-toast-error)';

export const gameAddedToast = (title: string): ToastData => ({
  kind: 'success',
  color: 'var(--color-accent)',
  kicker: '+1 Library',
  title: 'Game added',
  detail: `${title} is on your shelf.`,
});

export const gameAddFailedToast = (detail: string): ToastData => ({
  kind: 'error',
  color: ERROR_COLOR,
  kicker: 'Error',
  title: 'Couldn’t add game',
  detail,
});

export const gameDeletedToast = (title: string): ToastData => ({
  kind: 'success',
  color: 'var(--color-status-backlog)',
  kicker: '-1 Backlog',
  title: 'Game deleted',
  detail: `${title} was removed from your backlog.`,
});

export const gameDeleteFailedToast = (title: string): ToastData => ({
  kind: 'error',
  color: ERROR_COLOR,
  kicker: 'Error',
  title: 'Couldn’t delete game',
  detail: `${title} is still in your backlog. Try again in a moment.`,
});

const STATUS_TOASTS: Record<
  GameStatus,
  (title: string) => Pick<ToastData, 'kicker' | 'title' | 'detail'>
> = {
  playing: (t) => ({
    kicker: 'New quest',
    title: 'Now playing',
    detail: `${t} is in progress. Good luck out there.`,
  }),
  completed: (t) => ({
    kicker: 'Victory',
    title: 'Game cleared!',
    detail: `You finished ${t}.`,
  }),
  wishlist: (t) => ({
    kicker: 'Wanted',
    title: 'Added to wishlist',
    detail: `${t} is on your wishlist.`,
  }),
  backlog: (t) => ({
    kicker: 'Collection',
    title: 'Moved to backlog',
    detail: `${t} is back on your shelf.`,
  }),
  dropped: (t) => ({
    kicker: 'Shelved',
    title: 'Dropped',
    detail: `${t} is set aside for now.`,
  }),
};

export const statusChangedToast = (
  title: string,
  status: GameStatus,
): ToastData => ({
  kind: 'success',
  color: `var(--color-status-${status})`,
  ...STATUS_TOASTS[status](title),
});

export const gameUpdateFailedToast = (): ToastData => ({
  kind: 'error',
  color: ERROR_COLOR,
  kicker: 'Error',
  title: 'Couldn’t save changes',
  detail: 'Your update wasn’t saved. Check your connection and try again.',
});

type ShowToast = (toast: ToastData) => void;

const ToastContext = createContext<ShowToast>(() => undefined);

/** Returns `show(toast)`. Outside a ToastProvider it does nothing. */
export function useToast(): ShowToast {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const { toast, leaving, show, hide } = useToastState();
  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && (
        <ToastBanner
          key={toast.id}
          toast={toast}
          leaving={leaving}
          onDismiss={hide}
        />
      )}
    </ToastContext.Provider>
  );
}

function CheckIcon() {
  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 9 9"
      fill="currentColor"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path d="M7 1h2v2H7zM6 3h2v1H6zM5 4h2v1H5zM4 5h2v1H4zM0 4h2v1H0zM1 5h2v1H1zM2 6h3v1H2zM3 7h1v1H3z" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 9 9"
      fill="currentColor"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path d="M3 0h3v5H3zM3 6h3v3H3z" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 10 10"
      fill="currentColor"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path d="M1 1h2v2H1zM3 3h2v2H3zM5 5h2v2H5zM7 7h2v2H7zM7 1h2v2H7zM5 3h2v2H5zM3 5h2v2H3zM1 7h2v2H1z" />
    </svg>
  );
}

function ToastBanner({
  toast,
  leaving,
  onDismiss,
}: {
  toast: ActiveToast;
  leaving: boolean;
  onDismiss: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const err = toast.kind === 'error';

  // A manual popover sits in the top layer, so the banner paints above an
  // open modal <dialog> (the delete confirmation) instead of behind its backdrop.
  useLayoutEffect(() => {
    const el = ref.current;
    if (
      el &&
      typeof el.showPopover === 'function' &&
      !el.matches(':popover-open')
    ) {
      el.showPopover();
    }
  }, []);

  const motion = leaving ? 'ps-out' : err ? 'ps-err' : 'ps-in';

  return (
    <div
      ref={ref}
      popover="manual"
      className="pointer-events-none fixed inset-x-0 top-6 bottom-auto z-50 m-0 flex w-auto justify-center overflow-visible border-0 bg-transparent px-4 py-0 text-ink"
    >
      <div
        role={err ? 'alert' : 'status'}
        aria-live={err ? 'assertive' : 'polite'}
        className={`${motion} pointer-events-auto relative flex w-full max-w-[580px] items-stretch overflow-hidden rounded-md border bg-surface-sunken font-sans shadow-[0_18px_48px_rgba(0,0,0,0.55)] ${
          err ? 'border-danger-border' : 'border-border'
        }`}
      >
        <div
          aria-hidden="true"
          className="box-border flex w-[84px] flex-none items-center justify-center pr-3 text-on-accent [clip-path:polygon(0_0,100%_0,80%_100%,0_100%)]"
          style={{ background: toast.color }}
        >
          {err ? <AlertIcon /> : <CheckIcon />}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-[3px] pt-3.5 pr-2 pb-[18px] pl-1.5">
          <span
            className="text-xs font-semibold uppercase tracking-[0.14em]"
            style={{ color: toast.color }}
          >
            {toast.kicker}
          </span>
          <span className="ps-title font-display text-[30px] font-bold uppercase leading-none tracking-[0.02em]">
            {toast.title}
          </span>
          <span className="text-sm leading-[1.4] text-ink-soft">
            {toast.detail}
          </span>
        </div>
        <div className="flex flex-none items-center gap-1 pr-2.5 pb-1">
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss"
            className="inline-flex size-10 items-center justify-center rounded-lg border-0 bg-transparent text-ink-muted hover:text-ink"
          >
            <CloseIcon />
          </button>
        </div>
        <span
          aria-hidden="true"
          className="ps-shine pointer-events-none absolute inset-0"
        />
        {!err && (
          <span
            aria-hidden="true"
            className="ps-drain absolute inset-x-0 bottom-0 h-1"
            style={{ background: toast.color }}
          />
        )}
      </div>
    </div>
  );
}
