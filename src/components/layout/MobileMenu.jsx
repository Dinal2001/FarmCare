import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Sidebar from './Sidebar'

export default function MobileMenu({ onClose }) {
  const { t } = useTranslation()
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog.open) dialog.showModal()
    // Close if the window grows past the mobile breakpoint.
    const media = window.matchMedia('(min-width: 768px)')
    const handle = (e) => e.matches && onClose()
    media.addEventListener('change', handle)
    return () => {
      media.removeEventListener('change', handle)
      dialog.close()
    }
  }, [onClose])

  return (
    <dialog
      ref={ref}
      aria-label={t('nav.main')}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === ref.current && onClose()}
      className="drawer m-0 h-dvh max-h-none w-72 max-w-[85vw] border-0 bg-primary p-0 backdrop:bg-black/45"
    >
      <aside className="relative h-full">
        <Sidebar onNavigate={onClose} />
        <button type="button" onClick={onClose} aria-label={t('common.close')} className="absolute top-2.5 right-2 grid size-11 cursor-pointer place-items-center rounded-lg text-white hover:bg-white/10">
          <X size={22} aria-hidden="true" />
        </button>
      </aside>
    </dialog>
  )
}
