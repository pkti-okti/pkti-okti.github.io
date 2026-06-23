// ============================================================
// PKTI Daily Report — Constants
// ============================================================

const DB_KEY     = 'pkti_reports_v2';
const GS_URL_KEY = 'pkti_gs_url';

/** Urutan kolom untuk flat row di Google Sheets */
const HEADERS = [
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

/** Kode Google Apps Script — ditampilkan di halaman Pengaturan */
const GS_SCRIPT = `// PKTI Daily Report — Google Apps Script
// Paste kode ini di Extensions > Apps Script dalam Google Spreadsheet Anda

const SHEET_NAME = 'PKTI_Reports';

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    const headers = ['id','tanggal','author','kp_masuk','kp_outstanding','kp_sla','kp_unassigned',
      'isu_kepesertaan','isu_pelayanan','isu_keuangan','isu_noncore',
      'wil_masuk','wil_outstanding','wil_sla',
      'wil1_name','wil1_val','wil2_name','wil2_val','wil3_name','wil3_val','wil_isu',
      'mon_rs','mon_rs_note','mon_antrian','mon_antrian_note',
      'mon_algo','mon_algo_note','mon_noka','mon_noka_note',
      'action_items','catatan'];
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length)
      .setBackground('#1a56db').setFontColor('white').setFontWeight('bold');
  }
  return sheet;
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  const sheet = getOrCreateSheet();
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return jsonOut({ data: [] });
  const headers = data[0];
  const rows = data.slice(1).map(row => {
    const obj = {};
    headers.forEach((h, i) => { obj[h] = row[i]; });
    return obj;
  });
  return jsonOut({ data: rows });
}

function doPost(e) {
  const body = JSON.parse(e.postData.contents);
  const sheet = getOrCreateSheet();

  if (body.action === 'add') {
    const d = body.data;
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    const row = headers.map(h => (d[h] !== undefined ? d[h] : ''));
    sheet.appendRow(row);
    return jsonOut({ success: true });
  }

  if (body.action === 'delete') {
    const data = sheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(body.id)) {
        sheet.deleteRow(i + 1);
        return jsonOut({ success: true });
      }
    }
    return jsonOut({ success: false, error: 'Not found' });
  }

  return jsonOut({ success: false, error: 'Unknown action' });
}`;
