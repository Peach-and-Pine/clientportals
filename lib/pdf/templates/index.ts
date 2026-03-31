export { proposalTemplate } from './proposal'
export { invoiceTemplate } from './invoice'
export { reportTemplate } from './report'

import { proposalTemplate } from './proposal'
import { invoiceTemplate } from './invoice'
import { reportTemplate } from './report'
import type { StarterTemplate } from '@/lib/types/pdf'

export const starterTemplates: StarterTemplate[] = [
  proposalTemplate,
  invoiceTemplate,
  reportTemplate,
]
