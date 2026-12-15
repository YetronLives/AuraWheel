import * as Linking from 'expo-linking';
import type { LinkingOptions } from '@react-navigation/native';

import type { RootStackParamList } from './types';

// campaura://events, campaura://groups, ... Screens only exist once the user is
// signed in and onboarded, so links opened before that land on the current screen.
export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: [Linking.createURL('/'), 'campaura://'],
  // Email confirmation and password reset links are handled by useAuthBootstrap.
  filter: (url) => !/\/auth\//.test(url.split(/[?#]/)[0]),
  config: {
    screens: {
      MainTabs: {
        screens: {
          Home: 'home',
          Community: 'community',
          Wellbeing: 'wellbeing',
          Resources: 'resources',
        },
      },
      Events: 'events',
      StudyBuddies: 'groups',
      Schedule: 'schedule',
      CampusMap: 'map',
      EmotionWheel: 'check-in',
      PrivacyData: 'privacy',
      Profile: 'profile',
    },
  },
};
