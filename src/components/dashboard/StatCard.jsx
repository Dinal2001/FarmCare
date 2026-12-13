import AnimatedNumber from '../common/AnimatedNumber'

const TONES = {
  default: { icon: 'from-[#2a8a5e] to-secondary', glow: 'bg-secondary', edge: 'from-secondary' },
  warning: { icon: 'from-[#f2b441] to-[#c9821c]', glow: 'bg-warning', edge: 'from-warning' },
  danger: { icon: 'from-[#e06a6a] to-[#b13a3a]', glow: 'bg-danger', edge: 'from-danger' },
  info: { icon: 'from-[#3f8fa8] to-[#1f5f74]', glow: 'bg-[#2f7a92]', edge: 'from-[#2f7a92]' },
}

/** Pass a number with `format` to have it count up; a string is shown as is. */
export default function StatCard({ label, value, detail, icon: Icon, tone = 'default', format }) {
  const colors = TONES[tone]
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-white bg-card p-4 shadow-[0_8px_30px_rgba(18,61,43,0.08)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(18,61,43,0.16)] sm:p-5">
      <span className={`absolute -top-8 -right-8 size-28 rounded-full opacity-10 transition-transform duration-500 group-hover:scale-150 ${colors.glow}`} />
      <span className={`absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r to-transparent ${colors.edge}`} />
      <span className={`absolute top-4 right-4 grid size-12 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-lg transition-transform duration-300 group-hover:-rotate-6 ${colors.icon}`}>
        <Icon size={23} aria-hidden="true" />
      </span>
      <p className="relative min-h-12 pr-14 text-sm font-medium text-muted">{label}</p>
      <p className="relative mt-1 text-2xl font-bold tracking-tight break-words sm:text-[1.7rem]">
        {format ? <AnimatedNumber value={value} format={format} /> : value}
      </p>
      <div className="relative mt-1 text-xs text-muted">{detail}</div>
    </div>
  )
}
