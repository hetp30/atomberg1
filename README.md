# AtomCare Live | AtomQuest Hackathon 1.0 Finale

AtomCare Live is a browser-first video support platform for customer service teams. Agents create secure support sessions, customers join through a protected invite link, both sides can use video/audio and in-call chat, and the session remains reviewable through history and operations dashboards.

GitHub repository:

```text
https://github.com/hetp30/atomberg1
```

## Demo Credentials

Password for all demo accounts: `password123`

| Role | Email |
|---|---|
| Agent | `agent@test.com` |
| Admin | `admin@test.com` |
| QA Agent | `qa@test.com` |

After first deploy or local setup, open `/login` and click **Initialize Demo Database**.

## Implemented Finale Flow

- Agent login and command center.
- Secure session creation with customer/product/issue context.
- Customer invite link: `/invite/[token]`.
- Browser call room with camera/microphone controls.
- WebRTC offer/answer/ICE signaling through application API routes.
- Persisted in-call chat.
- Participant join events and session lifecycle audit events.
- Recording status control with local downloadable browser recording for demo.
- Session history and live operations dashboards.
- Role-based access for agent/admin actions.

## Local Setup

```bash
npm install
npx prisma db push
npm run build
npm start
```

Local URL:

```text
http://localhost:3000
```

This workspace is configured for local port `4000` in `.env`, so you can also run:

```bash
npx next dev -p 4000
```

Then open:

```text
http://localhost:4000/login
```

## Deployment URL for Submission

Deploy the `portal` folder to Vercel or another Node-compatible host, then submit the deployed URL:

```text
https://your-atomcare-live-project.vercel.app
```

Recommended Vercel environment variables:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE?sslmode=require"
NEXTAUTH_SECRET="replace-with-a-long-random-secret"
NEXTAUTH_URL="https://your-atomcare-live-project.vercel.app"
```

Use a hosted Postgres database for Vercel. SQLite is not reliable on Vercel serverless functions because the deployed filesystem is not a normal writable app database. The project is configured for PostgreSQL and the `vercel-build` script runs `prisma db push && next build` so tables are created during deployment.

Fastest database options:

1. In Vercel, open the project.
2. Go to **Storage**.
3. Add **Postgres** or connect a Neon/Supabase Postgres database.
4. Copy the production connection string into `DATABASE_URL`.
5. Redeploy from the latest `main` branch.

## Judge Demo Script

1. Open the deployed `/login`.
2. Click **Initialize Demo Database**.
3. Quick-login as `Agent`.
4. Click **Quick demo call** or **Create Session**.
5. Copy the customer invite link.
6. Open the invite in another browser/incognito window.
7. Allow camera and microphone permissions on both sides.
8. Send chat messages both ways.
9. Toggle mic/camera, test recording status, and end the session.
10. Open **Session History** and **Live Operations** to show auditability.

## Architecture Notes

The MVP uses the application server for session management, invite validation, chat persistence, lifecycle events, and WebRTC signaling. Media is negotiated with WebRTC in-browser for demo practicality. The production architecture is prepared for replacing peer media with a self-hosted SFU such as mediasoup plus TURN, while keeping the same session, invite, chat, audit, and dashboard layers.

## Known Demo Limitations

- Browser camera/microphone permissions are required.
- Local recording captures the browser stream for demo download; production recording should be moved to the SFU/media-worker layer.
- A true production deployment should use Postgres, durable object storage, TURN credentials, HTTPS, and a self-hosted SFU media server.
