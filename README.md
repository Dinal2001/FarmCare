# FarmCare – Poultry Farm Management System

Bilingual (English / සිංහල) web app for small and medium broiler farms in Sri Lanka.

## Run it

Needs Node.js 22 or newer.

With no settings, the app runs as a **demo** with sample data that is lost on refresh:

```bash
npm install
npm run dev
```

## Connect Firebase (real accounts and saved data)

This copy is already set up for the project `farmcare-46bc2`: both `.env` files are
filled in, so step 5 below is done. You still need steps 2, 3, 4 and 6.

In the [Firebase console](https://console.firebase.google.com):

1. Create a project.
2. **Authentication** → Get started → enable **Email/Password**.
3. **Firestore Database** → Create database → **production mode**. Choose a region
   near Sri Lanka, such as `asia-south1`. The region cannot be changed later.
4. Firestore → **Rules** → paste the contents of `firestore.rules` → Publish.
5. **Project settings → Your apps** → add a **Web** app. Copy `.env.example` to
   `.env` and fill in its `apiKey`, `authDomain`, `projectId` and `appId`.
6. **Project settings → Service accounts** → Generate new private key. Save the file
   as `server/serviceAccountKey.json`. **Keep it secret: never upload it to GitHub
   or share it.** It gives full access to your database.

Then:

```bash
cd server
npm install
cd ..
npm run dev               # starts the API (port 4000) and the website (http://localhost:5173)
```

Create the owner account in the Firebase console (**Authentication → Users →
Add user**), sign in on the website, then press **Add batch**.

## Farm types

The first time the owner signs in, FarmCare asks whether this is a **Broiler farm**
or an **Egg farm**. An egg farm uses "flocks" instead of "batches", records eggs
collected and broken each day, tracks egg stock, and sells eggs by count. The type
can be changed in **Settings** only until the first batch or flock is added.
Farms that already have batches are treated as broiler farms.

One owner account can run more than one farm, for example a broiler farm and an
egg farm. Add the second one under **Settings → Your farms**, then switch between
them from the top bar. Each farm has its own records, stock and workers.

## Owner and workers

- The owner adds and removes workers under **Settings → Workers**.
- Workers add farm details and can edit daily and health records, plus the money
  records they entered themselves. Only the owner can delete.
- Workers get no profit or reports, and the server never sends them amounts that
  someone else entered.
- The website has no public sign-up. Also turn it off in Firebase:
  **Authentication → Settings → User actions → Enable create (sign-up)**.

To fill a new, empty account with sample data for a presentation:

```bash
cd server
npm run seed -- you@example.com
```

## Tests

```bash
npm test                  # run `npm install` in both folders first
```

## Status

Done: all eight pages, English/Sinhala, responsive layout, sign-in, Owner and
Worker accounts,
API, Firestore storage, and add / edit / delete with the business rules.

Not yet built: PDF export, online hosting.

## Where things live

| Path | Purpose |
| --- | --- |
| `src/` | React website |
| `shared/` | Calculations, validation, change and report rules |
| `server/src/` | Express API, Firestore storage, sample-data seed |
| `src/data/mockData.js` | All sample data |
| `src/locales/` | English and Sinhala text |

## Design decisions

- **The website never reads Firestore directly.** It goes through the API, which
  checks the sign-in and applies the business rules inside a transaction.
- **Firebase Authentication** replaces the custom JWT login of the original plan,
  and **Firestore** replaces MySQL and Prisma.
- **No double counting:** feed cost comes only from feed purchases, so the expense
  form has no "Feed" category. Chick purchase cost comes from the batch.
- **Feed stock** is farm-wide; each purchase's cost belongs to one batch. Leftover
  feed carried to the next batch stays charged to the batch that bought it.
- **Feed cannot be used before it arrives:** a back-dated record is checked against
  the stock on that date and every later date.
- **Low stock** means fewer than 3 days of feed at the average of the last 7 records.
- **Dates** are shown as YYYY-MM-DD in both languages (the date picker follows the
  browser's own format).
- The income/expense chart compares all batches; the stat cards cover active ones.
- Chart green is slightly brighter than `#1D6846` so it does not read as grey.
