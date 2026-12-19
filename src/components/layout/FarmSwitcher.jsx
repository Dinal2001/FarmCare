import { Warehouse } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useFarms } from '../../context/FarmsContext'

export const farmLabel = (t, farm) => farm.name || (farm.farmType ? t(`setup.${farm.farmType}`) : t('farms.main'))

/** Lets an owner switch between farms, or jump to Settings to add another. */
export default function FarmSwitcher({ className = '' }) {
  const { t } = useTranslation()
  const { multi, ready, farms, selected, select } = useFarms()
  const navigate = useNavigate()
  if (!multi || !ready || farms.length === 0) return null

  const onChange = (value) => {
    if (value === '__add') navigate('/settings')
    else select(value)
  }

  return (
    <label className={`items-center gap-2 text-sm ${className || 'flex'}`}>
      <Warehouse size={18} className="shrink-0 text-secondary" aria-hidden="true" />
      <span className="sr-only">{t('farms.switch')}</span>
      <select
        value={selected}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-11 max-w-44 min-w-0 cursor-pointer rounded-lg border border-line bg-card px-2 font-medium"
      >
        {farms.map((farm) => (
          <option key={farm.id} value={farm.id}>{farmLabel(t, farm)}</option>
        ))}
        <option value="__add">{t('farms.addAnother')}</option>
      </select>
    </label>
  )
}
