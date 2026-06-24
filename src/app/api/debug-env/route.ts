import { NextResponse } from 'next/server'

export async function GET() {
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ''

  const keyBytes = Array.from(key.slice(0, 10)).map(c => c.charCodeAt(0))

  return NextResponse.json({
    keyLength: key.length,
    urlLength: url.length,
    keyFirst10chars: key.slice(0, 10),
    keyFirst10bytes: keyBytes,
    hasBOM: keyBytes[0] === 0xFEFF || (keyBytes[0] === 0xEF && keyBytes[1] === 0xBB && keyBytes[2] === 0xBF),
    urlFirst20: url.slice(0, 20),
  })
}
