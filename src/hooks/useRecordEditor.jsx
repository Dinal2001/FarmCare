import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import ConfirmDialog from '../components/common/ConfirmDialog'
import EntryForm from '../components/forms/EntryForm'
import { useFarmData } from '../context/FarmDataContext'
import { useToast } from '../context/ToastContext'

/** Add, edit and delete-with-confirmation, shared by every page. */
export default function useRecordEditor() {
  const { t } = useTranslation()
  const { removeItem } = useFarmData()
  const showToast = useToast()
  const [form, setForm] = useState(null)
  const [deleting, setDeleting] = useState(null)

  const confirmDelete = async () => {
    try {
      await removeItem(deleting.collection, deleting.record.id)
      setDeleting(null)
      showToast('forms.deleted')
    } catch (error) {
      const reason = error.response?.data?.errors?.form
      setDeleting((current) => ({ ...current, error: reason ? t(...reason) : t('forms.saveFailed') }))
    }
  }

  return {
    add: (collection) => setForm({ collection }),
    edit: (collection, record) => setForm({ collection, record }),
    remove: (collection, record) => setDeleting({ collection, record }),
    dialogs: (
      <>
        {form && <EntryForm {...form} onClose={() => setForm(null)} />}
        {deleting && (
          <ConfirmDialog
            title={t('common.delete')}
            message={t('forms.deleteConfirm', { item: deleting.record.date ?? deleting.record.code })}
            confirmLabel={t('common.delete')}
            variant="danger"
            error={deleting.error}
            onConfirm={confirmDelete}
            onCancel={() => setDeleting(null)}
          />
        )}
      </>
    ),
  }
}
