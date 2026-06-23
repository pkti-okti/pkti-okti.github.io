// ============================================================
// PKTI Daily Report — App Core (Nav, Toast, Init)
// ============================================================

// ---- Navigasi ----
function showPage(name, btn) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  document.getElementById('page-' + name).classList.add('active');
  if (btn) btn.classList.add('active');
  if (name === 'dashboard') renderDashboard();
  if (name === 'history')   renderHistory();
  if (name === 'settings')  initSettings();
}

// ---- Toast Notification ----
function showToast(msg, type = 'success') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className   = 'toast ' + type + ' show';
  setTimeout(() => { t.className = 'toast'; }, 3500);
}

// ---- Sync Badge ----
function setSyncBadge(state) {
  const el = document.getElementById('sync-badge');
  el.className = 'sync-badge ' + state;
  if (state === 'connected')    el.textContent = '🟢 Terhubung';
  else if (state === 'syncing') el.textContent = '🔄 Sinkronisasi...';
  else                          el.textContent = '⚫ Tidak Terhubung';
}

// ---- Date Helpers ----
function formatDate(str) {
  if (!str) return '-';
  const d = new Date(str + 'T00:00:00');
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}
function getShortDate(str) {
  const d = new Date(str + 'T00:00:00');
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}
function getWeekLabel(dateStr) {
  const d    = new Date(dateStr + 'T00:00:00');
  const jan1 = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil(((d - jan1) / 86400000 + jan1.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${String(week).padStart(2, '0')}`;
}
function getMonthLabel(dateStr) {
  const d = new Date(dateStr + '-01');
  return d.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });
}

// ---- Init ----
document.addEventListener('DOMContentLoaded', async () => {
  // Set tanggal hari ini di form
  resetForm();

  // Set range tanggal default dashboard (30 hari terakhir)
  const today    = new Date().toISOString().split('T')[0];
  const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  document.getElementById('dash-from').value = monthAgo;
  document.getElementById('dash-to').value   = today;

  // Auto-sync dari Google Sheets jika URL sudah dikonfigurasi
  if (getGSURL()) {
    setSyncBadge('syncing');
    await syncFromSheets(false);
  }
});
