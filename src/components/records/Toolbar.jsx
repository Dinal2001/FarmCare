import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useFarmData } from '../../context/FarmDataContext'
import Button from '../common/Button'
import Input from '../common/Input'
import Select from '../common/Select'

export function BatchFilter({ value, onChange }) {
  const { t } = useTranslation()
  const { data } = useFarmData()
  return (
    <Select
      label={t('fields.batch')}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      options={[{ value: '', label: t('common.allBatches') }, ...data.batches.map((b) => ({ value: b.id, label: `${b.code} – ${b.name}` }))]}
    />
  )
}

export function DateFilter({ label, value, onChange }) {
  return <Input label={label} type="date" value={value} onChange={(e) => onChange(e.target.value)} />
}

/** A record always belongs to a batch, so adding waits for an active one. */
export function AddButton({ label, onClick }) {
  const { t } = useTranslation()
  const { data } = useFarmData()
  const canAdd = data.batches.some((b) => b.status === 'active')
  return (
    <div className="flex flex-col items-start gap-1">
      <Button onClick={onClick} disabled={!canAdd} className="disabled:cursor-not-allowed disabled:opacity-50">
        <Plus size={18} aria-hidden="true" />
        {label}
      </Button>
      {!canAdd && <span className="text-xs text-muted">{t('common.needBatch')}</span>}
    </div>
  )
}

export function Tabs({ tabs, active, onChange }) {
  return (
    <div role="group" className="flex flex-wrap gap-2">
      {tabs.map((tab) => (
        <Button key={tab.id} variant={active === tab.id ? 'primary' : 'outline'} aria-pressed={active === tab.id} onClick={() => onChange(tab.id)}>
          {tab.label}
        </Button>
      ))}
    </div>
  )
}

export const filterRows = (rows, { batchId, from, to }) =>
  rows.filter((r) => (!batchId || r.batchId === batchId) && (!from || r.date >= from) && (!to || r.date <= to))
