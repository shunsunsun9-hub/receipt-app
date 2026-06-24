import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

type Params = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('receipts')
    .select('*')
    .eq('id', id)
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 404 })
  return NextResponse.json(data)
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { status, memo, category, category_confirmed, store_name, amount, receipt_date, purpose, has_invoice, invoice_number } = body

  const updates: Record<string, unknown> = {}
  if (status !== undefined) {
    updates.status = status
    updates.status_changed_by = user.id
    updates.status_changed_at = new Date().toISOString()
  }
  if (memo !== undefined) updates.memo = memo
  if (category !== undefined) updates.category = category
  if (category_confirmed !== undefined) updates.category_confirmed = category_confirmed
  if (store_name !== undefined) updates.store_name = store_name
  if (amount !== undefined) updates.amount = amount
  if (receipt_date !== undefined) updates.receipt_date = receipt_date
  if (purpose !== undefined) updates.purpose = purpose
  if (has_invoice !== undefined) updates.has_invoice = has_invoice
  if (invoice_number !== undefined) updates.invoice_number = invoice_number

  const { data, error } = await supabase
    .from('receipts')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
