import { ClipboardPlus, Receipt, ShoppingCart, Wheat } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Button from '../common/Button'

export const ACTIONS = [
  { id: 'dailyRecords', labelKey: 'actions.addDaily', icon: ClipboardPlus },
  { id: 'feedPurchases', labelKey: 'actions.addFeed', icon: Wheat },
  { id: 'expenses', labelKey: 'actions.addExpense', icon: Receipt },
  { id: 'sales', labelKey: 'actions.addSale', icon: ShoppingCart },
]

export default function QuickActions({ onAction }) {
  const { t } = useTranslation()
  return (
    <div role="group" aria-label={t('actions.title')} className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
      {ACTIONS.map(({ id, labelKey, icon: Icon }) => (
        <Button key={id} variant={id === 'dailyRecords' ? 'primary' : 'outline'} onClick={() => onAction(id)} className="flex-col sm:flex-row">
          <Icon size={18} className="shrink-0" aria-hidden="true" />
          {t(labelKey)}
        </Button>
      ))}
    </div>
  )
}
