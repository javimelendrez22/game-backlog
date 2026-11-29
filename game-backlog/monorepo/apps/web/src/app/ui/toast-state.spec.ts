import { act, renderHook } from '@testing-library/react';
import {
  LEAVE_MS,
  SUCCESS_MS,
  useToastState,
  type ToastData,
} from './toast-state';

const success: ToastData = {
  kind: 'success',
  icon: 'add',
  color: 'blue',
  kicker: '+1 Library',
  title: 'Game added',
  detail: 'Ashen Circuit is on your shelf.',
};

const error: ToastData = {
  kind: 'error',
  icon: 'error',
  color: 'red',
  kicker: 'Error',
  title: 'Couldn’t add game',
  detail: 'Something went wrong.',
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useToastState', () => {
  it('starts with no toast', () => {
    const { result } = renderHook(() => useToastState());
    expect(result.current.toast).toBeNull();
    expect(result.current.leaving).toBe(false);
  });

  it('shows a success toast, then leaves and clears it on its own', () => {
    const { result } = renderHook(() => useToastState());

    act(() => result.current.show(success));
    expect(result.current.toast).toMatchObject(success);
    expect(result.current.leaving).toBe(false);

    act(() => vi.advanceTimersByTime(SUCCESS_MS - 1));
    expect(result.current.leaving).toBe(false);

    act(() => vi.advanceTimersByTime(1));
    expect(result.current.leaving).toBe(true);
    expect(result.current.toast).not.toBeNull();

    act(() => vi.advanceTimersByTime(LEAVE_MS));
    expect(result.current.toast).toBeNull();
    expect(result.current.leaving).toBe(false);
  });

  it('keeps an error toast until hide is called', () => {
    const { result } = renderHook(() => useToastState());

    act(() => result.current.show(error));
    act(() => vi.advanceTimersByTime(SUCCESS_MS * 10));
    expect(result.current.toast).toMatchObject(error);
    expect(result.current.leaving).toBe(false);

    act(() => result.current.hide());
    expect(result.current.leaving).toBe(true);

    act(() => vi.advanceTimersByTime(LEAVE_MS));
    expect(result.current.toast).toBeNull();
    expect(result.current.leaving).toBe(false);
  });

  it('replaces the current toast, and the old timer does not hide the new one', () => {
    const { result } = renderHook(() => useToastState());

    act(() => result.current.show(success));
    const firstId = result.current.toast?.id;

    act(() => vi.advanceTimersByTime(SUCCESS_MS - 1000));
    act(() => result.current.show(error));
    expect(result.current.toast).toMatchObject(error);
    expect(result.current.toast?.id).not.toBe(firstId);

    // Past the first toast's deadline: the error must still be up.
    act(() => vi.advanceTimersByTime(SUCCESS_MS + LEAVE_MS));
    expect(result.current.toast).toMatchObject(error);
    expect(result.current.leaving).toBe(false);
  });

  it('cancels a leave in progress when a new toast is shown', () => {
    const { result } = renderHook(() => useToastState());

    act(() => result.current.show(error));
    act(() => result.current.hide());
    act(() => result.current.show(success));
    expect(result.current.leaving).toBe(false);

    act(() => vi.advanceTimersByTime(LEAVE_MS));
    expect(result.current.toast).toMatchObject(success);
  });

  it('leaves no pending timers after unmount', () => {
    const { result, unmount } = renderHook(() => useToastState());

    act(() => result.current.show(success));
    expect(vi.getTimerCount()).toBe(1);

    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
