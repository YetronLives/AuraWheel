import { getStateFromPath } from '@react-navigation/native';

import { linking } from '../navigation/linking';

jest.mock('expo-linking', () => ({
  createURL: (path: string) => `campaura://${path.replace(/^\//, '')}`,
}));

describe('deep links', () => {
  const filter = linking.filter!;

  it('leaves auth links to the auth handler', () => {
    expect(filter('campaura://auth/confirmed#access_token=x&refresh_token=y')).toBe(false);
    expect(filter('campaura://auth/reset-password?code=abc')).toBe(false);
    expect(filter('exp://192.168.1.10:8081/--/auth/confirmed?code=abc')).toBe(false);
  });

  it('lets other app links through', () => {
    expect(filter('campaura://events')).toBe(true);
    expect(filter('campaura://groups')).toBe(true);
  });

  it('opens the matching screen', () => {
    expect(getStateFromPath('events', linking.config)?.routes[0].name).toBe('Events');
    expect(getStateFromPath('groups', linking.config)?.routes[0].name).toBe('StudyBuddies');
    expect(getStateFromPath('community', linking.config)?.routes[0]).toMatchObject({
      name: 'MainTabs',
      state: { routes: [{ name: 'Community' }] },
    });
  });
});
