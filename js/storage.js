// ============================================================
// PKTI Daily Report — Local Storage
// ============================================================

const getReports  = () => JSON.parse(localStorage.getItem(DB_KEY) || '[]');
const saveReports = arr => localStorage.setItem(DB_KEY, JSON.stringify(arr));
const getGSURL    = () => localStorage.getItem(GS_URL_KEY) || '';
const setGSURL    = url => {
  if (url) localStorage.setItem(GS_URL_KEY, url);
  else localStorage.removeItem(GS_URL_KEY);
};
