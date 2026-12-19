import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useFarms } from '../../context/FarmsContext'
import { useToast } from '../../context/ToastContext'
import Button from '../common/Button'
import Card from '../common/Card'
import Input from '../common/Input'
import { farmLabel } from '../layout/FarmSwitcher'
import FarmTypePicker from './FarmTypePicker'

/** The owner can run more than one farm, for example a broiler farm and an egg farm. */
export default function Farms() {
  const { t } = useTranslation()
  const showToast = useToast()
  const { farms, selected, select, addFarm } = useFarms()
  const [name, setName] = useState('')
  const [farmType, setFarmType] = useState('')
  const [busy, setBusy] = useState(false)
  const [errorKey, setErrorKey] = useState(null)

  const add = async (event) => {
    event.preventDefault()
    if (!farmType) return setErrorKey('errors.required')
    setBusy(true)
    setErrorKey(null)
    try {
      await addFarm(name, farmType)
      setName('')
      setFarmType('')
      showToast('farms.added')
    } catch (error) {
      setErrorKey(error.response?.data?.errors?.form?.[0] ?? 'forms.saveFailed')
    }
    setBusy(false)
  }

  return (
    <Card title={t('farms.title')} subtitle={t('farms.note')} className="lg:col-span-2">
      <ul className="mb-4 divide-y divide-line">
        {farms.map((farm) => (
          <li key={farm.id} className="flex items-center justify-between gap-2 py-2">
            <span className="min-w-0">
              <span className="block text-sm font-semibold break-words">{farmLabel(t, farm)}</span>
              <span className="block text-xs text-muted">{farm.farmType ? t(`setup.${farm.farmType}`) : t('farms.notChosen')}</span>
            </span>
            {farm.id === selected ? (
              <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-white">{t('farms.current')}</span>
            ) : (
              <Button variant="outline" onClick={() => select(farm.id)}>{t('farms.open')}</Button>
            )}
          </li>
        ))}
      </ul>
      <form noValidate onSubmit={add} className="space-y-3">
        <Input label={t('farms.name')} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
        <FarmTypePicker value={farmType} onPick={(type) => { setFarmType(type); setErrorKey(null) }} disabled={busy} />
        {errorKey && <p role="alert" className="text-sm font-medium text-danger">{t(errorKey)}</p>}
        <Button type="submit" disabled={busy} className="disabled:opacity-60">
          <Plus size={18} aria-hidden="true" />
          {t(busy ? 'common.saving' : 'farms.add')}
        </Button>
      </form>
    </Card>
  )
}
