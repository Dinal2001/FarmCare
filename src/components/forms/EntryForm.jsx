import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { feedAvailableFor } from '../../../shared/calculations'
import { useFarmData } from '../../context/FarmDataContext'
import { useToast } from '../../context/ToastContext'
import { formatMoney, formatNumber, todayISO } from '../../utils/format'
import Button from '../common/Button'
import Input from '../common/Input'
import Modal from '../common/Modal'
import Select from '../common/Select'
import { getForm } from './formConfig'

/** Adds a record to `collection`, or edits `record` when one is given. */
export default function EntryForm({ collection, record, onClose }) {
  const { t } = useTranslation()
  const { data, addItem, updateItem, isSampleData } = useFarmData()
  const showToast = useToast()
  const config = getForm(collection, data.farmType)
  const layer = data.farmType === 'layer'
  const isBatch = collection === 'batches'
  const batchOptions = data.batches.filter((b) => b.status === 'active' || b.id === record?.batchId)

  const [values, setValues] = useState(() => {
    const base = isBatch ? {} : { date: record?.date ?? todayISO(), batchId: record?.batchId ?? batchOptions.at(-1)?.id ?? '' }
    for (const field of config.fields) {
      const fallback = field.today ? todayISO() : (field.initial ?? '')
      base[field.name] = record ? String(record[field.name] ?? '') : fallback
    }
    // A sale saved with a price has a calculated total; do not ask for both.
    if (collection === 'sales' && (base.pricePerKg ?? base.unitPrice ?? '') !== '') base.total = ''
    if (isBatch && record) base.status = record.status
    return base
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)

  const bind = (name) => ({
    name,
    value: values[name],
    error: errors[name] && t(...errors[name]),
    onChange: (e) => {
      setValues((v) => ({ ...v, [name]: e.target.value }))
      setErrors(({ [name]: _field, form: _form, ...rest }) => rest)
    },
  })

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setSaveFailed(false)
    try {
      if (record) await updateItem(collection, record.id, values)
      else await addItem(collection, values)
      showToast(isSampleData ? 'forms.savedDemo' : 'forms.saved')
      onClose()
    } catch (error) {
      const found = error.response?.data?.errors
      if (found) setErrors(found)
      else setSaveFailed(true)
      setSaving(false)
    }
  }

  // Shows what can be used before Save is pressed.
  let feedHint
  if (collection === 'dailyRecords' && values.feedType && values.date) {
    const others = data.dailyRecords.filter((r) => r.id !== record?.id)
    const available = feedAvailableFor(values.feedType, values.date, data.feedPurchases, others)
    feedHint = t('forms.availableOn', { kg: formatNumber(Math.max(available, 0), 1), date: values.date })
  }

  const saleTotal = layer
    ? Math.round((Number(values.quantity) || 0) * (Number(values.unitPrice) || 0))
    : Math.round((Number(values.quantity) || 0) * (Number(values.avgWeightKg) || 0) * (Number(values.pricePerKg) || 0))
  const formError = errors.form ? t(...errors.form) : saveFailed ? t('forms.saveFailed') : null

  return (
    <Modal title={t(record ? config.editKey : config.addKey)} onClose={onClose}>
      <form onSubmit={submit} noValidate className="grid gap-3 sm:grid-cols-2">
        {!isBatch && (
          <>
            <Input label={t('fields.date')} type="date" max={todayISO()} {...bind('date')} />
            <Select label={t('fields.batch')} options={batchOptions.map((b) => ({ value: b.id, label: `${b.code} – ${b.name}` }))} {...bind('batchId')} />
          </>
        )}
        {config.fields.map(({ name, labelKey, type, options, optionPrefix, initial: _initial, today, ...rest }) =>
          type === 'select' ? (
            <Select key={name} label={t(labelKey)} options={options.map((o) => ({ value: o, label: o ? t(`${optionPrefix}.${o}`) : t('common.choose') }))} {...bind(name)} />
          ) : (
            <Input key={name} label={t(labelKey)} type={type} {...(today && { max: todayISO() })} {...rest} {...bind(name)} {...(name === 'feedKg' && { hint: feedHint })} />
          ),
        )}
        {collection === 'sales' && saleTotal > 0 && (
          <p className="rounded-lg bg-page px-3 py-2 text-sm sm:col-span-2">
            {t('fields.totalAmount')}: <strong>{formatMoney(saleTotal)}</strong>
          </p>
        )}
        {config.hintKey && <p className="text-xs text-muted sm:col-span-2">{t(config.hintKey)}</p>}
        {isSampleData && <p className="text-xs text-muted sm:col-span-2">{t('forms.notPermanent')}</p>}
        {formError && <p role="alert" className="text-sm font-medium text-danger sm:col-span-2">{formError}</p>}
        <div className="flex justify-end gap-2 sm:col-span-2">
          <Button variant="outline" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" disabled={saving} className="disabled:opacity-60">{t(saving ? 'common.saving' : 'common.save')}</Button>
        </div>
      </form>
    </Modal>
  )
}
