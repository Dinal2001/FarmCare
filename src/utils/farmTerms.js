import i18n from '../i18n/i18n'

/**
 * Swaps in the wording for a farm type ("flock" instead of "batch", and so on).
 * Every type has a full set, so switching back restores the original words.
 */
export function applyFarmTerms(farmType) {
  const key = farmType === 'layer' ? 'layer' : 'broiler'
  for (const language of ['en', 'si']) {
    const terms = i18n.getResourceBundle(language, 'translation')?.farmTerms?.[key]
    if (terms) i18n.addResourceBundle(language, 'translation', terms, true, true)
  }
}
