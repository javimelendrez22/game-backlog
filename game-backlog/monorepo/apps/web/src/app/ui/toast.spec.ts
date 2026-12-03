import { hoursLoggedToast, statusChangedToast } from './toast';

describe('statusChangedToast', () => {
  it('uses the status as its icon', () => {
    expect(statusChangedToast('Ashen Circuit', 'wishlist').icon).toBe(
      'wishlist',
    );
  });

  it('says how long a finished game took when hours are known', () => {
    expect(statusChangedToast('Ashen Circuit', 'completed', 32).detail).toBe(
      'You finished Ashen Circuit in 32 h.',
    );
  });

  it('leaves the hours out when they are unknown', () => {
    expect(statusChangedToast('Ashen Circuit', 'completed', null).detail).toBe(
      'You finished Ashen Circuit.',
    );
  });
});

describe('hoursLoggedToast', () => {
  it('shows the new total with the hours icon', () => {
    const toast = hoursLoggedToast('Ashen Circuit', 33);
    expect(toast.icon).toBe('hours');
    expect(toast.title).toBe('+1 hour logged');
    expect(toast.detail).toBe('33 h total on Ashen Circuit.');
  });
});
