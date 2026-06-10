const SPREADSHEET_ID = '';
const RECORD_SHEET = 'Rekod';
const OPTION_SHEET = 'Pilihan';
const PROPERTY_SPREADSHEET_ID = 'PBD_SPREADSHEET_ID';

const RECORD_HEADERS = [
  'id',
  'tahun',
  'nama_murid',
  'kelas',
  'pbd_pertengahan',
  'pbd_akhir',
  'uasa',
  'created_at',
  'updated_at'
];

const OPTION_HEADERS = ['type', 'value'];

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Sistem Analisa PBD Matematik')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function setupPbdSpreadsheet() {
  const ss = getSpreadsheet_();
  ensureSheets_(ss);
  Logger.log('PBD spreadsheet: ' + ss.getUrl());
  return ss.getUrl();
}

function bootstrap() {
  const ss = getSpreadsheet_();
  ensureSheets_(ss);
  return {
    records: getRecords(),
    options: getOptions(),
    spreadsheetUrl: ss.getUrl()
  };
}

function getRecords() {
  const sheet = getSheet_(RECORD_SHEET, RECORD_HEADERS);
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];

  const headers = values[0].map(String);
  return values.slice(1)
    .filter(row => row.some(cell => cell !== ''))
    .map(row => {
      const item = {};
      headers.forEach((header, index) => {
        item[header] = row[index] === null || row[index] === undefined ? '' : String(row[index]);
      });
      item.__backendId = item.id;
      return item;
    });
}

function getOptions() {
  const records = getRecords();
  const sheet = getSheet_(OPTION_SHEET, OPTION_HEADERS);
  const values = sheet.getDataRange().getValues();

  const options = {
    tahun: new Set(),
    kelas: new Set(),
    nama_murid: new Set()
  };

  values.slice(1).forEach(row => {
    const type = String(row[0] || '').trim();
    const value = String(row[1] || '').trim();
    if (options[type] && value) options[type].add(value);
  });

  records.forEach(record => {
    if (record.tahun) options.tahun.add(String(record.tahun));
    if (record.kelas) options.kelas.add(String(record.kelas));
    if (record.nama_murid) options.nama_murid.add(String(record.nama_murid));
  });

  return {
    tahun: Array.from(options.tahun).sort((a, b) => Number(a) - Number(b) || a.localeCompare(b)),
    kelas: Array.from(options.kelas).sort((a, b) => a.localeCompare(b)),
    nama_murid: Array.from(options.nama_murid).sort((a, b) => a.localeCompare(b))
  };
}

