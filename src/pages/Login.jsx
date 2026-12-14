import { useState } from 'react'
import { Bird, Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Button from '../components/common/Button'
import FarmArt from '../components/common/FarmArt'
import Input from '../components/common/Input'
import LanguageSwitcher from '../components/layout/LanguageSwitcher'
import ThemeToggle from '../components/layout/ThemeToggle'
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
    <main className="grid min-h-dvh lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-primary to-secondary p-12 text-white lg:flex">
        <p className="flex items-center gap-3 text-2xl font-bold">
          <span className="grid size-12 place-items-center rounded-2xl bg-accent text-primary">
            <Bird size={26} aria-hidden="true" />
          </span>
          FarmCare
        </p>
        <div className="animate-rise relative z-10">
          <h2 className="max-w-md text-4xl leading-tight font-bold">{t('login.headline')}</h2>
          <ul className="mt-6 space-y-3">
            {['login.pointRecords', 'login.pointFeed', 'login.pointProfit'].map((key) => (
              <li key={key} className="flex items-center gap-3">
                <span className="grid size-6 place-items-center rounded-full bg-white/15">
                  <Check size={14} aria-hidden="true" />
                </span>
                {t(key)}
              </li>
            ))}
          </ul>
        </div>
        <FarmArt className="h-56 w-full" fit="meet" />
      </section>

      <section className="grid place-items-center p-4">
        <div className="animate-rise w-full max-w-sm rounded-3xl border border-white bg-card p-7 text-center shadow-2xl shadow-primary/15">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary text-accent">
            <Bird size={30} aria-hidden="true" />
          </span>
          <h1 className="mt-3 text-2xl font-bold">FarmCare</h1>
          <p className="text-sm text-muted">{t('login.subtitle')}</p>
          <div className="my-5 flex justify-center gap-2"><LanguageSwitcher /><ThemeToggle /></div>
          {isDemo ? (
            <>
              <p className="mb-4 rounded-lg bg-page p-3 text-xs">{t('login.demoNote')}</p>
              <Button className="w-full" onClick={enterDemo}>{t('login.enter')}</Button>
            </>
          ) : (
            <AccountForm />
          )}
        </div>
      </section>
    </main>
  )
}
