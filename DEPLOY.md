# Deploying TrustHire

TrustHire is a full-stack app (Vite/React client + Express API + Gemini), so it needs a
Node.js host that runs the server. Static hosts (Netlify/Vercel/GitHub Pages) can serve the
built UI but cannot run `/api/*` routes.

## Requirements

- Node.js 20+ (tested on 24)
- `GEMINI_API_KEY` server-side secret (never in the client bundle)
- `PORT` from the platform (default 3000 locally)

## Deploy

1. Build: `npm ci && npm run build`
2. Start: `npm start` (runs `node dist/server.js`)
3. Set `GEMINI_API_KEY` and `NODE_ENV=production` in the platform's environment settings.
4. Health check: `GET /api/health` should return `{"ok":true}`.

Good fits: Render, Railway, Fly.io, Google Cloud Run, or a small VPS with a process manager.
If you must use Vercel/Netlify, the API needs a serverless adapter; the current Express app
expects a persistent Node process.

## Docker

```bash
docker build -t trusthire .
docker run -p 3000:3000 -e GEMINI_API_KEY=your_key trusthire
```