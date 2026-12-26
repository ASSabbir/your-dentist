# Your Dentist: Dashboard

    npm install
    npm run dev        # http://localhost:3001  (start the website on :3000 too)
    npm test           # data-layer tests
    npm run lint       # find mistakes
    npm run format     # tidy all code (Prettier)

## Project structure

    app/                 Next.js entry only: layout.js, page.js (one line), providers.js
    features/            One folder per area of the clinic. Each screen is one file, named after the screen.
      shell/             The frame around every screen: sidebar, top bar, menu lists (navigation.js), icons, help texts, screens.js
      auth/              Login
      overview/ appointments/ live-board/ queue/ patients/ billing/ documents/
      front-desk/        Walk-in, daily closing, register patient, calendar, payment sheet
      doctor/            Consultation, prescriptions, history, follow-ups, templates
      lab/               Lab orders and report upload
      admin/             Users, doctors, branches, services, medicines, schedules, holidays, reports, audit log
      old-records/ legacy-import/
    components/          Small pieces reused by many screens (Badge, Pager, TagInput, PatientPicker, charts, layout bits)
    hooks/               Reusable hooks (useAct = run an action and show its error, useDebounce, useUnsaved)
    lib/                 Plain helpers: format.js (dates, money), files.js, roles.js, pdf.js
    lib/datastore/       The data layer, one file per area (see "Connecting your backend")
    styles/              theme.css (colours) and globals.css
    tests/               Logic tests for the data layer

Rules of thumb: a new screen goes in `features/<area>/<ScreenName>.js` and is registered in `features/shell/screens.js` and
`features/shell/navigation.js`. Something used by two or more areas goes in `components/`, `hooks/` or `lib/`.
Keep files under about 300 lines and one component per file. Run `npm run format` before saving work and `npm run lint` to catch mistakes.

## Signing in (development)

The sign-in page shows one button per role: Admin, Front Desk (Banani), Front Desk (Dhanmondi), Dr. Mabsur, Dr. Naima, Lab Operator.
One click, no password, no two-step code. Controlled by `NEXT_PUBLIC_DEMO_LOGIN` in `.env.development` (on) and `.env.production` (off).
"Sign in with a password instead" keeps the real flow (demo password Demo@1234, forced change, two-step code for Admin and Doctor).

## Sample data

Everything you see on first open comes from the JSON files in `public/seed/`. There is nothing to run or seed:
the data is fetched and stored in the browser the first time the app opens. Edit the JSON freely. Dates use tokens such as
`{{day:-3}}` (3 working days ago) so the data always looks current; see `public/seed/README.txt`.

- Dashboard > Data > "Load sample demo data" reloads those files. "Clear all data (start clean)" empties patients, appointments, invoices and so on.

## Website bookings appear here

Browsers keep storage per address, so port 3001 cannot normally see port 3000. In development `.env.development` sets
`NEXT_PUBLIC_DATA_BRIDGE=http://localhost:3000/bridge`: the dashboard reads and writes the website's storage through a hidden frame.
The top bar shows "Live · shared with website" when it works, or "Website offline · local data" when the website is not running.
Same setup for a subdomain pair: set the variable to your website's `/bridge` URL and set `NEXT_PUBLIC_BRIDGE_ALLOWED` on the website
to your dashboard origin. Remove all of this when the backend arrives.

## Connecting your backend

All data access goes through `lib/datastore.js`, which re-exports the data layer in `lib/datastore/` (the website has the same folder).
One file per area: `bookings.js`, `billing.js`, `clinical.js`, `lab.js`, `catalogue.js` (doctors, branches, services), `patients.js`,
`patient-accounts.js`, `staff.js`, `legacy.js`, `old-records.js`, `system.js` (notifications, audit, data reset). `rules.js` holds the business rules,
`core.js` the browser-storage read/write. Each function becomes an API call; keep the names and return shapes and no screen needs to change.
Delete `bridge.js` and `seed.js` (and their imports in `index.js`) when the backend arrives.
`npm test` runs logic tests that describe the expected behaviour (booking, billing, records, access rules, seed data).


## Design system

- Colours: `styles/theme.css`. The look (dark sidebar, cards, sign-in, charts, phone menu) is `styles/premium.css`, loaded after `globals.css`.
- The page area uses the full screen width (no maximum width). On phones the menu is a slide-in drawer.
- Motion: GSAP only and subtle: screens ease in (`hooks/useMicroMotion.js`), headline numbers count up, chart bars grow. No hover tilt or shadows.
- Charts: `components/charts/BarChart.js` (measures its own width) and `HBars.js`.
