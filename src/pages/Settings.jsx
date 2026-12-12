import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import ConfirmDialog from '../components/common/ConfirmDialog'
import Input from '../components/common/Input'
import LanguageSwitcher from '../components/layout/LanguageSwitcher'
import PageHeader from '../components/layout/PageHeader'
import { useAuth } from '../context/AuthContext'
import { useFarmData } from '../context/FarmDataContext'
import { useToast } from '../context/ToastContext'

function Account() {
  const { t } = useTranslation()
  const { user, rename, sendPasswordEmail } = useAuth()
  const showToast = useToast()
  const [name, setName] = useState(user.name)
  const [errorKey, setErrorKey] = useState(null)

  const run = async (action, doneKey) => {
    setErrorKey(null)
    try {
      await action()
      showToast(doneKey)
    } catch {
      setErrorKey('forms.saveFailed')
    }
  }

  return (
    <Card title={t('settings.account')} subtitle={user.email}>
      <form
        noValidate
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim()) return setErrorKey('errors.required')
          run(() => rename(name.trim()), 'forms.saved')
        }}
      >
        <Input label={t('login.name')} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
        {errorKey && <p role="alert" className="text-sm font-medium text-danger">{t(errorKey)}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit">{t('common.save')}</Button>
          <Button variant="outline" onClick={() => run(sendPasswordEmail, 'settings.passwordSent')}>{t('settings.changePassword')}</Button>
        </div>
      </form>
    </Card>
  )
}

export default function Settings() {
  const { t } = useTranslation()
  const { isDemo } = useAuth()
  const { reset } = useFarmData()
  const showToast = useToast()
  const [confirming, setConfirming] = useState(false)

  return (
    <div className="space-y-4">
      <PageHeader title={t('nav.settings')} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={t('topbar.language')} subtitle={t('settings.languageNote')}>
          <div className="flex">
            <LanguageSwitcher />
          </div>
        </Card>
        {isDemo ? (
          <Card title={t('settings.demoTitle')} subtitle={t('common.sampleBanner')}>
            <Button variant="outline" onClick={() => setConfirming(true)}>{t('settings.reset')}</Button>
          </Card>
        ) : (
          <Account />
        )}
      </div>
      {confirming && (
        <ConfirmDialog
          title={t('settings.reset')}
          message={t('settings.resetConfirm')}
          confirmLabel={t('settings.reset')}
          onConfirm={() => {
            reset()
            setConfirming(false)
            showToast('settings.resetDone')
          }}
          onCancel={() => setConfirming(false)}
        />
      )}
    </div>
  )
}
