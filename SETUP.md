# Moving to Supabase and putting Today on your phone

Run these from this folder (`taskmanager-supabase`). Never paste passwords into a chat.

## 1. Supabase

1. Create a project at supabase.com. Pick a region near you (Mumbai for India) and save the database password.
2. Press **Connect** and note two strings: **Session pooler** (port 5432, for the Mac) and
   **Transaction pooler** (port 6543, for Vercel).
3. In the database settings, under SSL Configuration, download the certificate.

## 2. Copy your data

Quit the Mac app, then:

    node scripts/migrate-mysql-to-supabase.mjs

It asks for the Session pooler string and the certificate path. It only reads MySQL, and copies
everything or nothing.

## 3. Run the Mac app on Supabase

    npm run dev

Look through your tasks, learning and journal before relying on it.

## 4. Vercel

    cd web
    npx vercel link
    npx vercel env add DATABASE_URL production      # Transaction pooler string, password filled in
    npx vercel env add DATABASE_CA production < /path/to/certificate.crt
    npx vercel env add APP_PASSWORD production      # 12 characters or more
    openssl rand -base64 48 | npx vercel env add SESSION_SECRET production
    npx vercel --prod

`APP_TIMEZONE` defaults to `Asia/Kolkata`.

On your phone, open the address Vercel prints, sign in, and use "Add to Home Screen".

## Backups

Don't count on Supabase's free plan for backups. Make your own now and then:

    node scripts/backup.mjs

To load one into an empty database (with the app closed):

    node scripts/backup.mjs restore ~/MyTasks-backups/<file>.json

## Going back

Setup leaves your MySQL database and the old app folder as they are. Run `npm run dev` in
`taskmanager`. Anything added after the switch exists only in Supabase.
