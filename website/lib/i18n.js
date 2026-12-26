'use client';
// The site is English only. `useLang` stays as a tiny helper so every `t('text')` call keeps working;
// to add a language later, put the translation lookup back in `t`.
const api = { lang: 'en', setLang() {}, t: (s) => s, n: (s) => s };
export const LangProvider = ({ children }) => children;
export const useLang = () => api;
