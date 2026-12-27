// Every photo the site uses, and what to search for on Unsplash.
// Run `npm run images` (needs UNSPLASH_ACCESS_KEY in .env.local) to pick a photo for each slot.
// Plain data on purpose, so the script can read it without a build.
export const IMAGE_SLOTS = {
  'hero-1': { query: 'luxury modern dental clinic interior', orientation: 'portrait' },
  'hero-2': { query: 'dentist consultation smiling patient', orientation: 'portrait' },
  'hero-3': { query: 'dental specialist team clinic', orientation: 'portrait' },
    'about-1': { query: 'modern dental clinic interior', orientation: 'portrait' },
  'about-2': { query: 'dentist hands dental tools close up', orientation: 'squarish' },
  'service-extraction': { query: 'dentist examining patient teeth', orientation: 'landscape' },
  'service-scaling': { query: 'teeth cleaning dental hygiene', orientation: 'landscape' },
  'service-root-canal': {
    query: 'dental treatment microscope endodontic',
    orientation: 'landscape',
  },
  'service-consultation': { query: 'dentist consultation x-ray', orientation: 'landscape' },
  'service-default': { query: 'dental clinic care', orientation: 'landscape' },
  'branch-banani': { query: 'luxury clinic reception interior', orientation: 'landscape' },
  'branch-dhanmondi': { query: 'modern clinic waiting room design', orientation: 'landscape' },
  'cta-1': { query: 'beautiful smile white teeth', orientation: 'landscape' },
    'doctor-d1': { query: 'male dentist portrait white coat', orientation: 'portrait' },
  'doctor-d2': { query: 'female dentist portrait white coat', orientation: 'portrait' },
  'doctor-d3': { query: 'female dentist portrait white coat', orientation: 'portrait' },
  'doctor-d4': { query: 'male dentist portrait white coat', orientation: 'portrait' },
  'doctor-d5': { query: 'male dentist portrait white coat', orientation: 'portrait' },
  'doctor-d6': { query: 'female dentist portrait white coat', orientation: 'portrait' },
};

// Which slot a service uses, matched on its name (services can be renamed in the dashboard).
export const serviceSlot = (name = '') => {
  const n = name.toLowerCase();
  if (/extract/.test(n)) return 'service-extraction';
  if (/scal|polish|clean/.test(n)) return 'service-scaling';
  if (/root|canal|endo/.test(n)) return 'service-root-canal';
  if (/consult|check/.test(n)) return 'service-consultation';
  return 'service-default';
};
