# Arty

Arty is a business application that brings internal team operations together in one place. It combines ticket management, internal messaging, personal notes, organization and team management, email notifications, and desktop distribution in a single product.

The application runs on Nuxt 4 and uses Supabase for authentication, database access, and file storage. It can run as a web app and can also be packaged as a desktop application with Electron.

## Highlights

- Ticket management: ticket creation, assignment, status tracking, priority management, comments, and timeline history
- Messaging: thread-based internal chat, participant management, and unread message tracking
- Notes: user-based personal note board
- Organization structure: organizations, users, teams, and supervisor/member relationships
- Email notifications: notifications for ticket creation, comments, status changes, priority changes, and assignment changes
- AI support: automatic title generation from ticket descriptions
- Presence data: online and last-seen status for users
- Changelog page: lists GitHub release entries inside the app
- Desktop distribution: Electron build support for macOS and Windows

## Product Modules

### 1. Ticket Management

This is the main module of Arty. Users can create tickets, assign them to users, set priorities, add descriptions, and track progress through comments and timeline events.

Related capabilities:

- Automatic ticket number generation
- Short, professional AI-generated ticket titles
- File attachments
- Status transitions: `open`, `in_progress`, `resolved`, `closed`
- Priority levels: `low`, `medium`, `high`, `urgent`
- Seen status and timeline records

### 2. Messaging

The application includes a dedicated chat area. Messages are stored in threads, and each thread tracks participants, last message time, and unread counts.

Related capabilities:

- Thread structure for direct messages or small group conversations
- Add and remove participants
- Unread counts based on last read timestamps
- Desktop notifications through Electron

### 3. Notes

Each user can create and update personal notes within their own organization. Notes are displayed in a card-based layout.

### 4. Organizations and Teams

The application is multi-user and organization-based. Every user belongs to an organization. Teams can be organized through `member` and `supervisor` relationships.

This structure is used especially to determine ticket notification recipients and access behavior.

### 5. Onboarding and Authentication

The following flows are supported through Supabase Auth:

- Email and password sign-in
- User creation on first sign-in when needed
- Magic link sign-in
- Password reset
- Organization and initial user creation during onboarding
- Adding invited users to the organization

### 6. Notification and Communication Layer

- Email delivery via Resend
- Desktop notifications via the Electron Notification API
- Changelog fetching through GitHub Releases

## Technology Stack

- Nuxt 4
- Vue 3
- TypeScript
- Tailwind CSS 4
- Nuxt UI
- Supabase
- Electron
- Resend
- OpenAI Responses API
- pnpm

## Architecture Overview

The project is organized into three main layers:

1. Client layer: Nuxt pages, components, and composables under `app/`
2. Server layer: API endpoints and business logic under `server/api/`, `server/lib/`, and `server/utils/`
3. Desktop layer: Electron entry files and packaging flow under `electron/`

Main directories:

- `app/`: UI, pages, components, and composables
- `server/api/`: application HTTP endpoints
- `server/lib/`: shared backend helpers and domain logic
- `server/utils/`: AI, mail, and schema helpers
- `electron/`: desktop bootstrap and preload layer
- `supabase/migrations/`: database schema
- `shared/types/`: shared types between client and server

## Database Domains

The main tables in the Supabase schema are:

- `organizations`
- `users`
- `teams`
- `team_assignments`
- `tickets`
- `ticket_comments`
- `ticket_events`
- `ticket_attachments`
- `ticket_comment_attachments`
- `ticket_seen`
- `chat_threads`
- `chat_participants`
- `chat_messages`
- `notes`
- `ticket_briefs`: what the AI read from each ticket for the daily brief
- `user_devices`: phones and desktop apps, one row per installation (`install_id`); phones that allowed notifications also have an Expo push token

## Requirements

- Node.js 20+
- pnpm 10+
- A Supabase project
- A Resend account for email delivery
- An OpenAI API key for AI title generation

Additionally for desktop distribution:

- Xcode command line tools are recommended for macOS builds
- Apple Developer certificates are required for signed macOS releases

## Setup

### 1. Install dependencies

```bash
pnpm install
```

