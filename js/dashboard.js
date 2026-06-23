// ============================================================
// PKTI Daily Report — Dashboard & Export
// ============================================================

let currentPeriod = 'daily';
const charts = {};

function setPeriod(p, btn) {
  currentPeriod = p;
  document.querySelectorAll('.period-tab').forEach(t => t.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderDashboard();
}

function getFilteredReports() {
  let r = getReports();
  const from = document.getElementById('dash-from')?.value;
  const to   = document.getElementById('dash-to')?.value;
  if (from) r = r.filter(x => x.tanggal >= from);
  if (to)   r = r.filter(x => x.tanggal <= to);
  return r;
}

function groupReports(reports) {
  if (currentPeriod === 'daily') {
    return reports.map(r => ({ label: getShortDate(r.tanggal), items: [r] }));
  }
  const groups = {};
  reports.forEach(r => {
    const key = currentPeriod === 'weekly'
      ? getWeekLabel(r.tanggal)
      : r.tanggal.substring(0, 7);
    if (!groups[key]) groups[key] = [];
    groups[key].push(r);
  });
  return Object.entries(groups).map(([k, v]) => ({
    label: currentPeriod === 'weekly' ? k : getMonthLabel(k),
    items: v
  }));
}

const sumR = (arr, fn) => arr.reduce((a, b) => a + fn(b), 0);

function destroyChart(id) {
  if (charts[id]) { charts[id].destroy(); delete charts[id]; }
}

function renderDashboard() {
  const reports = getFilteredReports();
  const groups  = groupReports(reports);

  const totalMasuk = sumR(reports, r => r.kp.masuk + r.wilayah.masuk);
  const lastR  = reports[reports.length - 1];
  const lastOS = lastR ? lastR.kp.outstanding + lastR.wilayah.outstanding : 0;
  const totalSLA  = sumR(reports, r => r.kp.sla + r.wilayah.sla);
  const avgMasuk  = reports.length ? Math.round(totalMasuk / reports.length) : 0;

  // --- Stats ---
  document.getElementById('dash-stats').innerHTML = `
    <div class="stat-card">
      <div class="stat-label">Total Tiket Masuk</div>
      <div class="stat-value">${totalMasuk}</div>
      <div class="stat-sub">${reports.length} laporan</div>
    </div>
    <div class="stat-card orange">
      <div class="stat-label">Outstanding Terakhir</div>
      <div class="stat-value">${lastOS}</div>
      <div class="stat-sub">KP + Wilayah</div>
    </div>
    <div class="stat-card red">
      <div class="stat-label">Total SLA Breached</div>
      <div class="stat-value">${totalSLA}</div>
      <div class="stat-sub">Semua periode</div>
    </div>
    <div class="stat-card green">
      <div class="stat-label">Rata-rata Masuk/Hari</div>
      <div class="stat-value">${avgMasuk}</div>
      <div class="stat-sub">KP + Wilayah</div>
    </div>`;

  const labels = groups.map(g => g.label);
  const mkp  = groups.map(g => sumR(g.items, r => r.kp.masuk));
  const mwil = groups.map(g => sumR(g.items, r => r.wilayah.masuk));
  const oskp  = groups.map(g => g.items[g.items.length - 1].kp.outstanding);
  const oswil = groups.map(g => g.items[g.items.length - 1].wilayah.outstanding);
  const slakp  = groups.map(g => sumR(g.items, r => r.kp.sla));
  const slawil = groups.map(g => sumR(g.items, r => r.wilayah.sla));

  // --- Chart: Tren Masuk ---
  destroyChart('chart-trend');
  charts['chart-trend'] = new Chart(document.getElementById('chart-trend'), {
    type: 'line',
    data: { labels, datasets: [
      { label: 'Masuk KP',      data: mkp,  borderColor: '#1a56db', backgroundColor: 'rgba(26,86,219,.1)',  tension: .4, fill: true },
      { label: 'Masuk Wilayah', data: mwil, borderColor: '#ed8936', backgroundColor: 'rgba(237,137,54,.1)', tension: .4, fill: true }
    ]},
    options: { plugins: { legend: { position: 'bottom' } }, scales: { y: { beginAtZero: true } }, responsive: true }
  });

  // --- Chart: Outstanding & SLA ---
  destroyChart('chart-outstanding');
  charts['chart-outstanding'] = new Chart(document.getElementById('chart-outstanding'), {
    type: 'bar',
    data: { labels, datasets: [
      { label: 'Outstanding KP',  data: oskp,  backgroundColor: 'rgba(26,86,219,.7)' },
      { label: 'Outstanding Wil', data: oswil, backgroundColor: 'rgba(128,90,213,.7)' },
      { label: 'SLA Breach KP',   data: slakp, backgroundColor: 'rgba(229,62,62,.7)' },
      { label: 'SLA Breach Wil',  data: slawil, backgroundColor: 'rgba(237,137,54,.7)' }
    ]},
    options: { plugins: { legend: { position: 'bottom' } }, scales: { y: { beginAtZero: true } }, responsive: true }
  });

  // --- Chart: Donut KP vs Wilayah ---
  const totKP  = sumR(reports, r => r.kp.masuk);
  const totWil = sumR(reports, r => r.wilayah.masuk);
  destroyChart('chart-donut');
  charts['chart-donut'] = new Chart(document.getElementById('chart-donut'), {
    type: 'doughnut',
    data: {
      labels: ['PKTI KP', 'PKTI Wilayah'],
      datasets: [{ data: [totKP, totWil], backgroundColor: ['#1a56db', '#ed8936'], borderWidth: 2 }]
    },
    options: { plugins: { legend: { position: 'bottom' } }, cutout: '65%', responsive: true }
  });

  // --- Chart: Monitor Status ---
  const mons = reports.flatMap(r => Object.values(r.monitoring));
  const normalC   = mons.filter(m => m.status === 'Normal').length;
  const gangguanC = mons.filter(m => m.status === 'Gangguan').length;
  const downC     = mons.filter(m => m.status === 'Down').length;
  destroyChart('chart-monitor');
  charts['chart-monitor'] = new Chart(document.getElementById('chart-monitor'), {
    type: 'doughnut',
    data: {
      labels: ['Normal', 'Gangguan', 'Down'],
      datasets: [{ data: [normalC, gangguanC, downC], backgroundColor: ['#38a169', '#d69e2e', '#e53e3e'], borderWidth: 2 }]
    },
    options: { plugins: { legend: { position: 'bottom' } }, cutout: '65%', responsive: true }
  });

  // --- Table ---
  const tbody = document.getElementById('dash-table-body');
  if (!reports.length) {
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;color:#a0aec0;padding:30px">Belum ada data</td></tr>';
    return;
  }
  tbody.innerHTML = reports.map(r => {
    const monOK = Object.values(r.monitoring).every(m => m.status === 'Normal');
    return `<tr>
      <td><strong>${formatDate(r.tanggal)}</strong></td>
      <td>${r.kp.masuk}</td>
      <td><span class="badge badge-yellow">${r.kp.outstanding}</span></td>
      <td><span class="badge ${r.kp.sla > 0 ? 'badge-red' : 'badge-green'}">${r.kp.sla}</span></td>
      <td>${r.wilayah.masuk}</td>
      <td><span class="badge badge-yellow">${r.wilayah.outstanding}</span></td>
      <td><span class="badge ${r.wilayah.sla > 0 ? 'badge-red' : 'badge-green'}">${r.wilayah.sla}</span></td>
      <td><span class="badge ${monOK ? 'badge-green' : 'badge-red'}">${monOK ? '✅ Normal' : '⚠️ Gangguan'}</span></td>
    </tr>`;
  }).join('');
}

// ---- Download Excel ----
function downloadExcel() {
  const reports = getFilteredReports();
  if (!reports.length) { showToast('⚠️ Tidak ada data untuk diunduh', 'error'); return; }
  const from = document.getElementById('dash-from').value;
  const to   = document.getElementById('dash-to').value;
  const wb   = XLSX.utils.book_new();

  // Sheet 1: Rekapitulasi
  const ws1Data = [
    ['PKTI DAILY REPORT — REKAPITULASI'],
    [`Periode: ${from} s/d ${to}`],
    [`Dicetak: ${new Date().toLocaleDateString('id-ID')}`],
    [],
    ['STATISTIK UTAMA', ''],
    ['Total Tiket Masuk',          sumR(reports, r => r.kp.masuk + r.wilayah.masuk)],
    ['Outstanding Terakhir (KP+Wil)', reports.length ? reports[reports.length-1].kp.outstanding + reports[reports.length-1].wilayah.outstanding : 0],
    ['Total SLA Breached',         sumR(reports, r => r.kp.sla + r.wilayah.sla)],
    ['Jumlah Laporan',             reports.length],
    ['Rata-rata Tiket Masuk/Hari', reports.length ? Math.round(sumR(reports, r => r.kp.masuk + r.wilayah.masuk) / reports.length) : 0],
    [],
    ['DETAIL HARIAN'],
    ['Tanggal','KP Masuk','KP Outstanding','KP SLA','KP Unassigned','Wil Masuk','Wil Outstanding','Wil SLA','Monitor RS','Monitor Antrian','Monitor Algo','Monitor Noka','Action'],
    ...reports.map(r => [
      r.tanggal, r.kp.masuk, r.kp.outstanding, r.kp.sla, r.kp.unassigned,
      r.wilayah.masuk, r.wilayah.outstanding, r.wilayah.sla,
      r.monitoring.rs.status, r.monitoring.antrian.status, r.monitoring.algo.status, r.monitoring.noka.status,
      r.action
    ])
  ];
  const ws1 = XLSX.utils.aoa_to_sheet(ws1Data);
  ws1['!cols'] = Array(13).fill({ wch: 20 });
  XLSX.utils.book_append_sheet(wb, ws1, 'Rekapitulasi');

  // Sheet 2: Data Lengkap
  const ws2Data = [
    ['ID','Tanggal','Author','KP Masuk','KP OS','KP SLA','KP Unassigned',
     'Isu Kepesertaan','Isu Pelayanan','Isu Keuangan','Isu Non-Core',
     'Wil Masuk','Wil OS','Wil SLA',
     'Wil1 Nama','Wil1 Tiket','Wil2 Nama','Wil2 Tiket','Wil3 Nama','Wil3 Tiket','Isu Wilayah',
     'Mon RS','Cat RS','Mon Antrian','Cat Antrian','Mon Algo','Cat Algo','Mon Noka','Cat Noka',
     'Action','Catatan'],
    ...reports.map(r => [
      r.id, r.tanggal, r.author, r.kp.masuk, r.kp.outstanding, r.kp.sla, r.kp.unassigned,
      r.isu.kepesertaan, r.isu.pelayanan, r.isu.keuangan, r.isu.noncore,
      r.wilayah.masuk, r.wilayah.outstanding, r.wilayah.sla,
      r.wilayah.highlights[0]?.name || '', r.wilayah.highlights[0]?.val || 0,
      r.wilayah.highlights[1]?.name || '', r.wilayah.highlights[1]?.val || 0,
      r.wilayah.highlights[2]?.name || '', r.wilayah.highlights[2]?.val || 0,
      r.wilayah.isu.join(', '),
      r.monitoring.rs.status,      r.monitoring.rs.note,
      r.monitoring.antrian.status, r.monitoring.antrian.note,
      r.monitoring.algo.status,    r.monitoring.algo.note,
      r.monitoring.noka.status,    r.monitoring.noka.note,
      r.action, r.catatan
    ])
  ];
  const ws2 = XLSX.utils.aoa_to_sheet(ws2Data);
  XLSX.utils.book_append_sheet(wb, ws2, 'Data Lengkap');

  XLSX.writeFile(wb, `PKTI_Report_${from}_sd_${to}.xlsx`);
  showToast('📥 File Excel berhasil diunduh!');
}

// ---- Download PDF ----
function downloadPDF() {
  const reports = getFilteredReports();
  if (!reports.length) { showToast('⚠️ Tidak ada data untuk diunduh', 'error'); return; }
  const from = document.getElementById('dash-from').value;
  const to   = document.getElementById('dash-to').value;

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF('l', 'mm', 'a4');

  // Header
  doc.setFillColor(26, 86, 219);
  doc.rect(0, 0, 297, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16); doc.setFont(undefined, 'bold');
  doc.text('PKTI DAILY REPORT — REKAPITULASI', 14, 14);
  doc.setFontSize(10); doc.setFont(undefined, 'normal');
  doc.text(`Periode: ${formatDate(from)} s/d ${formatDate(to)}    |    Dicetak: ${new Date().toLocaleDateString('id-ID')}`, 14, 20);

  // Tabel Statistik
  const totalMasuk = sumR(reports, r => r.kp.masuk + r.wilayah.masuk);
  const lastR  = reports[reports.length - 1];
  const lastOS = lastR ? lastR.kp.outstanding + lastR.wilayah.outstanding : 0;
  const totalSLA = sumR(reports, r => r.kp.sla + r.wilayah.sla);

  doc.autoTable({
    startY: 28,
    head: [['Metrik', 'Nilai', 'Keterangan']],
    body: [
      ['Total Tiket Masuk',              totalMasuk,                               `${reports.length} laporan`],
      ['Outstanding Terakhir (KP+Wil)',  lastOS,                                   'Per tanggal terakhir'],
      ['Total SLA Breached',             totalSLA,                                 totalSLA === 0 ? 'Dalam batas normal' : 'Perlu perhatian'],
      ['Rata-rata Tiket Masuk/Hari',     Math.round(totalMasuk / (reports.length || 1)), 'KP + Wilayah'],
    ],
    theme: 'grid', tableWidth: 120,
    headStyles:  { fillColor: [26, 86, 219], fontStyle: 'bold' },
    bodyStyles:  { fontSize: 10 },
    columnStyles: { 1: { halign: 'center', fontStyle: 'bold' }, 2: { textColor: [100, 100, 100] } },
  });

  // Tabel Rekap Harian
  doc.autoTable({
    startY: doc.lastAutoTable.finalY + 10,
    head: [['Tanggal', 'Masuk KP', 'OS KP', 'SLA KP', 'Masuk Wil', 'OS Wil', 'SLA Wil', 'Monitor']],
    body: reports.map(r => [
      formatDate(r.tanggal),
      r.kp.masuk, r.kp.outstanding, r.kp.sla,
      r.wilayah.masuk, r.wilayah.outstanding, r.wilayah.sla,
      Object.values(r.monitoring).every(m => m.status === 'Normal') ? 'Normal' : 'Ada Gangguan'
    ]),
    theme: 'striped',
    headStyles:  { fillColor: [26, 86, 219], fontStyle: 'bold' },
    bodyStyles:  { fontSize: 9 },
    columnStyles: { 0: { cellWidth: 36 } },
    didParseCell: d => {
      if (d.section === 'body') {
        if (d.column.index === 7 && d.cell.raw === 'Ada Gangguan') d.cell.styles.textColor = [229, 62, 62];
        if (d.column.index === 7 && d.cell.raw === 'Normal')       d.cell.styles.textColor = [56, 161, 105];
        if ([3, 6].includes(d.column.index) && d.cell.raw > 0)     d.cell.styles.textColor = [229, 62, 62];
      }
    }
  });

  // Footer
  const pgCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pgCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8); doc.setTextColor(160, 160, 160);
    doc.text(`Halaman ${i} dari ${pgCount}  |  PKTI Daily Report System`, 14, doc.internal.pageSize.height - 6);
  }

  doc.save(`PKTI_Report_${from}_sd_${to}.pdf`);
  showToast('📄 File PDF berhasil diunduh!');
}
