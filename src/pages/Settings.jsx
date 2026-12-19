import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import ConfirmDialog from '../components/common/ConfirmDialog'
import Input from '../components/common/Input'
import LanguageSwitcher from '../components/layout/LanguageSwitcher'
import ThemeToggle from '../components/layout/ThemeToggle'
import PageHeader from '../components/layout/PageHeader'
import Farms from '../components/settings/Farms'
import FarmTypePicker from '../components/settings/FarmTypePicker'
import Workers from '../components/settings/Workers'
import { useAuth } from '../context/AuthContext'
import { useFarmData } from '../context/FarmDataContext'
import { useFarms } from '../context/FarmsContext'
import { useToast } from '../context/ToastContext'
import i18n from '../i18n/i18n'
import { auth } from '../services/firebase'

// Text for the password form, kept here so this feature is a single file.
i18n.addResourceBundle('en', 'translation', {
  password: {
    title: 'Change password',
    current: 'Current password',
    next: 'New password',
    confirm: 'Type the new password again',
    update: 'Update password',
    updated: 'Password updated',
    mismatch: 'The two new passwords are not the same',
    same: 'The new password must be different from the current one',
    wrong: 'The current password is wrong',
    failed: 'Could not update the password. Please try again.',
  },
}, true, false)
i18n.addResourceBundle('si', 'translation', {
  password: {
    title: 'මුරපදය වෙනස් කිරීම',
    current: 'වත්මන් මුරපදය',
    next: 'නව මුරපදය',
    confirm: 'නව මුරපදය නැවත ටයිප් කරන්න',
    update: 'මුරපදය යාවත්කාලීන කරන්න',
    updated: 'මුරපදය යාවත්කාලීන විය',
    mismatch: 'නව මුරපද දෙක එක සමාන නොවේ',
    same: 'නව මුරපදය වත්මන් මුරපදයට වඩා වෙනස් විය යුතුය',
    wrong: 'වත්මන් මුරපදය වැරදියි',
    failed: 'මුරපදය යාවත්කාලීන කළ නොහැකි විය. නැවත උත්සාහ කරන්න.',
  },
}, true, false)

const PASSWORD_ERRORS = {
  'auth/invalid-credential': 'password.wrong',
  'auth/wrong-password': 'password.wrong',
  'auth/weak-password': 'login.weakPassword',
  'auth/password-does-not-meet-requirements': 'login.weakPassword',
  'auth/too-many-requests': 'login.tooMany',
  'auth/network-request-failed': 'login.network',
}
const NO_PASSWORDS = { current: '', next: '', confirm: '' }

function ChangePassword() {
  const { t } = useTranslation()
  const showToast = useToast()
  const [values, setValues] = useState(NO_PASSWORDS)
  const [errorKey, setErrorKey] = useState(null)
  const [busy, setBusy] = useState(false)

  const bind = (name, autoComplete) => ({
    name,
    type: 'password',
    autoComplete,
    value: values[name],
    onChange: (e) => {
      setValues((v) => ({ ...v, [name]: e.target.value }))
      setErrorKey(null)
    },
  })

  const submit = async (event) => {
    event.preventDefault()
    const { current, next, confirm } = values
    if (!current || !next || !confirm) return setErrorKey('login.fillAll')
    if (next.length < 6) return setErrorKey('login.weakPassword')
    if (next !== confirm) return setErrorKey('password.mismatch')
    if (next === current) return setErrorKey('password.same')

    setBusy(true)
    try {
      // Firebase asks for the current password again before changing it.
      const account = auth.currentUser
      await reauthenticateWithCredential(account, EmailAuthProvider.credential(account.email, current))
      await updatePassword(account, next)
      setValues(NO_PASSWORDS)
      showToast('password.updated')
    } catch (error) {
      setErrorKey(PASSWORD_ERRORS[error.code] ?? 'password.failed')
    }
    setBusy(false)
  }

  return (
    <Card title={t('password.title')}>
      <form noValidate className="space-y-3" onSubmit={submit}>
        <Input label={t('password.current')} {...bind('current', 'current-password')} />
        <Input label={t('password.next')} hint={t('login.passwordHint')} {...bind('next', 'new-password')} />
        <Input label={t('password.confirm')} {...bind('confirm', 'new-password')} />
        {errorKey && <p role="alert" className="text-sm font-medium text-danger">{t(errorKey)}</p>}
        <Button type="submit" disabled={busy} className="disabled:opacity-60">
          {t(busy ? 'common.saving' : 'password.update')}
        </Button>
      </form>
    </Card>
  )
}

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

function FarmType() {
  const { t } = useTranslation()
  const { data, chooseFarmType } = useFarmData()
  const { refresh } = useFarms()
  const showToast = useToast()
  const [failed, setFailed] = useState(false)
  const locked = data.batches.length > 0

  const pick = async (type) => {
    if (type === data.farmType) return
    setFailed(false)
    try {
      await chooseFarmType(type)
      refresh()
      showToast('forms.saved')
    } catch {
      setFailed(true)
    }
  }

  return (
    <Card title={t('settings.farmType')} subtitle={t(locked ? 'settings.farmTypeLocked' : 'settings.farmTypeNote')}>
      <FarmTypePicker value={data.farmType} onPick={pick} disabled={locked} />
      {failed && <p role="alert" className="mt-3 text-sm font-medium text-danger">{t('forms.saveFailed')}</p>}
    </Card>
  )
}

export default function Settings() {
  const { t } = useTranslation()
  const { isDemo, user } = useAuth()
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
        <Card title={t('theme.title')} subtitle={t('settings.languageNote')}>
          <ThemeToggle withLabel />
        </Card>
        {isDemo ? (
          <Card title={t('settings.demoTitle')} subtitle={t('common.sampleBanner')}>
            <Button variant="outline" onClick={() => setConfirming(true)}>{t('settings.reset')}</Button>
          </Card>
        ) : (
          <>
            <Account />
            <ChangePassword />
            {user.role === 'owner' && <Farms />}
            {user.role === 'owner' && <FarmType />}
            {user.role === 'owner' && <Workers />}
          </>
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
