export const phoneOk = (p) => /^(\+?88)?01[3-9]\d{8}$/.test(String(p).replace(/[\s-]/g, ''));

export const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e).trim());
