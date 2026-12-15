# Campaura Mobile App

Campaura (formerly AuraWheel) is a campus residence app: residents join their school and hall, connect with their RA, and get community groups, events, announcements, a campus map, their class schedule, and campus resources. Built with React Native and Expo.

## Features

- **Community**: Hall announcements, events with RSVPs, groups and group chat
- **RA connection**: Residents link to their RA, CA, or CC with a referral code
- **Campus map**: Campus places, directions, and staff-added locations
- **Class schedule**: Weekly schedule with map-linked class locations
- **Campus resources**: Help lines and offices for the resident's campus
- **Wellbeing**: Mood check-ins, calming activities, and an AI assistant
- **Staff tools**: Resident monitor, community stats, duty and rounds, concern reports, maintenance, recognition

## Tech Stack

- **Frontend**: React Native + Expo
- **Navigation**: React Navigation
- **State Management**: Zustand
- **Backend**: Supabase (PostgreSQL, Auth, Realtime)
- **AI**: OpenAI GPT-4o mini (via Supabase Edge Functions)
- **Styling**: React Native StyleSheet

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Expo CLI
- iOS Simulator (Mac) or Android Emulator
- Supabase account

### Installation

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create a `.env` file from the example:
   ```bash
   cp .env.example .env
   ```

3. Add your Supabase credentials to `.env`:
   ```
   EXPO_PUBLIC_SUPABASE_URL=your-supabase-url
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```

4. Set up the database (migrations in `supabase/migrations/` are the source of truth):
   ```bash
   supabase link --project-ref your-project-ref
   supabase db push
   ```

5. Deploy the AI Edge Function:
   ```bash
   supabase functions deploy ai-chat
   ```

6. Set OpenAI API key in Supabase:
   ```bash
   supabase secrets set OPENAI_API_KEY=your-key
   ```

### Running the App

```bash
# Start the development server
npm start

# Run on iOS
npm run ios

# Run on Android
npm run android

# Run on web
npm run web
```

## Project Structure

```
mobile/
├── src/
│   ├── components/     # Reusable UI components
│   ├── constants/      # Colors, theme, app constants
│   ├── hooks/          # Custom React hooks
│   ├── navigation/     # Navigation setup
│   ├── screens/        # Screen components
│   │   ├── admin/      # Admin screens
│   │   ├── activities/ # Wellness activity screens
│   │   ├── auth/       # Authentication screens
│   │   ├── main/       # Main app screens
│   │   ├── onboarding/ # Onboarding flow
│   │   └── social/     # Social feature screens
│   ├── services/       # API services, Supabase client
│   ├── store/          # Zustand state management
│   ├── types/          # TypeScript types
│   └── utils/          # Helper functions
├── supabase/
│   ├── config.toml     # Supabase CLI config (local dev stack)
│   ├── migrations/     # Database schema, applied in order
│   └── functions/      # Supabase Edge Functions (Deno)
└── assets/             # Images, fonts
```

## Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# TypeScript type checking
npm run lint
```

## Deployment

### Prerequisites

1. Install EAS CLI globally:
   ```bash
   npm install -g eas-cli
   ```

2. Log in to your Expo account:
   ```bash
   eas login
   ```

3. Configure your project:
   ```bash
   eas build:configure
   ```

### iOS (App Store)

1. Configure Apple Developer credentials:
   - Update `app.json` with your bundle identifier
   - Update `eas.json` with your Apple ID and team ID
   - Set up App Store Connect app ID

2. Build for production:
   ```bash
   npm run build:ios
   # Or directly: eas build --platform ios --profile production
   ```

3. Submit to App Store:
   ```bash
   npm run submit:ios
   # Or directly: eas submit --platform ios
   ```

### Android (Play Store)

1. Configure Google Play credentials:
   - Create a service account in Google Cloud Console
   - Download the JSON key and save as `google-services.json`
   - Update `eas.json` with the path to your service account key

2. Build for production:
   ```bash
   npm run build:android
   # Or directly: eas build --platform android --profile production
   ```

3. Submit to Play Store:
   ```bash
   npm run submit:android
   # Or directly: eas submit --platform android
   ```

### Build for Both Platforms

```bash
npm run build:all
# Or directly: eas build --platform all --profile production
```

### Preview/Internal Testing Builds

For testing with internal testers before production:
```bash
eas build --profile preview --platform all
```

### Development Builds

For development with Expo Dev Client:
```bash
eas build --profile development --platform ios
eas build --profile development --platform android
```

## Environment Variables

Required environment variables (set in `.env`):

```
EXPO_PUBLIC_SUPABASE_URL=your-supabase-project-url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
EXPO_PUBLIC_PROJECT_ID=your-expo-project-id
```

## Design

The app maintains the original Figma design with:
- Pink/purple/blue gradient color scheme
- Rounded cards (24px radius)
- Backdrop blur effects
- Light and dark mode support

## License

MIT
