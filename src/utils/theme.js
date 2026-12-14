// Light or dark. The choice is remembered; before that, the device setting is used.
const KEY = 'farmcare.theme'
const listeners = new Set()

function stored() {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

const apply = (theme) => {
  document.documentElement.dataset.theme = theme
}

apply(stored() ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'))

export const getTheme = () => document.documentElement.dataset.theme

export function setTheme(theme) {
  apply(theme)
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    // Private windows may refuse storage; the theme still applies for now.
  }
  listeners.forEach((listener) => listener())
}

export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
