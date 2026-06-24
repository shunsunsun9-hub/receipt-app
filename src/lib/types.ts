export type Role = 'owner' | 'accounting' | 'employee' | 'tax_accountant'
export type Plan = 'free' | 'standard' | 'premium'
export type ReceiptStatus = 'unpaid' | 'paid' | 'rejected'
export type CategoryMode = 'always' | 'auto'

export type Profile = {
  id: string
  display_name: string | null
  created_at: string
}

export type Organization = {
  id: string
  name: string
  owner_id: string
  plan: Plan
  category_mode: CategoryMode
  created_at: string
}

export type OrganizationMember = {
  id: string
  organization_id: string
  user_id: string
  role: Role
  line_user_id: string | null
  created_at: string
}

export type Receipt = {
  id: string
  organization_id: string
  submitted_by: string | null
  store_name: string | null
  amount: number | null
  receipt_date: string | null
  purpose: string | null
  category: string | null
  category_confirmed: boolean
  confidence_score: number | null
  has_invoice: boolean
  invoice_number: string | null
  status: ReceiptStatus
  status_changed_by: string | null
  status_changed_at: string | null
  is_duplicate: boolean
  memo: string | null
  image_url: string | null
  created_at: string
  updated_at: string
}

export type Category = {
  id: string
  organization_id: string | null
  name: string
  is_default: boolean
  created_at: string
}
