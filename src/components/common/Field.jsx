import { useId } from 'react'

export const controlClass = (error) =>
  `min-h-11 w-full rounded-lg border bg-card px-3 py-2 text-base sm:text-sm ${error ? 'border-danger' : 'border-line'}`

/** Label, control and error message, wired together for screen readers. */
export default function Field({ label, error, hint, children }) {
  const id = useId()
  const noteId = `${id}-note`
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': error || hint ? noteId : undefined })}
      {(error || hint) && (
        <p id={noteId} className={`mt-1 text-xs ${error ? 'font-medium text-danger' : 'text-muted'}`}>{error || hint}</p>
      )}
    </div>
  )
}
