import { statusChangedToast } from './toast';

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
