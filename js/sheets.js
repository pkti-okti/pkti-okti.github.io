// ============================================================
// PKTI Daily Report — Google Sheets Integration
// ============================================================

/** Ambil semua data dari Google Sheets via Apps Script */
async function gsFetch() {
  const url = getGSURL();
  if (!url) return null;
  try {
    const r = await fetch(url + '?action=get', { cache: 'no-store' });
    const json = await r.json();
    return Array.isArray(json.data) ? json.data : null;
  } catch (e) {
    console.error('[Sheets] Fetch error:', e);
    return null;
  }
}

/** Kirim perintah (add / delete) ke Google Sheets via POST */
async function gsPost(body) {
  const url = getGSURL();
  if (!url) return false;
  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify(body)
    });
    return true;
  } catch (e) {
    console.error('[Sheets] Post error:', e);
    return false;
  }
}

/** Konversi object laporan (nested) → flat object untuk baris Sheets */
function flattenReport(r) {
  return {
    id: String(r.id),
    tanggal: r.tanggal,
    author: r.author || '',
    kp_masuk: r.kp.masuk,
    kp_outstanding: r.kp.outstanding,
    kp_sla: r.kp.sla,
    kp_unassigned: r.kp.unassigned,
    isu_kepesertaan: r.isu.kepesertaan || '',
    isu_pelayanan:   r.isu.pelayanan   || '',
    isu_keuangan:    r.isu.keuangan    || '',
    isu_noncore:     r.isu.noncore     || '',
    wil_masuk:       r.wilayah.masuk,
    wil_outstanding: r.wilayah.outstanding,
    wil_sla:         r.wilayah.sla,
    wil1_name: r.wilayah.highlights[0]?.name || '',
    wil1_val:  r.wilayah.highlights[0]?.val  || 0,
    wil2_name: r.wilayah.highlights[1]?.name || '',
    wil2_val:  r.wilayah.highlights[1]?.val  || 0,
    wil3_name: r.wilayah.highlights[2]?.name || '',
    wil3_val:  r.wilayah.highlights[2]?.val  || 0,
    wil_isu: r.wilayah.isu.join(' | '),
    mon_rs:           r.monitoring.rs.status,
    mon_rs_note:      r.monitoring.rs.note      || '',
    mon_antrian:      r.monitoring.antrian.status,
    mon_antrian_note: r.monitoring.antrian.note  || '',
    mon_algo:         r.monitoring.algo.status,
    mon_algo_note:    r.monitoring.algo.note     || '',
    mon_noka:         r.monitoring.noka.status,
    mon_noka_note:    r.monitoring.noka.note     || '',
    action_items: r.action   || '',
    catatan:      r.catatan  || ''
  };
}

/** Konversi flat object dari Sheets → object laporan (nested) */
function unflattenReport(f) {
  return {
    id:     f.id || Date.now(),
    tanggal: f.tanggal || '',
    author:  f.author  || '',
    kp: {
      masuk:       +f.kp_masuk       || 0,
      outstanding: +f.kp_outstanding || 0,
      sla:         +f.kp_sla         || 0,
      unassigned:  +f.kp_unassigned  || 0
    },
    isu: {
      kepesertaan: f.isu_kepesertaan || '',
      pelayanan:   f.isu_pelayanan   || '',
      keuangan:    f.isu_keuangan    || '',
      noncore:     f.isu_noncore     || ''
    },
    wilayah: {
      masuk:       +f.wil_masuk       || 0,
      outstanding: +f.wil_outstanding || 0,
      sla:         +f.wil_sla         || 0,
      highlights: [
        f.wil1_name ? { name: f.wil1_name, val: +f.wil1_val || 0 } : null,
        f.wil2_name ? { name: f.wil2_name, val: +f.wil2_val || 0 } : null,
        f.wil3_name ? { name: f.wil3_name, val: +f.wil3_val || 0 } : null,
      ].filter(Boolean),
      isu: f.wil_isu ? f.wil_isu.split(' | ').filter(Boolean) : []
    },
    monitoring: {
      rs:      { status: f.mon_rs      || 'Normal', note: f.mon_rs_note      || '' },
      antrian: { status: f.mon_antrian || 'Normal', note: f.mon_antrian_note || '' },
      algo:    { status: f.mon_algo    || 'Normal', note: f.mon_algo_note    || '' },
      noka:    { status: f.mon_noka    || 'Normal', note: f.mon_noka_note    || '' }
    },
    action:  f.action_items || '',
    catatan: f.catatan      || ''
  };
}

/** Tarik semua data dari Sheets dan simpan ke localStorage */
async function syncFromSheets(manual = false) {
  const url = getGSURL();
  if (!url) {
    if (manual) showToast('⚠️ URL Google Sheets belum dikonfigurasi', 'error');
    return;
  }
  setSyncBadge('syncing');
  if (manual) showToast('🔄 Mengambil data dari Google Sheets...', 'info');

  const data = await gsFetch();
  if (data === null) {
    setSyncBadge('disconnected');
    if (manual) showToast('❌ Gagal terhubung ke Google Sheets', 'error');
    return;
  }

  const reports = data.map(unflattenReport).filter(r => r.tanggal);
  reports.sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  saveReports(reports);
  setSyncBadge('connected');
  updateConnStatus(true);
  if (manual) showToast(`✅ Berhasil sync ${reports.length} laporan dari Google Sheets`);
}
