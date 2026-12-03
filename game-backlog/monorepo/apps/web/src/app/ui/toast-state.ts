import { useState, useRef, useEffect, useCallback } from 'react';

export type ToastKind = 'success' | 'error';

/** Which pixel icon the banner's slab shows. */
export type ToastIcon =
  | 'add'
  | 'delete'
  | 'backlog'
  | 'playing'
  | 'completed'
  | 'wishlist'
  | 'dropped'
  | 'rating'
  | 'hours'
  | 'error';

/** What a caller passes to `show`. */
export interface ToastData {
  kind: ToastKind;
  icon: ToastIcon;
  /** Slab, kicker and drain-bar color (any CSS color). */
  color: string;
  kicker: string;
  title: string;
  detail: string;
}

/** The toast on screen. A fresh `id` per `show` remounts the banner so it re-animates. */
export interface ActiveToast extends ToastData {
  id: number;
}

/** How long a success toast stays before it starts leaving. */
export const SUCCESS_MS = 3600;
/** Length of the leave animation (`.ps-out`). */
export const LEAVE_MS = 260;

export interface ToastState {
  toast: ActiveToast | null;
  /** True while the leave animation plays, before `toast` goes back to null. */
  leaving: boolean;
  show: (toast: ToastData) => void;
  hide: () => void;
}

/**
 * Lifecycle of the single on-screen toast.
 *
 * - `show` replaces any current toast (new `id`) and cancels pending timers.
 * - A success calls `hide` after SUCCESS_MS; an error stays until `hide`.
 * - `hide` sets `leaving`, then clears `toast` after LEAVE_MS.
 * - All timers are cleared on unmount.
 *
 * TODO(you): implement — this stub never shows anything.
 */
export function useToastState(): ToastState {
  const [toast, setToast] = useState<ActiveToast | null>(null);
  const [leaving, setLeaving] = useState(false);
  const timerId = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (timerId.current !== null) {
        clearTimeout(timerId.current);
      }
    };
  }, []);
  const show = useCallback((toastData: ToastData) => {
    setToast({ ...toastData, id: Date.now() });
    setLeaving(false);
    if (timerId.current !== null) {
      clearTimeout(timerId.current);
    }
    if (toastData.kind === 'success') {
      timerId.current = window.setTimeout(() => {
        setLeaving(true);
        timerId.current = window.setTimeout(() => {
          setToast(null);
          setLeaving(false);
        }, LEAVE_MS);
      }, SUCCESS_MS);
    }
  }, []);
  const hide = useCallback(() => {
    setLeaving(true);
    if (timerId.current !== null) {
      clearTimeout(timerId.current);
    }
    timerId.current = window.setTimeout(() => {
      setToast(null);
      setLeaving(false);
    }, LEAVE_MS);
  }, []);
  return {
    toast,
    leaving,
    show,
    hide,
  };
}
