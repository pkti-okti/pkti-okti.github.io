// ============================================================
// PKTI Daily Report — Riwayat & Modal Detail
// ============================================================

function renderHistory() {
  const reports   = getReports().slice().reverse();
  const container = document.getElementById('history-list');

  if (!reports.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="icon">📄</div>
        <h3>Belum ada laporan tersimpan</h3>
        <p style="font-size:13px;margin-top:4px">Mulai dengan mengisi form laporan harian</p>
      </div>`;
    return;
  }

  container.innerHTML = reports.map(r => {
    const monOK = Object.values(r.monitoring).every(m => m.status === 'Normal');
    const d     = new Date(r.tanggal + 'T00:00:00');
    return `
      <div class="report-item" onclick="openModal(${r.id})">
        <div class="report-date-badge">
          <div class="day">${d.getDate()}</div>
          <div class="mon">${d.toLocaleDateString('id-ID', { month: 'short' })}</div>
        </div>
        <div class="report-info">
          <h4>${formatDate(r.tanggal)}${r.author ? ' — ' + r.author : ''}</h4>
          <p>KP: ${r.kp.masuk} masuk, ${r.kp.outstanding} outstanding &nbsp;|&nbsp;
             Wilayah: ${r.wilayah.masuk} masuk, ${r.wilayah.outstanding} outstanding</p>
          <div class="report-chips">
            <span class="chip">Total Masuk: ${r.kp.masuk + r.wilayah.masuk}</span>
            <span class="chip orange">OS: ${r.kp.outstanding + r.wilayah.outstanding}</span>
            <span class="chip ${monOK ? 'green' : ''}">${monOK ? '✅ Monitor Normal' : '⚠️ Ada Gangguan'}</span>
          </div>
        </div>
        <div style="color:#a0aec0;font-size:20px">›</div>
      </div>`;
  }).join('');
}

// ---- Modal Detail ----
function openModal(id) {
  const r = getReports().find(x => String(x.id) === String(id));
  if (!r) return;

  const ms = m =>
    m.status === 'Normal'   ? '<span class="badge badge-green">✅ Normal</span>'   :
    m.status === 'Gangguan' ? '<span class="badge badge-yellow">⚠️ Gangguan</span>' :
                               '<span class="badge badge-red">🔴 Down</span>';

  document.getElementById('modal-title').textContent = `📄 ${formatDate(r.tanggal)}`;
  document.getElementById('modal-body').innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px">
      <div class="card" style="margin:0;background:#f7fafc">
        <div style="font-size:11px;font-weight:700;color:#718096;margin-bottom:8px">PKTI KP</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <div><div style="font-size:10px;color:#a0aec0">Masuk</div><div style="font-size:24px;font-weight:800">${r.kp.masuk}</div></div>
          <div><div style="font-size:10px;color:#a0aec0">Outstanding</div><div style="font-size:24px;font-weight:800;color:#d69e2e">${r.kp.outstanding}</div></div>
          <div><div style="font-size:10px;color:#a0aec0">SLA Breached</div><div style="font-size:24px;font-weight:800;color:#e53e3e">${r.kp.sla}</div></div>
          <div><div style="font-size:10px;color:#a0aec0">Unassigned</div><div style="font-size:24px;font-weight:800;color:#805ad5">${r.kp.unassigned}</div></div>
        </div>
      </div>
      <div class="card" style="margin:0;background:#f7fafc">
        <div style="font-size:11px;font-weight:700;color:#718096;margin-bottom:8px">PKTI Wilayah</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <div><div style="font-size:10px;color:#a0aec0">Masuk</div><div style="font-size:24px;font-weight:800">${r.wilayah.masuk}</div></div>
          <div><div style="font-size:10px;color:#a0aec0">Outstanding</div><div style="font-size:24px;font-weight:800;color:#d69e2e">${r.wilayah.outstanding}</div></div>
          <div><div style="font-size:10px;color:#a0aec0">SLA Breached</div><div style="font-size:24px;font-weight:800;color:#e53e3e">${r.wilayah.sla}</div></div>
        </div>
      </div>
    </div>
    ${r.wilayah.highlights.length ? `
    <div class="detail-row"><div class="detail-key">Highlight Wilayah</div>
    <div class="detail-val">${r.wilayah.highlights.map(h => `${h.name}: <strong>${h.val}</strong>`).join(' | ')}</div></div>` : ''}
    <div class="detail-row"><div class="detail-key">Isu Kepesertaan</div><div class="detail-val">${r.isu.kepesertaan || '—'}</div></div>
    <div class="detail-row"><div class="detail-key">Isu Pelayanan</div><div class="detail-val">${r.isu.pelayanan || '—'}</div></div>
    <div class="detail-row"><div class="detail-key">Isu Keuangan</div><div class="detail-val">${r.isu.keuangan || '—'}</div></div>
    <div class="detail-row"><div class="detail-key">Isu Non-Core</div><div class="detail-val">${r.isu.noncore || '—'}</div></div>
    ${r.wilayah.isu.length ? `
    <div class="detail-row"><div class="detail-key">Isu Dom. Wilayah</div>
    <div class="detail-val">${r.wilayah.isu.join('<br>')}</div></div>` : ''}
    <div class="detail-row">
      <div class="detail-key">Daily Monitoring</div>
      <div class="detail-val" style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:12px">
        <div>Bridging RS: ${ms(r.monitoring.rs)}</div>
        <div>Antrian Online: ${ms(r.monitoring.antrian)}</div>
        <div>Algo Verifikasi: ${ms(r.monitoring.algo)}</div>
        <div>Alokasi Noka: ${ms(r.monitoring.noka)}</div>
      </div>
    </div>
    <div class="detail-row"><div class="detail-key">Action of the Day</div>
    <div class="detail-val" style="white-space:pre-line">${r.action || '—'}</div></div>
    ${r.catatan ? `<div class="detail-row"><div class="detail-key">Catatan</div><div class="detail-val">${r.catatan}</div></div>` : ''}
    ${r.author  ? `<div class="detail-row"><div class="detail-key">Dibuat oleh</div><div class="detail-val">${r.author}</div></div>` : ''}`;

  document.getElementById('modal-delete-btn').onclick = () => deleteReport(id);
  document.getElementById('modal-overlay').classList.add('open');
}

function closeModal(e) {
  if (e.target === document.getElementById('modal-overlay')) closeModalDirect();
}
function closeModalDirect() {
  document.getElementById('modal-overlay').classList.remove('open');
}

async function deleteReport(id) {
  if (!confirm('Hapus laporan ini?')) return;
  const reports = getReports().filter(r => String(r.id) !== String(id));
  saveReports(reports);
  await gsPost({ action: 'delete', id: String(id) });
  closeModalDirect();
  renderHistory();
  showToast('🗑️ Laporan dihapus');
}
