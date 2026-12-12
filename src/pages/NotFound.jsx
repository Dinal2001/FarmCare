import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Card from '../components/common/Card'

export default function NotFound() {
  const { t } = useTranslation()
  return (
    <Card className="mx-auto max-w-lg text-center">
      <h2 className="text-lg font-semibold">{t('common.notFound')}</h2>
      <Link to="/" className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-secondary">
        {t('common.backToDashboard')}
      </Link>
    </Card>
  )
}
