# PEVG website

The website of the Private Equity & Venture Group (PEVG), a student club at Columbia University. It has a public site and an admin panel at `/admin`, where a board member can edit everything without touching code.

## Run it on your computer

You need [Node.js](https://nodejs.org) 20.9 or newer. No accounts are needed.

```bash
npm install
```

```bash
npm run dev
```

Open <http://localhost:3000>. The first run creates a file called `.env.local` with a random admin password. Open that file to read it, or to set your own, then log in at <http://localhost:3000/admin>.

Your local content and photos are kept in the `.data` folder. To start over with the placeholders, stop the site and move `.data` somewhere else. Only run one copy of the site from this folder at a time, because the local database can be opened only once.

## Settings (environment variables)

| Name | Needed | What it is |
| --- | --- | --- |
| `ADMIN_PASSWORD` | Always | The one shared password for `/admin`. |
| `SESSION_SECRET` | Always | At least 32 random characters. Signs the login cookie. |
| `DATABASE_URL` | Online | The Neon Postgres address. Leave it empty locally. |
| `BLOB_READ_WRITE_TOKEN` | Optional | Access to Vercel Blob. When set, new photos are stored there; otherwise they are kept in the database. Some projects get `BLOB_STORE_ID` instead, which also works. |
| `SITE_URL` | Optional | The public address, such as `https://example.org`. Used for the sitemap and link previews. Defaults to the Render or Vercel address. |

Locally these live in `.env.local`, which Git ignores. Never commit real values. `.env.example` lists the names only.

## Put it online with Render and Neon

Text and photos are kept in a Neon database, because Render wipes a service's own files on every restart. Render's own Postgres does not work with this site.

1. Create a free project at [neon.com](https://neon.com). Choose **Connect** and copy the connection string, which starts with `postgresql://`.
2. In [Render](https://dashboard.render.com), choose **New > Web Service** and pick this repository. Render finds the `Dockerfile`; the language should say **Docker**.
3. Under **Environment**, add:
   - `DATABASE_URL`: the Neon connection string.
   - `ADMIN_PASSWORD`: a long, unique password. Anyone on the internet can reach the login page, so do not use a short or common one.
   - `SESSION_SECRET`: the output of `openssl rand -hex 32`.
4. Deploy. On every start, the site updates its tables and adds the placeholders once. It never overwrites edited content.
5. Open the site, go to `/admin`, log in, and replace the placeholder text.
6. To use your own address, add it under **Settings > Custom Domains** and set `SITE_URL` to it.

If the deploy fails, its log says which setting is missing. On Render's free plan the site goes to sleep after 15 minutes without visitors, and the next visit takes about a minute to load. A paid plan avoids that.

## Or use Vercel, Neon and Blob

1. Sign in at [vercel.com](https://vercel.com) with the GitHub account that can see this repository.
2. Choose **Add New > Project**, import the repository, and keep the suggested settings. Before you deploy, open **Environment Variables** and add:
   - `ADMIN_PASSWORD`: a long, unique password. Anyone on the internet can reach the login page, so do not use a short or common one.
   - `SESSION_SECRET`: the output of `openssl rand -hex 32`.
3. Deploy. This first build stops with "DATABASE_URL is not set". That is expected, because the project has to exist before you can connect a database.
4. In the project, open **Storage** and create a **Neon** Postgres database. Connect it to the project. This adds `DATABASE_URL` for you.
5. In **Storage** again, create a **Blob** store with **public** access and connect it to the project. This adds the Blob setting for you.
6. Open **Deployments**, pick the latest one, and choose **Redeploy**. The build creates the tables and adds the placeholders.
7. Open the site, go to `/admin`, log in, and replace the placeholder text.
8. To use your own address, add it under **Settings > Domains**, set `SITE_URL` to it, and redeploy.

Every push to `main` deploys again. Each build also updates the database tables if they changed. It never overwrites edited content, and placeholders you deleted do not come back.

Pull requests get preview sites. By default these use the same database as the real site, so edits made there are real. To avoid that, turn on Neon's preview branches when you connect the database, or limit `DATABASE_URL` to Production.

If the very first build is interrupted and later builds say a table "already exists", open the database in Neon, delete the half-made tables, and redeploy. This only applies before you have added content.

## Change the admin password

1. In Render, open **Environment** (in Vercel, **Settings > Environment Variables**) and edit `ADMIN_PASSWORD`. Locally, edit `.env.local`.
2. Redeploy, or restart the local site.

This logs everyone out. After five wrong passwords, a visitor has to wait 15 minutes.

## Using the admin panel

- Saved changes appear on the public site right away.
- Drag people by the dots to reorder them, or use the arrows.
- Uncheck **Show on the site** to hide a person, or **Published** to turn an event back into a draft.
- Events move from upcoming to past by themselves. All times are New York time.
- The Apply button needs both **Recruiting is open** and an application link. This site never collects applications.
- Empty sections and links are hidden.

## For developers

```bash
npm run typecheck
```

```bash
npm run lint
```

```bash
npm test
```

```bash
npm run build
```

| Folder | What is in it |
| --- | --- |
| `src/app/(site)` | Public pages |
| `src/app/admin`, `src/app/api/admin` | Admin pages and the API they save to |
| `src/components` | `public` and `admin` interface parts |
| `src/server` | Login, sessions, image storage, reads and writes |
| `src/db`, `drizzle` | Tables, placeholders and migrations |
| `src/lib/content.ts` | The rules and default text for everything editable |

- **Colors** are defined once, at the top of `src/app/globals.css`.
- **Tables:** edit `src/db/schema.ts`, then run `npm run db:generate` and commit the new file in `drizzle`. The local site and the next deploy apply it.
- **Admin routes** must use `adminRoute` from `src/server/api.ts`, which checks the session.
