# Arty Mobile

The iOS and Android app for Arty, built with Expo (SDK 58) and Expo Router. The first version signs in, lists tickets and shows a ticket's details, all kept current in real time. What was last seen stays on the device, so the app opens with it at once and refreshes in the background.

It lives in the same repository as the web app but installs on its own (its own `pnpm-workspace.yaml` and lockfile), so web deploys never install React Native. It reads data from the web app's `/api` routes, authenticated with a Bearer token (see `server/middleware/bearer-auth.ts`), and listens to the same Supabase Realtime events as the web. Types, labels and the mention pattern come from `shared/`, which Metro watches (see `metro.config.js`).

## Run

1. Install in this folder: `cd mobile && pnpm install`
2. Copy `.env.example` to `.env` and fill in the Supabase values (the same public ones the web app uses).
3. Start the web app for the API: `pnpm dev` in the root (the iOS simulator reaches it on `localhost`).
4. Build and open the development app: `npx expo run:ios` (or `run:android`). Later runs only need `npx expo start`.

SDK 58 runs in a development build, not Expo Go. `ios/` and `android/` are generated; configure native behavior in `app.json`.

## Layout

```
src/app/        screens and routes (Expo Router); (app)/ holds the signed-in screens
src/features/   one folder per feature: API calls, query hooks, realtime, components
src/ui/         generic pieces: avatar, inset grouped list, markdown, empty and error states
src/lib/        env, Supabase client, API client, query client, theme, dates
```

Screens use hooks, hooks use the feature's API functions, and those use `src/lib`. Colors are system colors (`src/lib/theme.ts`), so light and dark mode follow the device. Before declaring a change done: `npx tsc --noEmit` and `npx expo lint`.
