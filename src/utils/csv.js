function escapeCell(value) {
  const text = value === null || value === undefined ? '' : String(value)
  const needsQuotes = /[",\n\r]/.test(text)
  const escaped = text.replace(/"/g, '""')
  return needsQuotes ? `"${escaped}"` : escaped
}

export function toCsv(rows, columns) {
  const header = columns.map(column => escapeCell(column.label)).join(',')
  const body = rows.map(row =>
    columns.map(column => escapeCell(row[column.key])).join(',')
  )

  return `\uFEFF${[header, ...body].join('\r\n')}`
}

export function downloadCsv(filename, content) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')

  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}

export function timestampedFilename(prefix) {
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
  return `${prefix}-${stamp}.csv`
}
