import { useEffect, useState } from 'react'
import { Trash2, UserPlus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../context/ToastContext'
import api from '../../services/api'
import Button from '../common/Button'
import Card from '../common/Card'
import ConfirmDialog from '../common/ConfirmDialog'
import Input from '../common/Input'

const EMPTY = { name: '', email: '', password: '' }

/** The owner creates and removes worker sign-ins here. */
export default function Workers() {
  const { t } = useTranslation()
  const showToast = useToast()
  const [workers, setWorkers] = useState(null)
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [removing, setRemoving] = useState(null)

  useEffect(() => {
    api
      .get('/workers')
      .then((response) => setWorkers(response.data))
      .catch(() => setErrors({ form: ['workers.loadFailed'] }))
  }, [])

  const bind = (name) => ({
    name,
    value: values[name],
    error: errors[name] ? t(...errors[name]) : undefined,
    autoComplete: 'off',
    onChange: (e) => {
      setValues((v) => ({ ...v, [name]: e.target.value }))
      setErrors({})
    },
  })

  const add = async (event) => {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    try {
      const { data } = await api.post('/workers', values)
      setWorkers((list) => [...(list ?? []), data])
      setValues(EMPTY)
      showToast('workers.added')
    } catch (error) {
      setErrors(error.response?.data?.errors ?? { form: ['forms.saveFailed'] })
    }
    setBusy(false)
  }

  const remove = async () => {
    try {
      await api.delete(`/workers/${removing.id}`)
      setWorkers((list) => list.filter((w) => w.id !== removing.id))
      setRemoving(null)
      showToast('workers.removed')
    } catch {
      setRemoving((w) => ({ ...w, error: t('forms.saveFailed') }))
    }
  }

  return (
    <Card title={t('workers.title')} subtitle={t('workers.note')}>
      {workers?.length === 0 && <p className="mb-3 text-sm text-muted">{t('workers.none')}</p>}
      {workers?.length > 0 && (
        <ul className="mb-4 divide-y divide-line">
          {workers.map((worker) => (
            <li key={worker.id} className="flex items-center justify-between gap-2 py-2">
              <span className="min-w-0">
                <span className="block text-sm font-semibold break-words">{worker.name}</span>
                <span className="block text-xs break-all text-muted">{worker.email}</span>
              </span>
              <button type="button" onClick={() => setRemoving(worker)} aria-label={`${t('workers.remove')} ${worker.name}`} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg text-danger hover:bg-page">
                <Trash2 size={18} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form noValidate onSubmit={add} className="space-y-3">
        <Input label={t('workers.name')} maxLength={60} {...bind('name')} />
        <Input label={t('login.email')} type="email" {...bind('email')} />
        <Input label={t('login.password')} type="text" hint={t('login.passwordHint')} {...bind('password')} />
        {errors.form && <p role="alert" className="text-sm font-medium text-danger">{t(...errors.form)}</p>}
        <Button type="submit" disabled={busy} className="disabled:opacity-60">
          <UserPlus size={18} aria-hidden="true" />
          {t(busy ? 'common.saving' : 'workers.add')}
        </Button>
      </form>
      {removing && (
        <ConfirmDialog
          title={t('workers.remove')}
          message={t('workers.removeConfirm', { name: removing.name })}
          confirmLabel={t('workers.remove')}
          variant="danger"
          error={removing.error}
          onConfirm={remove}
          onCancel={() => setRemoving(null)}
        />
      )}
    </Card>
  )
}
