// The ONLY entry point the screens use for data. The real code lives in lib/datastore/ (one file per area).
// BACKEND: replace the bodies of the functions in lib/datastore/*.js with API calls; keep names and return shapes.
export { store } from './datastore/index.js';
export { dataSource } from './datastore/bridge.js';
export { STATUS } from './datastore/rules.js';
