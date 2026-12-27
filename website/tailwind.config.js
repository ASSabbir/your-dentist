/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}', './features/**/*.{js,jsx}'],
  // Keep the site's own base styles: Tailwind adds utility classes only.
  corePlugins: { preflight: false },
  theme: { extend: {} },
  plugins: [],
};