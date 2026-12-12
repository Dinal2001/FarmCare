const TONES = {
  default: 'bg-secondary/10 text-secondary',
  warning: 'bg-warning/20 text-[#8a5c10]',
  danger: 'bg-danger/15 text-danger',
}

export default function StatCard({ label, value, detail, icon: Icon, tone = 'default' }) {
  return (
    <div className="rounded-xl border border-line bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-muted">{label}</p>
        <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${TONES[tone]}`}>
          <Icon size={19} aria-hidden="true" />
        </span>
      </div>
      <p className="mt-1 text-xl font-bold sm:text-2xl">{value}</p>
      <p className="mt-1 text-xs text-muted">{detail}</p>
    </div>
  )
}
