import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'
import { useFarmData } from '../../context/FarmDataContext'
import { useFarms } from '../../context/FarmsContext'
import Button from '../common/Button'
import Card from '../common/Card'
import FarmTypePicker from './FarmTypePicker'

/** Shown in place of the pages until the owner has chosen what kind of farm this is. */
export default function FarmTypeSetup() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { chooseFarmType } = useFarmData()
  const { refresh } = useFarms()
  const [choice, setChoice] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  if (user.role !== 'owner') {
    return (
      <Card className="mx-auto max-w-lg text-center">
        <p role="status" className="text-sm">{t('setup.waiting')}</p>
      </Card>
    )
  }

  const save = async () => {
    setBusy(true)
    setFailed(false)
    try {
      await chooseFarmType(choice)
      refresh()
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  return (
    <Card title={t('setup.title')} subtitle={t('setup.subtitle')} className="mx-auto max-w-2xl">
      <div className="space-y-4">
        <FarmTypePicker value={choice} onPick={setChoice} disabled={busy} />
        {failed && <p role="alert" className="text-sm font-medium text-danger">{t('forms.saveFailed')}</p>}
        <Button onClick={save} disabled={!choice || busy} className="disabled:opacity-60">
          {t(busy ? 'common.saving' : 'setup.continue')}
        </Button>
      </div>
    </Card>
  )
}
