'use client'

import React, { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Receipt, Role } from '@/lib/types'

const STATUS_OPTIONS = [
  { value: 'unpaid', label: '未精算', color: '#f59e0b', bg: '#fef3c7' },
  { value: 'paid', label: '精算済', color: '#22c55e', bg: '#dcfce7' },
  { value: 'rejected', label: '却下', color: '#ef4444', bg: '#fee2e2' },
] as const

export default function ReceiptDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [receipt, setReceipt] = useState<Receipt | null>(null)
  const [role, setRole] = useState<Role | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [memo, setMemo] = useState('')
  const [category, setCategory] = useState('')
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([])
  const [storeName, setStoreName] = useState('')
  const [amount, setAmount] = useState('')
  const [receiptDate, setReceiptDate] = useState('')
  const [purpose, setPurpose] = useState('')
  const [invoiceNumber, setInvoiceNumber] = useState('')
  const [hasInvoice, setHasInvoice] = useState(false)

  useEffect(() => {
    fetchData()
    fetch('/api/categories').then(r => r.json()).then(setCategories)
  }, [id])

  const fetchData = async () => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/login'); return }

    const { data: member } = await supabase
      .from('organization_members')
      .select('role, organization_id')
      .eq('user_id', user.id)
      .single()

    if (member) setRole(member.role as Role)

    const { data } = await supabase
      .from('receipts')
      .select('*')
      .eq('id', id)
      .single()

    if (data) {
      setReceipt(data)
      setMemo(data.memo || '')
      setCategory(data.category || '')
      setStoreName(data.store_name || '')
      setAmount(data.amount != null ? String(data.amount) : '')
      setReceiptDate(data.receipt_date || '')
      setPurpose(data.purpose || '')
      setHasInvoice(!!data.has_invoice)
      setInvoiceNumber(data.invoice_number || '')
    }
    setLoading(false)
  }

  const canChangeStatus = role === 'owner' || role === 'accounting'
  const canEditMemo = role !== 'tax_accountant'

  const handleStatusChange = async (newStatus: Receipt['status']) => {
    if (!receipt || !canChangeStatus) return
    setSaving(true)
    const res = await fetch(`/api/receipts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    })
    if (res.ok) {
      const updated = await res.json()
      setReceipt(updated)
    }
    setSaving(false)
  }

  const handleSaveMemo = async () => {
    if (!receipt || !canEditMemo) return
    setSaving(true)
    const res = await fetch(`/api/receipts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        memo,
        category,
        store_name: storeName,
        amount: amount !== '' ? Number(amount) : null,
        receipt_date: receiptDate || null,
        purpose,
        has_invoice: hasInvoice,
        invoice_number: invoiceNumber || null,
      }),
    })
    if (res.ok) {
      router.back()
    }
    setSaving(false)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-40">
        <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin"
          style={{ borderColor: 'var(--primary)', borderTopColor: 'transparent' }} />
      </div>
    )
  }

  if (!receipt) {
    return (
      <div className="text-center py-20">
        <p className="text-sm" style={{ color: '#6b7a8d' }}>領収書が見つかりません</p>
        <button onClick={() => router.back()} className="mt-4 text-sm underline" style={{ color: 'var(--primary)' }}>
          戻る
        </button>
      </div>
    )
  }

  const statusInfo = STATUS_OPTIONS.find(s => s.value === receipt.status)!
  const isLowConfidence = (receipt.confidence_score ?? 100) < 60

  return (
    <div className="max-w-2xl mx-auto">
      {/* ヘッダー */}
      <div className="flex items-center gap-3 mb-8">
        <button
          onClick={() => router.back()}
          className="w-9 h-9 rounded-xl flex items-center justify-center border border-gray-200 hover:bg-gray-50 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--foreground)' }}>
            領収書詳細
          </h1>
          <p className="text-xs mt-0.5" style={{ color: '#6b7a8d' }}>
            {receipt.created_at ? new Date(receipt.created_at).toLocaleString('ja-JP') : ''}
          </p>
        </div>
      </div>

      {/* 要確認バナー */}
      {isLowConfidence && (
        <div className="mb-5 px-4 py-3 rounded-2xl border border-red-200 bg-red-50 flex items-center gap-2">
          <span className="text-red-500 text-lg">⚠️</span>
          <div>
            <p className="text-sm font-semibold text-red-700">AI信頼度が低い（{receipt.confidence_score}点）</p>
            <p className="text-xs text-red-500">内容を確認・修正してください</p>
          </div>
        </div>
      )}

      {/* 重複バナー */}
      {receipt.is_duplicate && (
        <div className="mb-5 px-4 py-3 rounded-2xl border border-orange-200 bg-orange-50 flex items-center gap-2">
          <span className="text-orange-500 text-lg">⚠️</span>
          <p className="text-sm font-semibold text-orange-700">重複の可能性があります</p>
        </div>
      )}

      {/* メインカード */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-5 space-y-5">

        {/* レシート画像 */}
        {receipt.image_url ? (
          <div>
            <p className="text-xs font-medium mb-2" style={{ color: '#6b7a8d' }}>領収書画像</p>
            <a href={receipt.image_url} target="_blank" rel="noopener noreferrer">
              <img
                src={receipt.image_url}
                alt="領収書"
                className="w-full max-h-96 object-contain rounded-xl border border-gray-100 bg-gray-50 cursor-zoom-in hover:opacity-90 transition-opacity"
              />
              <p className="text-xs mt-1 text-center" style={{ color: '#6b7a8d' }}>タップで拡大</p>
            </a>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 py-8 text-center">
            <p className="text-xs" style={{ color: '#6b7a8d' }}>画像なし</p>
          </div>
        )}

        <EditRow label="店名">
          <input
            value={storeName}
            onChange={e => setStoreName(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-blue-300"
            placeholder="店名を入力"
          />
        </EditRow>
        <EditRow label="金額">
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm" style={{ color: '#6b7a8d' }}>¥</span>
            <input
              type="number"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              className="w-full pl-7 pr-3 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-blue-300"
              placeholder="0"
            />
          </div>
        </EditRow>
        <EditRow label="日付">
          <input
            type="date"
            value={receiptDate}
            onChange={e => setReceiptDate(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-blue-300"
          />
        </EditRow>
        <EditRow label="用途">
          <input
            value={purpose}
            onChange={e => setPurpose(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-blue-300"
            placeholder="例：クライアントとの会食"
          />
        </EditRow>

        {/* 勘定科目 */}
        <div>
          <p className="text-xs font-medium mb-1.5" style={{ color: '#6b7a8d' }}>勘定科目</p>
          {canEditMemo ? (
            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-blue-300 bg-white"
              style={{ color: category ? 'var(--foreground)' : '#9ca3af' }}
            >
              <option value="">選択してください</option>
              {categories.map(c => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>
          ) : (
            <p className="text-sm" style={{ color: 'var(--foreground)' }}>{receipt.category || '—'}</p>
          )}
        </div>

        {/* AI信頼度 */}
        {receipt.confidence_score != null && (
          <div>
            <p className="text-xs font-medium mb-2" style={{ color: '#6b7a8d' }}>AI信頼度</p>
            <div className="flex items-center gap-3">
              <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${receipt.confidence_score}%`,
                    background: isLowConfidence ? '#ef4444' : 'var(--primary-gradient)',
                  }}
                />
              </div>
              <span className="text-sm font-semibold w-14 text-right"
                style={{ color: isLowConfidence ? '#ef4444' : 'var(--foreground)' }}>
                {receipt.confidence_score}点
              </span>
            </div>
          </div>
        )}

        {/* インボイス */}
        <EditRow label="インボイス">
          <div className="space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={hasInvoice}
                onChange={e => setHasInvoice(e.target.checked)}
                className="w-4 h-4 rounded"
              />
              <span className="text-sm" style={{ color: 'var(--foreground)' }}>インボイスあり</span>
            </label>
            {hasInvoice && (
              <input
                value={invoiceNumber}
                onChange={e => setInvoiceNumber(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-blue-300"
                placeholder="例：T1234567890123"
              />
            )}
          </div>
        </EditRow>

        {/* 備考欄 */}
        <div>
          <p className="text-xs font-medium mb-1.5" style={{ color: '#6b7a8d' }}>備考</p>
          {canEditMemo ? (
            <textarea
              value={memo}
              onChange={e => setMemo(e.target.value)}
              rows={3}
              placeholder="メモを入力..."
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-blue-300 resize-none"
              style={{ color: 'var(--foreground)' }}
            />
          ) : (
            <p className="text-sm" style={{ color: 'var(--foreground)' }}>{receipt.memo || '—'}</p>
          )}
        </div>

      </div>

      {/* ステータス変更 */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <p className="text-sm font-semibold mb-4" style={{ color: 'var(--foreground)' }}>
          精算ステータス
        </p>
        <div className="flex gap-2">
          {STATUS_OPTIONS.map((opt) => {
            const isActive = receipt.status === opt.value
            return (
              <button
                key={opt.value}
                onClick={() => handleStatusChange(opt.value)}
                disabled={!canChangeStatus || saving || isActive}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold border transition-all"
                style={{
                  background: isActive ? opt.bg : 'white',
                  color: isActive ? opt.color : '#6b7a8d',
                  borderColor: isActive ? opt.color : '#e5e7eb',
                  opacity: (!canChangeStatus || isActive) ? (isActive ? 1 : 0.4) : 1,
                  cursor: !canChangeStatus || isActive ? 'not-allowed' : 'pointer',
                }}
              >
                {opt.label}
              </button>
            )
          })}
        </div>
        {!canChangeStatus && (
          <p className="text-xs mt-3 text-center" style={{ color: '#6b7a8d' }}>
            ステータス変更はオーナー・経理のみ可能です
          </p>
        )}
        {receipt.status_changed_at && (
          <p className="text-xs mt-3 text-center" style={{ color: '#6b7a8d' }}>
            最終変更: {new Date(receipt.status_changed_at).toLocaleString('ja-JP')}
          </p>
        )}
      </div>

      {canEditMemo && (
        <button
          onClick={handleSaveMemo}
          disabled={saving}
          className="w-full py-2.5 rounded-xl text-sm font-semibold transition-all"
          style={{ background: 'var(--primary-gradient)', color: 'white', opacity: saving ? 0.6 : 1 }}
        >
          {saving ? '保存中...' : '保存する'}
        </button>
      )}
    </div>
  )
}

function EditRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-medium mb-1.5" style={{ color: '#6b7a8d' }}>{label}</p>
      {children}
    </div>
  )
}
