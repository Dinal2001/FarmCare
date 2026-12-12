import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const { t } = useTranslation()
  const [messageKey, setMessageKey] = useState(null)
  const timer = useRef(null)

  const showToast = useCallback((key) => {
    clearTimeout(timer.current)
    setMessageKey(key)
    timer.current = setTimeout(() => setMessageKey(null), 4000)
  }, [])

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex justify-center sm:justify-end">
        {messageKey && (
          <div className="flex items-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-medium text-white shadow-lg">
            <CheckCircle2 size={18} aria-hidden="true" />
            {t(messageKey)}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
