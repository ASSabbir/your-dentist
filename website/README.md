# Your Dentist: Website

    npm install
    npm run dev        # http://localhost:3000
    npm run lint       # find mistakes
    npm run format     # tidy all code (Prettier)

## Project structure

    app/                 Routes only (one folder per page). Pages are thin: they put a feature on the page.
    features/            home/ (landing sections), booking/, auth/ (sign in, register, forgot password), patient-portal/
    components/          Icon, Reveal, CountUp, DoctorPhoto and components/layout/ (Nav, Footer, Shell)
    lib/                 clinic.js (clinic facts), i18n.js (English/Bangla), session.js, slip.js, docs.js, firebase.js, format.js
    lib/datastore/       The data layer, one file per area (see below)
    styles/              theme.css (colours) and globals.css

Rules of thumb: a new section of the home page goes in `features/home/`; something used on several pages goes in `components/`.
Keep files under about 300 lines and one component per file. Run `npm run format` before saving work and `npm run lint` to catch mistakes.

- Data: `lib/datastore.js` is the only entry the pages use for data; the code is in `lib/datastore/` (one file per area, same as the dashboard). Sample data is in `public/seed/*.json` (see `public/seed/README.txt`).
- `/bridge` (app/bridge/page.js) is a development-only page that lets the dashboard read this site's browser storage so bookings show up there.
  It is disabled in production unless `NEXT_PUBLIC_BRIDGE_ALLOWED` lists the dashboard origin. Delete it when the backend arrives.
- Sample patient login: 01712013579 / Demo@1234. New accounts use an on-screen code instead of SMS in this phase.
- Images: put photos in `public/images/` (see README.txt there). Hero slides: `lib/slides.js`. Doctor photos: Dashboard > Doctors > Photo URL.
- Google sign-in: copy `.env.example` to `.env.local` and fill the Firebase values.
- Colours: `styles/theme.css`.


## Design system

- Colours, sizes and spacing: `styles/theme.css` (change a variable, the whole site follows). Fonts are bundled: Cormorant Garamond (headings) and Manrope (text).
- Styles are split by area: `base.css`, `components.css`, `layout.css`, `home.css`, `pages.css`, `booking.css`, `portal.css`.
- There is no fixed page width: content uses the full screen with a fluid side gutter (`--gutter`).
- Motion: GSAP only, subtle (`components/Reveal.js`, `CountUp.js`, hero slide change). No hover tilt or hover shadows. Respects "reduce motion".
- English only. Times are always shown on the 12-hour clock (`to12` / `time12` in `lib/format.js`).

## Photos (Unsplash)

Photos are chosen per slot (hero, about, each service, each branch, call-to-action); the slot list is `lib/imageSlots.js`.

1. Create a free key at unsplash.com/developers and put it in `.env.local`: `UNSPLASH_ACCESS_KEY=...`
2. Run `npm run images` (all slots) or `npm run images -- hero-1` (swap one photo).
3. The choices are saved in `lib/images.generated.json`. Photographers are credited in the footer automatically.

Until then the site shows designed placeholders, so nothing looks broken. To change what a slot searches for, edit its `query` in `lib/imageSlots.js` and run the command again.
