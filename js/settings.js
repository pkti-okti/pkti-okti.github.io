// ============================================================
// PKTI Daily Report — Halaman Pengaturan
// ============================================================

function initSettings() {
  document.getElementById('gs-code-block').textContent = GS_SCRIPT;
  document.getElementById('gs-url-input').value = getGSURL() || '';
  updateConnStatus(!!getGSURL());
}

function updateConnStatus(connected) {
  const dot = document.getElementById('conn-dot');
  const txt = document.getElementById('conn-status-text');
  if (!getGSURL()) {
    dot.className = 'status-dot gray';
    txt.textContent = 'Belum dikonfigurasi';
  } else if (connected) {
    dot.className = 'status-dot green';
    txt.textContent = 'Terhubung ke Google Sheets';
  } else {
    dot.className = 'status-dot red';
    txt.textContent = 'URL dikonfigurasi, belum diverifikasi';
  }
}

function saveGSURL() {
  const url = document.getElementById('gs-url-input').value.trim();
  setGSURL(url);
  updateConnStatus(false);
  showToast(url ? '✅ URL disimpan! Klik Test untuk verifikasi.' : 'URL dihapus', url ? 'success' : 'info');
}

async function testConnection() {
  const url = document.getElementById('gs-url-input').value.trim();
  if (!url) { showToast('⚠️ Masukkan URL terlebih dahulu', 'error'); return; }
  setGSURL(url);
  showToast('🔄 Menguji koneksi...', 'info');
  setSyncBadge('syncing');
  try {
    const r    = await fetch(url + '?action=get', { cache: 'no-store' });
    const json = await r.json();
    if (Array.isArray(json.data)) {
      setSyncBadge('connected');
      updateConnStatus(true);
      showToast(`✅ Koneksi berhasil! ${json.data.length} baris data ditemukan.`);
      // Langsung simpan data ke lokal
      const reports = json.data.map(unflattenReport).filter(r => r.tanggal);
      reports.sort((a, b) => a.tanggal.localeCompare(b.tanggal));
      saveReports(reports);
    } else {
      throw new Error('Invalid response');
    }
  } catch (e) {
    setSyncBadge('disconnected');
    updateConnStatus(false);
    showToast('❌ Koneksi gagal. Periksa URL dan pastikan script sudah di-deploy.', 'error');
  }
}

function clearGSURL() {
  if (!confirm('Hapus URL Google Sheets? Data lokal tidak akan terpengaruh.')) return;
  setGSURL('');
  document.getElementById('gs-url-input').value = '';
  setSyncBadge('disconnected');
  updateConnStatus(false);
  showToast('URL dihapus', 'info');
}

function copyGSCode() {
  navigator.clipboard.writeText(GS_SCRIPT)
    .then(() => showToast('📋 Kode berhasil disalin!'))
    .catch(() => {
      const el  = document.getElementById('gs-code-block');
      const sel = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(el);
      sel.removeAllRanges();
      sel.addRange(range);
      showToast('📋 Kode diseleksi — tekan Ctrl+C untuk menyalin');
    });
}

function clearLocalData() {
  if (!confirm('Hapus SEMUA data laporan di browser ini?\nData di Google Sheets tidak akan terpengaruh.')) return;
  localStorage.removeItem(DB_KEY);
  showToast('🗑️ Data lokal berhasil dihapus', 'info');
}
