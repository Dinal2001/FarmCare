export default function Card({ title, subtitle, action, className = '', children }) {
  return (
    <section className={`min-w-0 rounded-xl border border-line bg-card p-4 shadow-sm sm:p-5 ${className}`}>
      {title && (
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-semibold">{title}</h2>
            {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}
