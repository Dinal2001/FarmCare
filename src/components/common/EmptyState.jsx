import { Inbox } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export default function EmptyState({ message }) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col items-center gap-2 py-8 text-center text-sm text-muted">
      <Inbox size={28} aria-hidden="true" />
      <p>{message ?? t('common.noData')}</p>
    </div>
  )
}
