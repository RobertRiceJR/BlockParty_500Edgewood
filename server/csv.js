// Minimal CSV writer: quotes any field containing a comma, quote, or newline.
function csvField(value) {
  const s = value === null || value === undefined ? '' : String(value);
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
