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

Then apply the incremental migrations in this order:

1. `supabase/migrations/add_paddle_billing.sql`
2. `supabase/migrations/add_ticket_unread.sql`
3. `supabase/migrations/improve_ticket_search.sql`
4. `supabase/migrations/deactivate_org_user.sql`

After applying all migrations to your Supabase project, regenerate the database types.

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

The web application can be deployed to Cloudflare Workers with NuxtHub.

Current deployment assumptions for this repository:

- Runtime and deploy target: Cloudflare Workers
- Deploy flow: Workers Builds
- Environments: `preview` and `production`
- Data, auth, storage, and realtime: a single Supabase project shared by both environments for now
- Application cache: NuxtHub cache backed by Cloudflare KV

### Cloudflare setup

1. Create a Cloudflare Worker project and connect this repository through Workers Builds.
2. Configure a production branch in Cloudflare.
3. Enable preview builds for non-production branches.
4. Create two KV namespaces:
   - one for `production`
   - one for `preview`
5. In the Cloudflare Worker settings, add a KV binding named `CACHE` for each environment:
   - `production` -> production KV namespace
   - `preview` -> preview KV namespace

NuxtHub is configured to use the `CACHE` binding through `hub.cache` in [nuxt.config.ts](./nuxt.config.ts).

### Cloudflare environment variables

Set the following variables in both `preview` and `production` environments:

- `SUPABASE_URL`
- `SUPABASE_KEY`
- `SUPABASE_SECRET_KEY`
- `OPENAI_API_KEY`
- `OPENAI_MODEL`
- `RESEND_API_KEY`
- `MAIL_FROM`
- `APP_URL`
- `GITHUB_TOKEN`
- `GITHUB_REPO`

Recommended values:

- `APP_URL` in `production`: the assigned `*.workers.dev` production URL
- `APP_URL` in `preview`: the preview Worker URL for that environment

### Important notes

- `preview` and `production` currently share the same Supabase project. Preview data and realtime activity can therefore affect production data.
- The first cache usage in this repository is the GitHub releases endpoint. Realtime, auth-sensitive, or user-specific data should not be cached until those flows are reviewed separately.
- The root `wrangler.jsonc` keeps the Worker name, compatibility date, preview URL behavior, and `CACHE` KV binding in source control. Keep environment-specific secrets in Cloudflare, not in the repository.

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
- Chat notifications can be forwarded to the operating system notification center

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
- update the version number
- build desktop packages
- create the git commit and tag
- generate the GitHub release content
- upload build outputs as release assets

This flow requires at least the following values:

- `GITHUB_TOKEN`
- `GITHUB_REPO`

## SF Symbols Icon Generation

SF Symbols icons used by the project are generated from `scripts/sf-symbols.txt` and `scripts/sf-symbols-bold.txt`.

To add a new icon:

- write the SF Symbol name into the list for the weight used by the UI
- run the command below
- icons will be generated automatically under `public/icons`

```bash
pnpm generate:sf
```

## Desktop App Icons

Electron Builder desktop icons live under `build/`:

- `build/icon.icns` for macOS
- `build/icon.ico` for Windows
- `build/icon.png` as the shared 512x512 source icon

This matches the Electron Builder icon guide and ensures the desktop builds use native app icons.

## Email Notifications

The system can send emails for the following events:

- when a ticket is created
- when a comment is added to a ticket
- when the ticket status changes
- when the ticket priority changes
- when the ticket assignee changes

Recipient lists are calculated based on team and supervisor relationships. The user who triggered the event is removed from the recipient list, and duplicate email addresses are deduplicated before sending.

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
