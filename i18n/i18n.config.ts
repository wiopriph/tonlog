// Shared groups stay in i18n/locales and are reached through the root fallback, so that lookup is not worth a warning.
const FILE_LOCAL_KEYS = /^(?!common\.|validation\.|errors\.|units\.|period\.|equipmentTypes\.|expenseCategories\.|work\.|repairs\.|attachments\.|payments\.|timesheetStatuses\.|pricingMethods\.|pricingRates\.|pricingQuantities\.|orders\.)/

// Russian has three forms: 1 рейс, 2 рейса, 5 рейсов. A fraction takes the second one: 1,5 дня.
function russianPlural(choice: number): number {
  const count = Math.abs(choice)
  if (!Number.isInteger(count)) {
    return 1
  }
  const lastTwo = count % 100
  const last = count % 10
  if (last === 1 && lastTwo !== 11) {
    return 0
  }
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) {
    return 1
  }
  return 2
}

export default defineI18nConfig(() => ({
  pluralRules: { ru: russianPlural },
  missingWarn: FILE_LOCAL_KEYS,
  fallbackWarn: FILE_LOCAL_KEYS,
}))
