import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import type { LibrarySort } from '../../lib/library-sort';
import { SortMenu } from './SortMenu';

function Harness({ onChange }: { onChange?: (v: LibrarySort) => void }) {
  const [value, setValue] = useState<LibrarySort>('recent');
  return (
    <SortMenu
      value={value}
      onChange={(v) => {
        setValue(v);
        onChange?.(v);
      }}
    />
  );
}

const trigger = () => screen.getByRole('button', { name: /sort by/i });
const menu = () => screen.queryByRole('list', { name: 'Sort options' });

describe('SortMenu', () => {
  it('shows the current sort on a closed trigger', () => {
    render(<Harness />);
    expect(trigger().textContent).toContain('Recently added');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(menu()).toBeNull();
  });

  it('opens the menu with the current option pressed', () => {
    render(<Harness />);
    fireEvent.click(trigger());

    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(
      screen
        .getByRole('button', { name: 'Recently added' })
        .getAttribute('aria-pressed'),
    ).toBe('true');
    expect(
      screen
        .getByRole('button', { name: 'Title Z–A' })
        .getAttribute('aria-pressed'),
    ).toBe('false');
  });

  it('picks an option, closes and returns focus to the trigger', () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    fireEvent.click(trigger());
    fireEvent.click(
      screen.getByRole('button', { name: 'Fewest hours played' }),
    );

    expect(onChange).toHaveBeenCalledWith('hours-asc');
    expect(menu()).toBeNull();
    expect(trigger().textContent).toContain('Fewest hours played');
    expect(document.activeElement).toBe(trigger());
  });

  it('closes on Escape', () => {
    render(<Harness />);
    fireEvent.click(trigger());
    fireEvent.keyDown(screen.getByRole('button', { name: 'Title A–Z' }), {
      key: 'Escape',
    });

    expect(menu()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('closes on a click outside', () => {
    render(<Harness />);
    fireEvent.click(trigger());
    fireEvent.click(screen.getByRole('button', { name: 'Close sort menu' }));

    expect(menu()).toBeNull();
  });
});
