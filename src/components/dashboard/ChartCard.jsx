import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ResponsiveContainer } from 'recharts'
import Card from '../common/Card'
import DataTable from '../common/DataTable'
import EmptyState from '../common/EmptyState'

/** Chart with a "show table" switch, so no value depends on reading the graphic. */
export default function ChartCard({ title, subtitle, legend, columns, rows, controls, className, children }) {
  const { t } = useTranslation()
  const [asTable, setAsTable] = useState(false)

  return (
    <Card
      title={title}
      subtitle={subtitle}
      className={className}
      action={
        <div className="flex flex-wrap gap-2">
          {controls}
        <button type="button" onClick={() => setAsTable(!asTable)} className="min-h-9 cursor-pointer rounded-lg border border-line px-3 text-xs font-medium hover:bg-page">
          {t(asTable ? 'charts.showChart' : 'charts.showTable')}
        </button>
        </div>
      }
    >
      {legend && !asTable && (
        <ul className="mb-2 flex gap-4 text-xs text-muted">
          {legend.map((item) => (
            <li key={item.label} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm" style={{ background: item.color }} />
              {item.label}
            </li>
          ))}
        </ul>
      )}
      {!rows.length ? (
        <EmptyState />
      ) : asTable ? (
        <div className="max-h-64 overflow-y-auto">
          <DataTable caption={title} columns={columns} rows={rows} />
        </div>
      ) : (
        <div className="h-64" role="img" aria-label={title}>
          <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
        </div>
      )}
    </Card>
  )
}
