# Security Bot On Vercel

The autonomous security bot now runs as a Vercel serverless function on:

- `GET /api/security-bot`

And it is scheduled by Vercel Cron every 5 minutes through `vercel.json`.

## What was moved

- The original Python demo was translated into a Vercel-friendly TypeScript implementation inside `api/security-bot-lib.ts`.
- The execution entrypoint is `api/security-bot.ts`.
- Logs are written to Vercel function logs with the prefix `security-bot-report`.

## Recommended environment variable

Add this in Vercel:

- `CRON_SECRET`

When `CRON_SECRET` exists, the endpoint accepts only:

```text
Authorization: Bearer <CRON_SECRET>
```

This works well with Vercel Cron.

## How to verify in Vercel

1. Open the project in Vercel.
2. Go to `Settings` -> `Environment Variables`.
3. Add `CRON_SECRET`.
4. Redeploy the project.
5. Open `Functions` or `Logs`.
6. Call `/api/security-bot` manually with the bearer token, or wait 5 minutes for Cron.
7. In logs, look for `security-bot-report`.

## Where the code is in Vercel

Vercel is not a code editor. It shows deployments and links to the repository.

From your project screen:

1. Click the `Repository` button at the top right.
2. That opens the connected Git repository.
3. In the repo, the relevant files are:
   - `crm-app/api/security-bot.ts`
   - `crm-app/api/security-bot-lib.ts`
   - `crm-app/vercel.json`

## Manual test URL

If your production domain is:

```text
https://your-project.vercel.app
```

Then the bot endpoint is:

```text
https://your-project.vercel.app/api/security-bot
```
