'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Receipt } from '@/lib/types'

const STATUS_OPTIONS = [
  { value: 'unpaid', label: '未精算', color: '#f59e0b', bg: '#fef3c7' },
  { value: 'paid',   label: '精算済', color: '#22c55e', bg: '#dcfce7' },
  { value: 'rejected', label: '却下',  color: '#ef4444', bg: '#fee2e2' },
] as const

type FilterStatus = 'all' | 'unpaid' | 'paid' | 'rejected'
type Category = { id: string; name: string; is_default: boolean }

export default function DashboardPage() {
  const router = useRouter()
  const [receipts, setReceipts] = useState<Receipt[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<FilterStatus>('all')
  const [categories, setCategories] = useState<Category[]>([])
  const [newCat, setNewCat] = useState('')
  const [addingCat, setAddingCat] = useState(false)
  const [popover, setPopover] = useState<string | null>(null)
  const [editingStore, setEditingStore] = useState<string | null>(null)
  const [storeValue, setStoreValue] = useState('')
  const [editingCat, setEditingCat] = useState<string | null>(null)
  const [editCatValue, setEditCatValue] = useState('')
  const popoverRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetchReceipts()
    fetchCategories()
    const saved = sessionStorage.getItem('dashboard-scroll')
    if (saved) {
      requestAnimationFrame(() => {
        window.scrollTo(0, parseInt(saved))
        sessionStorage.removeItem('dashboard-scroll')
      })
    }
  }, [])

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setPopover(null)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const fetchReceipts = async () => {
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }

      const { data: member } = await supabase
        .from('organization_members')
        .select('organization_id')
        .eq('user_id', user.id)
        .single()

      if (!member) return

      const { data } = await supabase
        .from('receipts')
        .select('*')
        .eq('organization_id', member.organization_id)
        .order('receipt_date', { ascending: false })

      setReceipts(data || [])
    } finally {
      setLoading(false)
    }
  }

  const fetchCategories = async () => {
    const res = await fetch('/api/categories')
    if (res.ok) setCategories(await res.json())
  }

  const handleAddCategory = async () => {
    if (!newCat.trim()) return
    setAddingCat(true)
    const res = await fetch('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newCat }),
    })
    if (res.ok) {
      const cat = await res.json()
      setCategories(prev => [...prev, cat])
      setNewCat('')
    }
    setAddingCat(false)
  }

  const handleEditCategory = async (id: string, newName: string) => {
    if (!newName.trim()) { setEditingCat(null); return }
    const res = await fetch('/api/categories', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, name: newName }),
    })
    if (res.ok) {
      setCategories(prev => prev.map(c => c.id === id ? { ...c, name: newName.trim() } : c))
    }
    setEditingCat(null)
  }

  const handleDeleteCategory = async (id: string) => {
    await fetch('/api/categories', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    setCategories(prev => prev.filter(c => c.id !== id))
  }

  const handleFieldSave = async (receiptId: string, field: string, value: string) => {
    if (!value.trim()) return
    const res = await fetch(`/api/receipts/${receiptId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: value }),
    })
    if (res.ok) {
      const updated = await res.json()
      setReceipts(prev => prev.map(r => r.id === receiptId ? updated : r))
    }
    setEditingStore(null)
  }

  const handleStatusChange = async (receiptId: string, newStatus: Receipt['status']) => {
    setPopover(null)
    const res = await fetch(`/api/receipts/${receiptId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    })
    if (res.ok) {
      const updated = await res.json()
      setReceipts(prev => prev.map(r => r.id === receiptId ? updated : r))
    }
  }

  const [csvDialog, setCsvDialog] = useState(false)
  const [csvConfirmed, setCsvConfirmed] = useState(false)
  const now = new Date()
  const [csvYear, setCsvYear] = useState(now.getFullYear())
  const [csvMonth, setCsvMonth] = useState(now.getMonth() + 1)

  const csvTargetReceipts = receipts.filter(r => {
    if (!r.receipt_date) return false
    const d = new Date(r.receipt_date)
    return d.getFullYear() === csvYear && d.getMonth() + 1 === csvMonth
  })
  const csvUnpaidCount = csvTargetReceipts.filter(r => r.status === 'unpaid').length

  const openCsvDialog = () => {
    setCsvConfirmed(false)
    setCsvDialog(true)
  }

  const handleDownloadCSV = () => {
    if (csvUnpaidCount > 0 && !csvConfirmed) {
      setCsvConfirmed(true)
      return
    }
    const escape = (v: string | null | undefined) => {
      const s = v ?? ''
      return s.includes(',') || s.includes('"') || s.includes('\n')
        ? `"${s.replace(/"/g, '""')}"` : s
    }
    const formatDate = (dateStr: string | null) => {
      if (!dateStr) return ''
      const d = new Date(dateStr)
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${y}/${m}/${day}`
    }
    const header = '日付,支払先,金額（円）,勘定科目,用途,インボイス有無,インボイス番号,備考'
    const rows = csvTargetReceipts.map(r => [
      formatDate(r.receipt_date),
      escape(r.store_name),
      r.amount ?? '',
      escape(r.category),
      escape(r.purpose),
      r.has_invoice ? 'あり' : 'なし',
      escape(r.invoice_number),
      escape(r.memo),
    ].join(','))
    const csv = '﻿' + [header, ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `領収書_${csvYear}年${csvMonth}月.csv`
    a.click()
    URL.revokeObjectURL(url)
    setCsvDialog(false)
    setCsvConfirmed(false)
  }

  const filtered = filter === 'all' ? receipts : receipts.filter(r => r.status === filter)
  const counts = {
    all: receipts.length,
    unpaid: receipts.filter(r => r.status === 'unpaid').length,
    paid: receipts.filter(r => r.status === 'paid').length,
    rejected: receipts.filter(r => r.status === 'rejected').length,
  }
  const totalUnpaid = receipts.filter(r => r.status === 'unpaid').reduce((s, r) => s + (r.amount || 0), 0)

  return (
    <>
    <div className="max-w-6xl mx-auto">
      {/* ヘッダー */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--foreground)' }}>領収書一覧</h1>
          <p className="text-sm mt-1" style={{ color: '#6b7a8d' }}>LINEから送られた領収書を管理します</p>
        </div>
        <button
          onClick={openCsvDialog}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border border-gray-200 bg-white hover:border-blue-300 transition-colors"
          style={{ color: 'var(--primary)' }}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          CSV出力
        </button>
      </div>

      {/* 勘定科目管理 */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5 mb-6">
        <p className="text-sm font-semibold mb-3" style={{ color: 'var(--foreground)' }}>勘定科目</p>
        <div className="flex flex-wrap gap-2 mb-3">
          {categories.map(cat => (
            <div key={cat.id}
              className="flex items-center gap-1 px-3 py-1.5 rounded-2xl text-xs font-medium border transition-colors"
              style={{
                background: cat.is_default ? '#eef4fb' : 'white',
                borderColor: cat.is_default ? '#bfdbfe' : '#e5e7eb',
                color: cat.is_default ? 'var(--primary)' : '#374151',
              }}>
              {editingCat === cat.id ? (
                <input
                  autoFocus
                  value={editCatValue}
                  onChange={e => setEditCatValue(e.target.value)}
                  onBlur={() => handleEditCategory(cat.id, editCatValue)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') handleEditCategory(cat.id, editCatValue)
                    if (e.key === 'Escape') setEditingCat(null)
                  }}
                  className="w-20 outline-none text-xs bg-transparent"
                />
              ) : (
                <span
                  className="cursor-pointer hover:text-blue-600"
                  onClick={() => { setEditingCat(cat.id); setEditCatValue(cat.name) }}
                  title="クリックで編集"
                >
                  {cat.name}
                </span>
              )}
              {!cat.is_default && editingCat !== cat.id && (
                <button onClick={() => handleDeleteCategory(cat.id)}
                  className="ml-0.5 text-gray-300 hover:text-red-400 transition-colors leading-none text-sm">×</button>
              )}
            </div>
          ))}
          {categories.length === 0 && (
            <span className="text-xs" style={{ color: '#6b7a8d' }}>科目がありません</span>
          )}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={newCat}
            onChange={e => setNewCat(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAddCategory()}
            placeholder="科目名を入力（例：交通費）"
            className="flex-1 px-3 py-1.5 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-blue-300"
          />
          <button
            onClick={handleAddCategory}
            disabled={addingCat || !newCat.trim()}
            className="px-4 py-1.5 text-sm font-medium rounded-xl text-white disabled:opacity-40"
            style={{ background: 'var(--primary-gradient)' }}
          >
            追加
          </button>
        </div>
      </div>

      {/* サマリーカード */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4 mb-6">
        <div className="bg-white rounded-2xl p-4 md:p-5 border border-gray-100">
          <p className="text-xs font-medium mb-1" style={{ color: '#6b7a8d' }}>未精算件数</p>
          <p className="text-2xl md:text-3xl font-bold" style={{ color: '#f59e0b' }}>{counts.unpaid}</p>
          <p className="text-xs mt-1" style={{ color: '#6b7a8d' }}>件</p>
        </div>
        <div className="bg-white rounded-2xl p-4 md:p-5 border border-gray-100">
          <p className="text-xs font-medium mb-1" style={{ color: '#6b7a8d' }}>未精算合計</p>
          <p className="text-2xl md:text-3xl font-bold" style={{ color: 'var(--primary)' }}>{totalUnpaid.toLocaleString()}</p>
          <p className="text-xs mt-1" style={{ color: '#6b7a8d' }}>円</p>
        </div>
        <div className="col-span-2 md:col-span-1 bg-white rounded-2xl p-4 md:p-5 border border-gray-100">
          <p className="text-xs font-medium mb-1" style={{ color: '#6b7a8d' }}>今月の総件数</p>
          <p className="text-2xl md:text-3xl font-bold" style={{ color: 'var(--foreground)' }}>{counts.all}</p>
          <p className="text-xs mt-1" style={{ color: '#6b7a8d' }}>件</p>
        </div>
      </div>

      {/* フィルタータブ */}
      <div className="flex gap-2 mb-5 overflow-x-auto pb-1 scrollbar-hide">
        {(['all', 'unpaid', 'paid', 'rejected'] as FilterStatus[]).map((s) => {
          const labels = { all: 'すべて', unpaid: '未精算', paid: '精算済', rejected: '却下' }
          const isActive = filter === s
          return (
            <button key={s} onClick={() => setFilter(s)}
              className="px-4 py-1.5 rounded-full text-sm font-medium transition-all"
              style={{
                background: isActive ? 'var(--primary-gradient)' : 'white',
                color: isActive ? 'white' : '#6b7a8d',
                border: isActive ? 'none' : '1px solid #e5e7eb',
              }}>
              {labels[s]}<span className="ml-1.5 text-xs opacity-70">({counts[s]})</span>
            </button>
          )
        })}
      </div>

      {/* テーブル */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-visible">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin"
              style={{ borderColor: 'var(--primary)', borderTopColor: 'transparent' }} />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #eef4fb, #dceef8)' }}>
              <svg className="w-7 h-7" style={{ color: 'var(--primary-light)' }}
                fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>領収書がありません</p>
            <p className="text-xs mt-1" style={{ color: '#6b7a8d' }}>LINEで領収書の写真を送ると自動で登録されます</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
          <table className="w-full min-w-[600px]">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="px-4 py-3.5 text-left text-xs font-medium" style={{ color: '#6b7a8d' }}>日付</th>
                <th className="px-4 py-3.5 text-left text-xs font-medium" style={{ color: '#6b7a8d' }}>店名</th>
                <th className="px-4 py-3.5 text-left text-xs font-medium" style={{ color: '#6b7a8d' }}>金額</th>
                <th className="px-4 py-3.5 text-left text-xs font-medium" style={{ color: '#6b7a8d' }}>勘定科目</th>
                <th className="hidden md:table-cell px-4 py-3.5 text-left text-xs font-medium" style={{ color: '#6b7a8d' }}>AI信頼度</th>
                <th className="hidden md:table-cell px-4 py-3.5 text-left text-xs font-medium" style={{ color: '#6b7a8d' }}>インボイス</th>
                <th className="px-4 py-3.5 text-left text-xs font-medium" style={{ color: '#6b7a8d' }}>ステータス</th>
                <th className="px-4 py-3.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((receipt) => {
                const statusInfo = STATUS_OPTIONS.find(s => s.value === receipt.status)!
                const isLowConfidence = (receipt.confidence_score ?? 100) < 60
                const isPopoverOpen = popover === receipt.id
                return (
                  <tr key={receipt.id}
                    className="hover:bg-gray-50 transition-colors md:cursor-default cursor-pointer"
                    onClick={() => {
                      sessionStorage.setItem('dashboard-scroll', window.scrollY.toString())
                      router.push(`/dashboard/receipts/${receipt.id}`)
                    }}
                  >
                    <td className="px-4 py-4 text-sm" style={{ color: '#6b7a8d' }}>
                      {receipt.receipt_date ? new Date(receipt.receipt_date).toLocaleDateString('ja-JP') : '—'}
                    </td>
                    {/* 店名（クリックで編集） */}
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1.5">
                        {editingStore === receipt.id ? (
                          <input
                            autoFocus
                            value={storeValue}
                            onChange={e => setStoreValue(e.target.value)}
                            onBlur={() => handleFieldSave(receipt.id, 'store_name', storeValue)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') handleFieldSave(receipt.id, 'store_name', storeValue)
                              if (e.key === 'Escape') setEditingStore(null)
                            }}
                            className="text-sm font-medium px-2 py-0.5 border border-blue-300 rounded-lg focus:outline-none w-32"
                            style={{ color: 'var(--foreground)' }}
                          />
                        ) : (
                          <span
                            className="text-sm font-medium cursor-pointer hover:underline"
                            style={{ color: 'var(--foreground)' }}
                            onClick={() => { setEditingStore(receipt.id); setStoreValue(receipt.store_name || '') }}
                          >
                            {receipt.store_name || '—'}
                          </span>
                        )}
                        {receipt.is_duplicate && (
                          <span className="text-xs px-1.5 py-0.5 rounded-full bg-orange-50 text-orange-500">重複</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
                      {receipt.amount != null ? `¥${receipt.amount.toLocaleString()}` : '—'}
                    </td>
                    {/* 勘定科目（選択式） */}
                    <td className="px-4 py-4">
                      <select
                        value={receipt.category || ''}
                        onChange={e => handleFieldSave(receipt.id, 'category', e.target.value)}
                        className="text-sm px-2 py-1 rounded-lg border border-gray-200 bg-white focus:outline-none focus:border-blue-300 max-w-32"
                        style={{ color: receipt.category ? 'var(--foreground)' : '#9ca3af' }}
                        onClick={e => e.stopPropagation()}
                      >
                        <option value="">未選択</option>
                        {categories.map(c => (
                          <option key={c.id} value={c.name}>{c.name}</option>
                        ))}
                      </select>
                    </td>
                    <td className="hidden md:table-cell px-4 py-4">
                      {receipt.confidence_score != null ? (
                        <div className="flex items-center gap-2">
                          <div className="w-14 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                            <div className="h-full rounded-full"
                              style={{
                                width: `${receipt.confidence_score}%`,
                                background: isLowConfidence ? '#ef4444' : 'var(--primary-gradient)',
                              }} />
                          </div>
                          <span className="text-xs" style={{ color: isLowConfidence ? '#ef4444' : '#6b7a8d' }}>
                            {receipt.confidence_score}点
                          </span>
                        </div>
                      ) : '—'}
                    </td>
                    <td className="hidden md:table-cell px-4 py-4">
                      {receipt.has_invoice ? (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 font-medium">
                          あり{receipt.invoice_number ? ` (${receipt.invoice_number})` : ''}
                        </span>
                      ) : (
                        <span className="text-xs" style={{ color: '#6b7a8d' }}>なし</span>
                      )}
                    </td>
                    {/* ステータス（クリックでポップオーバー） */}
                    <td className="px-4 py-4 relative">
                      <button
                        onClick={e => { e.stopPropagation(); setPopover(isPopoverOpen ? null : receipt.id) }}
                        className="text-xs font-medium px-2.5 py-1 rounded-full cursor-pointer hover:opacity-80 transition-opacity"
                        style={{ color: statusInfo.color, background: statusInfo.bg }}
                      >
                        {statusInfo.label} ▾
                      </button>
                      {isPopoverOpen && (
                        <div ref={popoverRef}
                          className="absolute z-10 left-0 mt-1 bg-white rounded-xl shadow-lg border border-gray-100 py-1 min-w-28"
                          style={{ top: '100%' }}>
                          {STATUS_OPTIONS.map(opt => (
                            <button key={opt.value}
                              onClick={() => handleStatusChange(receipt.id, opt.value)}
                              className="w-full text-left px-4 py-2 text-xs font-medium hover:bg-gray-50 transition-colors flex items-center gap-2"
                            >
                              <span className="w-2 h-2 rounded-full" style={{ background: opt.color }} />
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="hidden md:table-cell px-4 py-4">
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          sessionStorage.setItem('dashboard-scroll', window.scrollY.toString())
                          router.push(`/dashboard/receipts/${receipt.id}`)
                        }}
                        className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 hover:border-blue-300 transition-colors"
                        style={{ color: 'var(--primary)' }}>
                        詳細
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          </div>
        )}
      </div>
    </div>

    {/* CSV出力モーダル */}
    {csvDialog && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ background: 'rgba(0,0,0,0.4)' }}
        onClick={() => setCsvDialog(false)}>
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6"
          onClick={e => e.stopPropagation()}>
          <h2 className="text-base font-bold mb-4" style={{ color: 'var(--foreground)' }}>CSV出力</h2>

          {/* 期間選択 */}
          <div className="mb-5">
            <p className="text-xs font-medium mb-2" style={{ color: '#6b7a8d' }}>出力する期間</p>
            <div className="flex items-center gap-2">
              <select
                value={csvYear}
                onChange={e => { setCsvYear(Number(e.target.value)); setCsvConfirmed(false) }}
                className="flex-1 px-3 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-blue-300"
              >
                {[now.getFullYear() - 1, now.getFullYear()].map(y => (
                  <option key={y} value={y}>{y}年</option>
                ))}
              </select>
              <select
                value={csvMonth}
                onChange={e => { setCsvMonth(Number(e.target.value)); setCsvConfirmed(false) }}
                className="flex-1 px-3 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-blue-300"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                  <option key={m} value={m}>{m}月</option>
                ))}
              </select>
            </div>
            <p className="text-xs mt-2" style={{ color: '#6b7a8d' }}>
              対象件数：{csvTargetReceipts.length}件
            </p>
          </div>

          {/* 未精算の警告 */}
          {csvUnpaidCount > 0 && (
            <div className={`rounded-xl px-4 py-3 mb-5 text-sm ${csvConfirmed ? 'bg-orange-50 border border-orange-200' : 'bg-yellow-50 border border-yellow-200'}`}>
              {csvConfirmed ? (
                <p className="text-orange-700 font-medium">
                  未精算が {csvUnpaidCount} 件含まれています。<br />
                  このまま出力しますか？
                </p>
              ) : (
                <p className="text-yellow-700">
                  未精算が {csvUnpaidCount} 件含まれています
                </p>
              )}
            </div>
          )}

          {/* ボタン */}
          <div className="flex gap-2">
            <button
              onClick={() => setCsvDialog(false)}
              className="flex-1 py-2.5 rounded-xl text-sm font-medium border border-gray-200 text-gray-500 hover:bg-gray-50"
            >
              キャンセル
            </button>
            <button
              onClick={handleDownloadCSV}
              disabled={csvTargetReceipts.length === 0}
              className="flex-1 py-2.5 rounded-xl text-sm font-medium text-white disabled:opacity-40"
              style={{ background: csvConfirmed && csvUnpaidCount > 0 ? '#f59e0b' : 'var(--primary-gradient)' }}
            >
              {csvConfirmed && csvUnpaidCount > 0 ? '承知してダウンロード' : 'ダウンロード'}
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  )
}
