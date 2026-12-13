export default function Card({ title, subtitle, action, className = '', children }) {
  return (
    <section className={`min-w-0 rounded-2xl border border-white bg-card p-4 shadow-[0_8px_30px_rgba(18,61,43,0.08)] sm:p-5 ${className}`}>
      {title && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 gap-3">
            <span className="mt-1 h-5 w-1.5 shrink-0 rounded-full bg-gradient-to-b from-accent to-secondary" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="font-semibold">{title}</h2>
              {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
            </div>
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}
