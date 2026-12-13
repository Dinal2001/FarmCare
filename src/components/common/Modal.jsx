import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

/** Uses the native <dialog>, which gives focus trapping and Escape for free. */
export default function Modal({ title, onClose, children }) {
  const { t } = useTranslation()
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog.open) dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className="m-auto max-h-[92dvh] w-[min(32rem,calc(100vw-1.5rem))] rounded-2xl bg-card p-0 text-ink shadow-xl backdrop:bg-black/45"
    >
      <div className="flex items-center justify-between gap-3 border-b border-line bg-gradient-to-r from-secondary/15 to-transparent px-5 py-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        <button type="button" onClick={onClose} aria-label={t('common.close')} className="grid size-11 cursor-pointer place-items-center rounded-lg hover:bg-page">
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  )
}
