import Field, { controlClass } from './Field'

export default function Input({ label, error, hint, ...props }) {
  return (
    <Field label={label} error={error} hint={hint}>
      {(a11y) => <input {...a11y} {...props} className={controlClass(error)} />}
    </Field>
  )
}
