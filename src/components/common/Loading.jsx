import { Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export default function Loading() {
  const { t } = useTranslation()
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-16 text-muted">
      <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
      {t('common.loading')}
    </div>
  )
}
