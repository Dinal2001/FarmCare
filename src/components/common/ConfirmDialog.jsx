import { useTranslation } from 'react-i18next'
import Button from './Button'
import Modal from './Modal'

export default function ConfirmDialog({ title, message, confirmLabel, variant = 'primary', error, onConfirm, onCancel }) {
  const { t } = useTranslation()
  return (
    <Modal title={title} onClose={onCancel}>
      <p className="text-sm text-muted">{message}</p>
      {error && <p role="alert" className="mt-3 text-sm font-medium text-danger">{error}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>{t('common.cancel')}</Button>
        <Button variant={variant} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Modal>
  )
}
