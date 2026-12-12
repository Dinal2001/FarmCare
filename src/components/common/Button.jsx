const VARIANTS = {
  primary: 'bg-primary text-white hover:bg-secondary',
  outline: 'border border-line bg-card text-ink hover:bg-page',
  danger: 'bg-danger text-white hover:brightness-90',
}

export default function Button({ variant = 'primary', className = '', type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}
