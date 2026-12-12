import { useState } from 'react'
import { Bird } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Button from '../components/common/Button'
import Input from '../components/common/Input'
import LanguageSwitcher from '../components/layout/LanguageSwitcher'
import { useAuth } from '../context/AuthContext'

const AUTH_ERRORS = {
  'auth/operation-not-allowed': 'login.notEnabled',
  'auth/configuration-not-found': 'login.notEnabled',
  'auth/invalid-credential': 'login.wrongDetails',
  'auth/user-not-found': 'login.wrongDetails',
  'auth/wrong-password': 'login.wrongDetails',
  'auth/email-already-in-use': 'login.emailInUse',
  'auth/invalid-email': 'login.invalidEmail',
  'auth/weak-password': 'login.weakPassword',
  'auth/too-many-requests': 'login.tooMany',
  'auth/network-request-failed': 'login.network',
}

function AccountForm() {
  const { t } = useTranslation()
  const { login, register } = useAuth()
  const [isNew, setIsNew] = useState(false)
  const [values, setValues] = useState({ name: '', email: '', password: '' })
  const [errorKey, setErrorKey] = useState(null)
  const [errorCode, setErrorCode] = useState('')
  const [busy, setBusy] = useState(false)

  const bind = (name) => ({
    name,
    value: values[name],
    required: true,
    onChange: (e) => setValues((v) => ({ ...v, [name]: e.target.value })),
  })

  const submit = async (event) => {
    event.preventDefault()
    const email = values.email.trim()
    const name = values.name.trim()
    if (!email || !values.password || (isNew && !name)) return setErrorKey('login.fillAll')
    setBusy(true)
    setErrorKey(null)
    setErrorCode('')
    try {
      await (isNew ? register(name, email, values.password) : login(email, values.password))
    } catch (error) {
      setErrorKey(AUTH_ERRORS[error.code] ?? 'login.failed')
      // Show the Firebase code for problems we have no plain message for.
      setErrorCode(AUTH_ERRORS[error.code] ? '' : (error.code ?? ''))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-3 text-left">
      {isNew && <Input label={t('login.name')} autoComplete="name" {...bind('name')} />}
      <Input label={t('login.email')} type="email" autoComplete="email" {...bind('email')} />
      <Input label={t('login.password')} type="password" autoComplete={isNew ? 'new-password' : 'current-password'} hint={isNew ? t('login.passwordHint') : undefined} {...bind('password')} />
      {errorKey && <p role="alert" className="text-sm font-medium text-danger">{t(errorKey)} {errorCode && <code className="block break-all text-xs">{errorCode}</code>}</p>}
      <Button type="submit" className="w-full disabled:opacity-60" disabled={busy}>
        {t(isNew ? 'login.create' : 'login.signIn')}
      </Button>
      <button
        type="button"
        onClick={() => {
          setIsNew(!isNew)
          setErrorKey(null)
          setErrorCode('')
        }}
        className="min-h-11 w-full cursor-pointer text-sm font-medium text-secondary underline"
      >
        {t(isNew ? 'login.haveAccount' : 'login.noAccount')}
      </button>
    </form>
  )
}

export default function Login() {
  const { t } = useTranslation()
  const { isDemo, enterDemo } = useAuth()
  return (
    <main className="grid min-h-dvh place-items-center bg-primary p-4">
      <div className="w-full max-w-sm rounded-2xl bg-card p-6 text-center shadow-xl">
        <Bird size={40} className="mx-auto text-secondary" aria-hidden="true" />
        <h1 className="mt-2 text-2xl font-bold">FarmCare</h1>
        <p className="text-sm text-muted">{t('login.subtitle')}</p>
        <div className="my-5 flex justify-center"><LanguageSwitcher /></div>
        {isDemo ? (
          <>
            <p className="mb-4 rounded-lg bg-page p-3 text-xs">{t('login.demoNote')}</p>
            <Button className="w-full" onClick={enterDemo}>{t('login.enter')}</Button>
          </>
        ) : (
          <AccountForm />
        )}
      </div>
    </main>
  )
}
