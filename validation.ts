import type { Dict } from './i18n'
import type { QuoteInput } from './types'
import { isEmail } from './utils'

/**
 * Field -> message dictionary. Used by the editor to render inline errors and
 * to block saving until the mandatory blocks are complete.
 */
export const validateQuote = (input: QuoteInput, dict: Dict): Record<string, string> => {
  const errors: Record<string, string> = {}
  const { customer, cargo } = input

  if (!customer.company.trim()) errors['customer.company'] = dict.validation.customerCompany
  if (!customer.contact.trim()) errors['customer.contact'] = dict.validation.contact
  if (!customer.phone.trim()) errors['customer.phone'] = dict.validation.phone
  if (!isEmail(customer.email)) errors['customer.email'] = dict.validation.email
  if (!customer.state.trim()) errors['customer.state'] = dict.validation.state
  if (!customer.city.trim()) errors['customer.city'] = dict.validation.city
  if (!customer.zip.trim()) errors['customer.zip'] = dict.validation.zip
  if (!customer.street.trim()) errors['customer.street'] = dict.validation.street

  if (!cargo.commodityCn.trim()) errors['cargo.commodityCn'] = dict.validation.commodityCn
  if (!cargo.commodityEn.trim()) errors['cargo.commodityEn'] = dict.validation.commodityEn
  if (!(cargo.packages > 0)) errors['cargo.packages'] = dict.validation.packages
  if (!(cargo.grossWeight > 0)) errors['cargo.grossWeight'] = dict.validation.grossWeight
  if (!(cargo.volume > 0)) errors['cargo.volume'] = dict.validation.volume
  if (!(cargo.value > 0)) errors['cargo.value'] = dict.validation.cargoValue

  if (!input.containers.some((line) => line.qty > 0)) {
    errors['containers'] = dict.validation.container
  }
  if (!input.serviceTerm) errors['serviceTerm'] = dict.validation.serviceTerm
  if (!input.tradeTerm) errors['tradeTerm'] = dict.validation.tradeTerm

  return errors
}
