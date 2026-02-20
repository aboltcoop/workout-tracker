# Workout Tracker

Cooper's personal strength & power workout tracker. Built with Next.js + Tailwind + SQLite.

## Stack

- **Framework:** Next.js 16 (App Router)
- **Styling:** Tailwind CSS v4 — dark zinc theme, orange accent
- **Database:** SQLite via Drizzle ORM + better-sqlite3
- **Charts:** Recharts
- **PWA:** Manifest + mobile-first design

## Getting Started

```bash
# Install dependencies
npm install

# Seed the database from Google Sheets data
npm run seed

# Start dev server on port 3002
npm run dev
```

Open [http://localhost:3002](http://localhost:3002)

## Pages

| Page | Description |
|------|-------------|
| **Today** | Log a workout — pick muscle group, add exercises, enter weight/reps per set |
| **History** | View past workouts filterable by muscle group, searchable |
| **Programs** | View imported training programs with weekly split and exercise details |
| **Progress** | Chart weight progression per exercise, showing historical data from sheets |

## Data Import

Sheet data lives in `data/*.json` (imported from Google Sheets via `gog sheets get`).

To re-import fresh from Google Sheets:
```bash
gog sheets get -a coopersherwin92@gmail.com -j 1zz35XMDuhMyp1lzRC3y_eAeJf5kEulEtoDO04CZlU3E "Sept 2025 (Str/Pwr)!A1:P200" > data/sept2025.json
gog sheets get -a coopersherwin92@gmail.com -j 1zz35XMDuhMyp1lzRC3y_eAeJf5kEulEtoDO04CZlU3E "May 2025!A1:P200" > data/may2025.json
gog sheets get -a coopersherwin92@gmail.com -j 1zz35XMDuhMyp1lzRC3y_eAeJf5kEulEtoDO04CZlU3E "Dec 2024!A1:P200" > data/dec2024.json
gog sheets get -a coopersherwin92@gmail.com -j 1zz35XMDuhMyp1lzRC3y_eAeJf5kEulEtoDO04CZlU3E "July 2024!A1:P200" > data/july2024.json
npm run seed
```

Or hit the seed API: `POST /api/seed`

## Data Model

- **programs** — training programs with weekly split structure
- **exercises** — movements with default sets/reps, tempo, intensity, coach notes
- **program_exercises** — exercises linked to programs per muscle group
- **workouts** — individual sessions (date + muscle group)
- **workout_sets** — sets within a workout (weight, reps, set type)
- **historical_weights** — weight data imported from Google Sheets

## Set Types

- **WU** — Warmup
- **WRK** — Working
- **BO** — Back-off
- **DRP** — Drop Set
- **AMRAP** — As many reps as possible

## Programs Imported

| Program | Training Days |
|---------|--------------|
| Sept 2025 (Str/Pwr) | Mon/Tue/Thu/Fri |
| May 2025 | Mon/Tue/Wed/Fri |
| Dec 2024 | 4-day split |
| July 2024 | 4-day split |
