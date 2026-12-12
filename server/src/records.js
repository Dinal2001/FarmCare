/** Keeps allowed fields, and only as short strings or numbers. */
export function pickFields(body, fields) {
  return Object.fromEntries(
    fields.map((field) => {
      const value = body?.[field]
      if (typeof value === 'string') return [field, value.trim().slice(0, 200)]
      return [field, typeof value === 'number' ? value : '']
    }),
  )
}
