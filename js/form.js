// ============================================================
// PKTI Daily Report — Form Input
// ============================================================

const gv = id => (document.getElementById(id)?.value || '').trim();
const gn = id => parseInt(document.getElementById(id)?.value || '0') || 0;

/** Reset semua field form ke nilai awal */
function resetForm() {
  const ids = [
    'f-tanggal', 'f-author',
    'f-kp-masuk', 'f-kp-outstanding', 'f-kp-sla', 'f-kp-unassigned',
    'f-isu-kepesertaan', 'f-isu-pelayanan', 'f-isu-keuangan', 'f-isu-noncore',
    'f-wil-masuk', 'f-wil-outstanding', 'f-wil-sla',
    'f-wil1-name', 'f-wil1-val', 'f-wil2-name', 'f-wil2-val', 'f-wil3-name', 'f-wil3-val',
    'f-wil-isu1', 'f-wil-isu2', 'f-wil-isu3',
    'f-mon-rs-note', 'f-mon-antrian-note', 'f-mon-algo-note', 'f-mon-noka-note',
    'f-action', 'f-catatan'
  ];
  ids.forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  ['f-mon-rs', 'f-mon-antrian', 'f-mon-algo', 'f-mon-noka'].forEach(id => {
    document.getElementById(id).value = 'Normal';
  });
  document.getElementById('f-tanggal').value = new Date().toISOString().split('T')[0];
}

/** Simpan laporan ke localStorage dan sinkronisasi ke Google Sheets */
async function saveReport() {
  const tanggal = gv('f-tanggal');
  if (!tanggal) { showToast('⚠️ Tanggal wajib diisi!', 'error'); return; }

  let reports = getReports();

  // Hapus laporan lama jika tanggal sama
  const exists = reports.find(r => r.tanggal === tanggal);
  if (exists) {
    if (!confirm(`Laporan ${formatDate(tanggal)} sudah ada. Timpa data lama?`)) return;
    await gsPost({ action: 'delete', id: String(exists.id) });
    reports = reports.filter(r => r.tanggal !== tanggal);
  }

  const report = {
    id: Date.now(),
    tanggal,
    author: gv('f-author'),
    kp: {
      masuk:       gn('f-kp-masuk'),
      outstanding: gn('f-kp-outstanding'),
      sla:         gn('f-kp-sla'),
      unassigned:  gn('f-kp-unassigned')
    },
    isu: {
      kepesertaan: gv('f-isu-kepesertaan'),
      pelayanan:   gv('f-isu-pelayanan'),
      keuangan:    gv('f-isu-keuangan'),
      noncore:     gv('f-isu-noncore')
    },
    wilayah: {
      masuk:       gn('f-wil-masuk'),
      outstanding: gn('f-wil-outstanding'),
      sla:         gn('f-wil-sla'),
      highlights: [
        { name: gv('f-wil1-name'), val: gn('f-wil1-val') },
        { name: gv('f-wil2-name'), val: gn('f-wil2-val') },
        { name: gv('f-wil3-name'), val: gn('f-wil3-val') },
      ].filter(w => w.name),
      isu: [gv('f-wil-isu1'), gv('f-wil-isu2'), gv('f-wil-isu3')].filter(Boolean)
    },
    monitoring: {
      rs:      { status: gv('f-mon-rs'),      note: gv('f-mon-rs-note') },
      antrian: { status: gv('f-mon-antrian'), note: gv('f-mon-antrian-note') },
      algo:    { status: gv('f-mon-algo'),    note: gv('f-mon-algo-note') },
      noka:    { status: gv('f-mon-noka'),    note: gv('f-mon-noka-note') }
    },
    action:  gv('f-action'),
    catatan: gv('f-catatan')
  };

  reports.push(report);
  reports.sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  saveReports(reports);

  const gsOK = await gsPost({ action: 'add', data: flattenReport(report) });
  if (getGSURL()) {
    showToast(gsOK
      ? '✅ Laporan tersimpan & disinkronkan ke Google Sheets'
      : '⚠️ Tersimpan lokal, gagal sync ke Sheets', 'success');
  } else {
    showToast('✅ Laporan berhasil disimpan!');
  }
  resetForm();
}
