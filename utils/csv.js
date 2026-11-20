// Escape spreadsheet formulas, quotes, and separators consistently.
export function rowsToCsv(rows) {
  const csvCell = (value) => {
    let text = String(value ?? "");

    if (/^\s*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text)) {
      text = "'" + text;
    }

    return `"${text.replaceAll('"', '""')}"`;
  };

  const csv = rows
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n");

  return csv;
}