### 2. Prepare environment variables

Copy the example file:

```bash
cp .env.example .env
```

Then fill in the required values in `.env`.

### 3. Apply the init migration

The project database schema lives in one first-install migration. When setting up a new Supabase project, apply this file directly instead of creating the database schema manually:

- `supabase/migrations/migrations.sql`

After applying it to your Supabase project, regenerate the database types.

### 4. Generate database types

```bash
supabase gen types typescript \
 --project-id {Project ID} \
 --schema public > shared/types/database.types.ts
```

## Environment Variables

### Required

- `NUXT_PUBLIC_SUPABASE_URL`: Supabase project URL
- `NUXT_PUBLIC_SUPABASE_KEY`: publishable key used by the client
- `NUXT_SUPABASE_SECRET_KEY`: service role key for server-side operations

### Optional by feature

- `OPENAI_API_KEY`: required for ticket title generation
- `OPENAI_MODEL`: model name to use, for example `gpt-4.1-mini`
- `RESEND_API_KEY`: required for email notifications
- `MAIL_FROM`: sender email address
- `APP_URL`: base application URL
- `GITHUB_TOKEN`: recommended for GitHub release queries and release flow
- `GITHUB_REPO`: repository name for changelog and release data, for example `owner/repo`

If AI or mail keys are not defined, those related features will not work. On ticket creation, even if AI fails, the system still generates a deterministic fallback title.

## Cloudflare Workers Deployment

The web application runs on Cloudflare Workers and deploys through Workers Builds: every push to the production branch builds and publishes `arty.so`.

### How the build is wired

- `nuxt.config.ts` uses the `cloudflare_module` Nitro preset with `nitro.cloudflare.deployConfig` and `nodeCompat` enabled. Every `nuxt build` writes `.output/server/wrangler.json` (adding `main`, `assets` and the `nodejs_compat` flags to the root `wrangler.jsonc`) and a `.wrangler/deploy/config.json` redirect, so a plain `wrangler deploy` or `wrangler dev` from the repository root uses the build output, locally and in CI alike.
- The root `wrangler.jsonc` holds what does not change per deploy: the Worker name, compatibility date, the `arty.so` custom domain, Workers Logs (`observability`) with source maps, placement next to the Supabase region (`aws:eu-west-1`) and the `CACHE` KV binding used by Nitro's cache storage.
- `keep_vars` is on: variables and secrets are managed in the Cloudflare dashboard and survive deploys.

### Workers Builds settings

- Build command: `pnpm run build`
- Deploy command: `npx wrangler deploy`
- Build variables: `NUXT_PUBLIC_SUPABASE_URL` and `NUXT_PUBLIC_SUPABASE_KEY` (read at build time)

### Worker variables and secrets

Set these on the Worker (Settings > Variables and Secrets), secrets as encrypted:

- `NUXT_SUPABASE_SECRET_KEY`
- `NUXT_APP_URL`, `NUXT_MAIL_FROM`, `NUXT_PUBLIC_INBOUND_MAIL_DOMAIN`
- `NUXT_OPENAI_API_KEY`, `NUXT_OPENAI_MODEL`
- `NUXT_RESEND_API_KEY`, `NUXT_RESEND_WEBHOOK_SECRET`
- `NUXT_GITHUB_TOKEN`, `NUXT_GITHUB_REPO`
- `NUXT_PADDLE_API_KEY`, `NUXT_PADDLE_WEBHOOK_SECRET`, `NUXT_PUBLIC_PADDLE_CLIENT_TOKEN`, `NUXT_PUBLIC_PADDLE_SANDBOX`, `NUXT_PUBLIC_PADDLE_PRICE_MONTHLY`, `NUXT_PUBLIC_PADDLE_PRICE_YEARLY`
- `NUXT_TURN_KEY_ID`, `NUXT_TURN_KEY_API_TOKEN`

### Checking a build locally

```bash
pnpm build
npx wrangler dev --env-file .env    # the built Worker in the real Workers runtime
npx wrangler deploy --dry-run       # what would be uploaded, without deploying
```

## Development

Start the web development server:

```bash
pnpm dev
```

