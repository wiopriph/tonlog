// Shared groups stay in i18n/locales and are reached through the root fallback, so that lookup is not worth a warning.
const FILE_LOCAL_KEYS = /^(?!common\.|validation\.|errors\.|units\.|period\.|equipmentTypes\.|expenseCategories\.|work\.|repairs\.|attachments\.|payments\.|timesheetStatuses\.|pricingMethods\.|pricingRates\.|pricingQuantities\.|orders\.)/

export default defineI18nConfig(() => ({
  missingWarn: FILE_LOCAL_KEYS,
  fallbackWarn: FILE_LOCAL_KEYS,
}))
