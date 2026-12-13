const VARIANTS = {
  primary: 'bg-gradient-to-br from-secondary to-primary text-white shadow-md shadow-primary/25 hover:brightness-110',
  outline: 'border border-line bg-card text-ink hover:bg-page',
  danger: 'bg-danger text-white hover:brightness-90',
}

export default function Button({ variant = 'primary', className = '', type = 'button', ...props }) {
  return (
    <button
      type={type}
      data-variant={variant}
      className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}