Start the dev server with network access:

```bash
pnpm dev:network
```

The application runs on the Nuxt development server by default.

## Desktop Development

To run the app in Electron development mode:

```bash
pnpm desktop:dev
```

This flow starts the Nuxt application and then opens the Electron window.

In the desktop app:

- The window loads the hosted web app (`https://arty.so`, or `ELECTRON_START_URL` in development); no server code or `.env` secrets are bundled
- Auth deep-link support is provided through the `arty://confirm` protocol
- Chat and ticket notifications are shown in the operating system notification center while the window isn't focused; ticket notifications arrive on the private Realtime channel `notify:<user id>`. On Windows they are Arty's own toast template (`toastXml` in `electron/main.cjs`): the sender's round avatar and a reply box, which sends a message or a ticket comment without opening the window
- The daily brief notifies once a day on each device: on a weekday from 09:00, or at the first open after that, and only if something is expected of the person. Clicking it opens the brief; on macOS the count also joins the Dock badge until Arty is next in front. The same brief also goes out by email on weekdays at 08:30 Turkey time (`server/tasks/brief/email.ts`), for anyone who hasn't turned it off in the notification settings
- Calls work as in the browser; an incoming call also shows a notification while the window isn't focused. On Windows it is Windows' own call layout with "Kabul et" / "Reddet", and stays until the call is answered, turned down or given up. Screen sharing uses the macOS 15+ system picker, elsewhere Arty's own (`app/components/app/ScreenPicker.vue`)
- Screen control (Windows): someone watching a whole screen shared from the Windows app can ask to use its mouse and keyboard. The request shows on a strip of the app's own over all windows (`electron/control-strip.html`), never on the web page; once allowed there, their input arrives over the call's data channel and becomes real input through Windows' SendInput (`electron/windows-input.cjs`, via koffi). The strip's "Geri al" or Ctrl+Alt+Esc takes control back, and it also ends with the share or the call. macOS waits for a signed build, since Accessibility permission doesn't survive updates of an unsigned one. Its feature video (`public/videos/screen-control.mp4`) plays once for everyone, the first time they open Arty on the web or the desktop app, in a modal that can't be skipped (`app/components/app/ScreenControlVideo.vue`); the person's account keeps that they watched it (`user_metadata.screen_control_video_seen_at`)
- Notifications flash the taskbar button (Windows) or bounce the Dock icon once (macOS); unread messages show as a count on the taskbar button and a dot on the tray icon (Windows) or a Dock badge (macOS)
- Closing the window hides it so notifications keep coming: on macOS Arty stays in the Dock (Cmd+Q quits), on Windows in the notification area (its menu's "Çıkış" quits)
- Ctrl+Alt+Space (⌃⌥Space on macOS), or "Hızlı talep" in the Windows tray menu, opens the new ticket form in a small window over any app (`app/pages/quick-ticket.vue`). Sending hides it and a notification confirms the ticket, which a click opens in Arty. A notification introduces the shortcut once on each device, and the "+" button's tooltip and the "Yeni Talep" window show it
- On Windows, Arty starts at sign-in by default, in the notification area; turning it off in Windows' startup apps is kept, and uninstalling removes the entry (`build/installer.nsh`)
- Each installation registers itself in `user_devices` (platform, OS and app version) through `/api/me/devices`
- macOS shows notifications only for a code-signed build (`pnpm desktop:dist:mac:signed`)
- Updates come from `https://downloads.arty.so` through `electron-updater`: Windows downloads them in the background and installs one from its notification, the tray menu or at the next sign-in; macOS installs only signed updates, so until then it only notifies that a new version is out
- The packaged app is `electron/` with its own `package.json` (electron-builder's two package.json structure), so only its dependencies ship (`electron-updater`, and `koffi` with its Windows binary for screen control), not the web app's

In Supabase Auth settings, the following redirect URL must be configured:

```text
arty://confirm
```

## Build and Distribution

### Web build

```bash
pnpm build
```

### Static generate

```bash
pnpm generate
```

### Desktop build

Build commands:

- `pnpm desktop:build`: unpacked desktop build
- `pnpm desktop:dist`: default desktop distribution build
- `pnpm desktop:dist:mac`: macOS Apple Silicon DMG
- `pnpm desktop:dist:mac:signed`: signed macOS Apple Silicon build
- `pnpm desktop:dist:mac:universal`: macOS universal DMG
- `pnpm desktop:dist:mac:universal:signed`: signed macOS universal build
- `pnpm desktop:dist:win`: Windows x64 NSIS build

Outputs are generated under `dist-electron/` by default.

## Release Flow

For the full release flow:

```bash
pnpm release
```

This command will:

- format the source code
- update the version number (in `package.json` and the packaged app's `electron/package.json`)
- build desktop packages
- create the git commit and tag
- upload the installers and their `latest.yml` / `latest-mac.yml` to the `arty-downloads` R2 bucket, served at `https://downloads.arty.so`
- generate the GitHub release notes (for the changelog page; installers are not attached)

This flow requires at least the following values:

- `GITHUB_TOKEN`
- `GITHUB_REPO`
- `wrangler` signed in to the Cloudflare account that owns the R2 bucket

The landing page's `/downloads/win` and `/downloads/mac` redirect to the installer named in the current `latest*.yml`, and the desktop app reads the same files to update itself.

## SF Symbols Icon Generation

SF Symbols icons used by the project are generated from `scripts/sf-symbols.txt` (medium), `scripts/sf-symbols-semibold.txt` and `scripts/sf-symbols-bold.txt`. `public/icons/knot-semibold.svg`, the daily brief's knot, is drawn by hand and isn't in any list.

To add a new icon:

- write the SF Symbol name into the list for the weight used by the UI
- run the command below
- icons will be generated automatically under `public/icons`

```bash
pnpm generate:sf
```

## Desktop App Icons

Electron Builder desktop icons live under `build/`:

- `build/arty.icon` for macOS (Icon Composer; electron-builder compiles Liquid Glass + legacy icns from it)
- `build/icon.ico` for Windows
- `build/icon.png` as the 1024x1024 window icon

Design sources live under `public/brand/` (`arty.icon`, `icon.png`, `foreground.png`, `background.png`); web, desktop and mobile icons are all generated from these.

This matches the Electron Builder icon guide and ensures the desktop builds use native app icons.

## Email Notifications

The system can send emails for the following events:

- when a ticket is created
- when a comment is added to a ticket
- when the ticket status changes
- when the ticket priority changes
- when the ticket assignee changes
- when someone is mentioned in a ticket or comment
- on weekday mornings, the daily brief for anyone with something waiting on them

Recipient lists are calculated based on team and supervisor relationships. The user who triggered the event is removed from the recipient list, and duplicate email addresses are deduplicated before sending.

Every email shares one layout, `server/lib/mail.ts`, with its logo and Inter files under `public/mail`. Supabase's auth emails come from the same layout: `pnpm generate:mail` writes them to `supabase/templates`, and each is pasted into the Supabase dashboard with the subject noted in `scripts/mail-templates.ts`.

## AI Usage

The OpenAI integration is used to generate ticket titles. The system attempts to produce a short, clean title in the same language as the ticket description.

If generation fails:

- the workflow does not stop with an error
- a fallback title is generated from the description

## API Areas

Server endpoints are mainly grouped into these areas:

- `/api/me`: user and profile information
- `/api/onboarding`: initial setup and invitation flows
- `/api/org`: organization, team, and user management
- `/api/tickets`: ticket CRUD, comments, and attachments
- `/api/chat`: conversations, messages, and participants
- `/api/notes`: note management
- `/api/releases`: GitHub release data

## Useful Commands

```bash
pnpm install
pnpm dev
pnpm desktop:dev
pnpm build
pnpm desktop:dist:mac
pnpm desktop:dist:win
pnpm release
```

## Notes

- This repository supports both web and desktop runtime scenarios.
- Embedding server secrets into desktop builds distributed to end users is not secure. In production, these capabilities should be kept behind a remote backend.
- Repository access and release data must be configured for the GitHub changelog page.

## License

If no separate license file is defined for this project, usage terms depend on the repository owner's preference.