function createRecord(record) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getSheet_(RECORD_SHEET, RECORD_HEADERS);
    const now = new Date().toISOString();
    const clean = normalizeRecord_(record);
    clean.id = Utilities.getUuid();
    clean.created_at = now;
    clean.updated_at = now;

    sheet.appendRow(RECORD_HEADERS.map(header => clean[header] || ''));
    syncOptionsFromRecord_(clean);
    return { isOk: true, record: clean };
  } catch (err) {
    return { isOk: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

function updateRecord(record) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (!record || !record.id) throw new Error('ID rekod tidak dijumpai.');

    const sheet = getSheet_(RECORD_SHEET, RECORD_HEADERS);
    const values = sheet.getDataRange().getValues();
    const idColumn = RECORD_HEADERS.indexOf('id');
    const rowIndex = values.findIndex((row, index) => index > 0 && String(row[idColumn]) === String(record.id));
    if (rowIndex === -1) throw new Error('Rekod tidak dijumpai.');

    const oldRow = values[rowIndex];
    const oldRecord = {};
    RECORD_HEADERS.forEach((header, index) => {
      oldRecord[header] = oldRow[index] === null || oldRow[index] === undefined ? '' : String(oldRow[index]);
    });

    const clean = { ...oldRecord, ...normalizeRecord_(record), id: oldRecord.id };
    clean.created_at = oldRecord.created_at || new Date().toISOString();
    clean.updated_at = new Date().toISOString();

    sheet.getRange(rowIndex + 1, 1, 1, RECORD_HEADERS.length)
      .setValues([RECORD_HEADERS.map(header => clean[header] || '')]);
    syncOptionsFromRecord_(clean);
    return { isOk: true, record: clean };
  } catch (err) {
    return { isOk: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

function deleteRecord(recordOrId) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const id = typeof recordOrId === 'string' ? recordOrId : recordOrId && (recordOrId.id || recordOrId.__backendId);
    if (!id) throw new Error('ID rekod tidak dijumpai.');

    const sheet = getSheet_(RECORD_SHEET, RECORD_HEADERS);
    const values = sheet.getDataRange().getValues();
    const idColumn = RECORD_HEADERS.indexOf('id');
    const rowIndex = values.findIndex((row, index) => index > 0 && String(row[idColumn]) === String(id));
    if (rowIndex === -1) throw new Error('Rekod tidak dijumpai.');

    sheet.deleteRow(rowIndex + 1);
    return { isOk: true };
  } catch (err) {
    return { isOk: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

function getSpreadsheet_() {
  const props = PropertiesService.getScriptProperties();
  const savedId = props.getProperty(PROPERTY_SPREADSHEET_ID);
  const configuredId = SPREADSHEET_ID.trim();

  if (configuredId) {
    props.setProperty(PROPERTY_SPREADSHEET_ID, configuredId);
    return SpreadsheetApp.openById(configuredId);
  }

  if (savedId) {
    return SpreadsheetApp.openById(savedId);
  }

  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) {
    props.setProperty(PROPERTY_SPREADSHEET_ID, active.getId());
    return active;
  }

  const created = SpreadsheetApp.create('Data Sistem Analisa PBD Matematik');
  props.setProperty(PROPERTY_SPREADSHEET_ID, created.getId());
  return created;
}

function ensureSheets_(ss) {
  const recordSheet = ss.getSheetByName(RECORD_SHEET) || ss.insertSheet(RECORD_SHEET);
  ensureHeader_(recordSheet, RECORD_HEADERS);

  const optionSheet = ss.getSheetByName(OPTION_SHEET) || ss.insertSheet(OPTION_SHEET);
  ensureHeader_(optionSheet, OPTION_HEADERS);
  seedDefaultOptions_(optionSheet);
}

function getSheet_(name, headers) {
  const ss = getSpreadsheet_();
  ensureSheets_(ss);
  const sheet = ss.getSheetByName(name);
  ensureHeader_(sheet, headers);
  return sheet;
}

function ensureHeader_(sheet, headers) {
  const firstRow = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
  const hasHeader = headers.every((header, index) => firstRow[index] === header);
  if (!hasHeader) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  }
}

function seedDefaultOptions_(sheet) {
  if (sheet.getLastRow() > 1) return;

  const rows = [];
  for (let year = 2023; year <= 2035; year++) {
    rows.push(['tahun', String(year)]);
  }
  ['4 Bestari', '4 Cekal', '5 Bestari', '5 Cekal', '6 Bestari', '6 Cekal']
    .forEach(kelas => rows.push(['kelas', kelas]));

  sheet.getRange(2, 1, rows.length, OPTION_HEADERS.length).setValues(rows);
}

function normalizeRecord_(record) {
  const tahun = String(record.tahun || '').trim();
  const nama = String(record.nama_murid || '').trim();
  const kelas = String(record.kelas || '').trim();
  const pbdPertengahan = String(record.pbd_pertengahan || '').trim();
  const pbdAkhir = String(record.pbd_akhir || '').trim();
  const uasa = String(record.uasa || '').trim().toUpperCase();

  if (!tahun || !nama || !kelas) {
    throw new Error('Tahun, nama murid, dan kelas wajib diisi.');
  }
  if (pbdPertengahan && !/^[1-6]$/.test(pbdPertengahan)) {
    throw new Error('PBD Pertengahan mesti TP 1 hingga TP 6.');
  }
  if (pbdAkhir && !/^[1-6]$/.test(pbdAkhir)) {
    throw new Error('PBD Akhir mesti TP 1 hingga TP 6.');
  }
  if (uasa && !/^[A-F]$/.test(uasa)) {
    throw new Error('Gred UASA mesti A hingga F.');
  }

  return {
    tahun,
    nama_murid: nama,
    kelas,
    pbd_pertengahan: pbdPertengahan,
    pbd_akhir: pbdAkhir,
    uasa
  };
}

function syncOptionsFromRecord_(record) {
  const sheet = getSheet_(OPTION_SHEET, OPTION_HEADERS);
  const existing = new Set(sheet.getDataRange().getValues().slice(1)
    .map(row => `${String(row[0]).trim()}|${String(row[1]).trim()}`));
  const rows = [
    ['tahun', record.tahun],
    ['kelas', record.kelas],
    ['nama_murid', record.nama_murid]
  ].filter(row => row[1] && !existing.has(`${row[0]}|${row[1]}`));

  if (rows.length) {
    sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, OPTION_HEADERS.length).setValues(rows);
  }
}
