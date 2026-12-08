import type { FormError } from '@nuxt/ui'
import type { CompanyFormState } from '~/components/CompanyFields.vue'

export function validateCompanyForm(values: Partial<CompanyFormState>, translate: (key: string) => string): FormError[] {
  const errors: FormError[] = []
  const name = (values.name ?? '').trim()
  if (!name) {
    errors.push({ name: 'name', message: translate('validation.required') })
  }
  else if (name.length > 120) {
    errors.push({ name: 'name', message: translate('validation.tooLong') })
  }
  if (!findCurrency(values.currencyCode ?? '')) {
    errors.push({ name: 'currencyCode', message: translate('validation.required') })
  }
  if (!values.timeZone) {
    errors.push({ name: 'timeZone', message: translate('validation.required') })
  }
  return errors
}
