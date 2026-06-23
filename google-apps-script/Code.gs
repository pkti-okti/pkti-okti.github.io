// ============================================================
// PKTI Daily Report — Google Apps Script
// ============================================================
// CARA SETUP:
//   1. Buka Google Spreadsheet → Extensions → Apps Script
//   2. Hapus semua kode yang ada, paste seluruh file ini
//   3. Klik Deploy → New Deployment → Web App
//      - Execute as : Me
//      - Who has access : Anyone
//   4. Klik Deploy, salin URL yang diberikan
//   5. Tempelkan URL tersebut di halaman Pengaturan aplikasi
// ============================================================

const SHEET_NAME = 'PKTI_Reports';

/**
 * Ambil atau buat sheet PKTI_Reports.
 * Jika baru dibuat, baris header ditambahkan secara otomatis.
 */
function getOrCreateSheet() {
  const ss    = SpreadsheetApp.getActiveSpreadsheet();
  let   sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    const headers = [
      'id', 'tanggal', 'author',
      'kp_masuk', 'kp_outstanding', 'kp_sla', 'kp_unassigned',
      'isu_kepesertaan', 'isu_pelayanan', 'isu_keuangan', 'isu_noncore',
      'wil_masuk', 'wil_outstanding', 'wil_sla',
      'wil1_name', 'wil1_val', 'wil2_name', 'wil2_val', 'wil3_name', 'wil3_val',
      'wil_isu',
      'mon_rs', 'mon_rs_note',
      'mon_antrian', 'mon_antrian_note',
      'mon_algo', 'mon_algo_note',
      'mon_noka', 'mon_noka_note',
      'action_items', 'catatan'
    ];
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length)
      .setBackground('#1a56db')
      .setFontColor('white')
      .setFontWeight('bold');
    sheet.setFrozenRows(1);
  }

  return sheet;
}

/** Helper: kembalikan JSON response */
function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ============================================================
// GET  — ambil semua baris sebagai array of objects
// ============================================================
function doGet(e) {
  const sheet = getOrCreateSheet();
  const data  = sheet.getDataRange().getValues();

  if (data.length <= 1) return jsonOut({ data: [] });

  const headers = data[0];
  const rows    = data.slice(1).map(row => {
    const obj = {};
    headers.forEach((h, i) => { obj[h] = row[i]; });
    return obj;
  });

  return jsonOut({ data: rows });
}

// ============================================================
// POST — tambah atau hapus baris
//   body.action === 'add'    → tambah baris baru
//   body.action === 'delete' → hapus baris berdasarkan id
// ============================================================
function doPost(e) {
  const body  = JSON.parse(e.postData.contents);
  const sheet = getOrCreateSheet();

  // --- Tambah laporan ---
  if (body.action === 'add') {
    const d       = body.data;
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    const row     = headers.map(h => (d[h] !== undefined ? d[h] : ''));
    sheet.appendRow(row);
    return jsonOut({ success: true });
  }

  // --- Hapus laporan berdasarkan id ---
  if (body.action === 'delete') {
    const data = sheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(body.id)) {
        sheet.deleteRow(i + 1);
        return jsonOut({ success: true });
      }
    }
    return jsonOut({ success: false, error: 'Row not found' });
  }

  return jsonOut({ success: false, error: 'Unknown action' });
}
