import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { code, line_user_id } = body

  if (!code || !line_user_id) {
    return NextResponse.json({ error: 'code and line_user_id are required' }, { status: 400 })
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const { data: linkCode, error: codeError } = await supabase
    .from('line_link_codes')
    .select('*')
    .eq('code', code)
    .eq('used', false)
    .gt('expires_at', new Date().toISOString())
    .single()

  if (codeError || !linkCode) {
    return NextResponse.json({ error: 'Invalid or expired code' }, { status: 400 })
  }

  const { error: updateError } = await supabase
    .from('organization_members')
    .update({ line_user_id })
    .eq('user_id', linkCode.user_id)
    .eq('organization_id', linkCode.organization_id)

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 })
  }

  await supabase
    .from('line_link_codes')
    .update({ used: true })
    .eq('id', linkCode.id)

  return NextResponse.json({ success: true, organization_id: linkCode.organization_id })
}
