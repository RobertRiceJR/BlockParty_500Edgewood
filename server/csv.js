// Minimal CSV writer: quotes any field containing a comma, quote, or newline,
// and neutralizes spreadsheet formula injection.
//
// A cell whose value begins with = + - @ (or a leading tab / CR) is interpreted
// as a formula by Excel and Google Sheets, so neighbor-supplied text like
// =HYPERLINK(...) would execute when the host opens the roster. We prefix such
// cells with a single quote, the standard CSV mitigation, which forces the
// spreadsheet to treat the cell as literal text. The apostrophe is not shown
// as part of the value once imported.
function csvField(value) {
  let s = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function csvRow(values) {
  return values.map(csvField).join(',') + '\r\n';
}

function csvTable(columns, rows) {
  let out = csvRow(columns);
  for (const row of rows) {
    out += csvRow(columns.map((col) => row[col]));
  }
  return out;
}

module.exports = { csvField, csvRow, csvTable };
