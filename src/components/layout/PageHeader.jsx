import FarmArt from '../common/FarmArt'

/** The green banner at the top of every page. */
export default function PageHeader({ title, subtitle, children }) {
  return (
    <div className="hero relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-[#175138] to-secondary p-5 text-white shadow-xl shadow-primary/25 sm:p-7">
      <FarmArt className="pointer-events-none absolute right-0 bottom-0 hidden h-full w-80 md:block" />
      <div className="relative max-w-full md:max-w-[65%]">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-white/85">{subtitle}</p>}
      </div>
      {children && <div className="relative mt-4">{children}</div>}
    </div>
  )
}
