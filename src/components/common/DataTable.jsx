import EmptyState from './EmptyState'

/** Columns: { key, label, align?, render?(row) }. Scrolls sideways if needed. */
export default function DataTable({ caption, columns, rows, emptyMessage }) {
  if (!rows.length) return <EmptyState message={emptyMessage} />
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="bg-secondary/10 text-primary">
            {columns.map((c) => (
              <th key={c.key} scope="col" className={`px-3 py-3 font-semibold first:rounded-l-xl last:rounded-r-xl ${c.align === 'right' ? 'text-right' : 'text-left'}`}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-line last:border-0">
              {columns.map((c) => (
                <td key={c.key} className={`px-3 py-2.5 whitespace-nowrap tabular-nums ${c.align === 'right' ? 'text-right' : ''}`}>
                  {c.render ? c.render(row) : row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
