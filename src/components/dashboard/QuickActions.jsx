import { ClipboardPlus, Receipt, ShoppingCart, Wheat } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Button from '../common/Button'
import Card from '../common/Card'

export const ACTIONS = [
  { id: 'dailyRecords', labelKey: 'actions.addDaily', icon: ClipboardPlus },
  { id: 'feedPurchases', labelKey: 'actions.addFeed', icon: Wheat },
  { id: 'expenses', labelKey: 'actions.addExpense', icon: Receipt },
  { id: 'sales', labelKey: 'actions.addSale', icon: ShoppingCart },
]

export default function QuickActions({ onAction }) {
  const { t } = useTranslation()
  return (
    <Card title={t('actions.title')}>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {ACTIONS.map(({ id, labelKey, icon: Icon }) => (
          <Button key={id} variant={id === 'dailyRecords' ? 'primary' : 'outline'} onClick={() => onAction(id)} className="min-h-14 flex-col sm:flex-row">
            <Icon size={19} className="shrink-0" aria-hidden="true" />
            {t(labelKey)}
          </Button>
        ))}
      </div>
    </Card>
  )
}
