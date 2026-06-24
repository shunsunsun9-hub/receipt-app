'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'

type Status = 'loading' | 'ready' | 'linked' | 'error'

export default function LineConnectPage() {
  const router = useRouter()
  const [status, setStatus] = useState<Status>('loading')
  const [code, setCode] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const generateCode = useCallback(async () => {
    setStatus('loading')
    const res = await fetch('/api/line-connect', { method: 'POST' })
    if (!res.ok) {
      setErrorMsg('コードの生成に失敗しました')
      setStatus('error')
      return
    }
    const data = await res.json()
    setCode(data.code)
    setStatus('ready')
  }, [])

  useEffect(() => {
    generateCode()
  }, [generateCode])

  // 連携完了をポーリングで検知（3秒ごと）
  useEffect(() => {
    if (status !== 'ready') return

    const interval = setInterval(async () => {
      const res = await fetch('/api/line-connect')
      if (!res.ok) return
      const data = await res.json()
      if (data.linked) {
        setStatus('linked')
        clearInterval(interval)
        setTimeout(() => router.push('/dashboard'), 2000)
      }
    }, 3000)

    return () => clearInterval(interval)
  }, [status, router])

  const botId = process.env.NEXT_PUBLIC_LINE_BOT_BASIC_ID
  const lineUrl = botId
    ? `https://line.me/R/oaMessage/${botId}/?text=${encodeURIComponent(code)}`
    : null

  if (status === 'linked') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
          <svg className="w-8 h-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <p className="text-lg font-semibold text-gray-800">LINE連携が完了しました！</p>
        <p className="text-sm text-gray-500">ダッシュボードへ移動します...</p>
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto py-12">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-4"
          style={{ background: '#06C755' }}>
          <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
            <path d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.627-.63h2.386c.349 0 .63.285.63.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.627-.63.349 0 .631.285.631.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.629 0 .344-.281.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-gray-800 mb-2">LINE連携</h1>
        <p className="text-sm text-gray-500">
          LINEボットと連携すると、写真を送るだけで領収書が自動登録されます
        </p>
      </div>

      {status === 'loading' && (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2" style={{ borderColor: 'var(--primary)' }} />
        </div>
      )}

      {status === 'error' && (
        <div className="bg-red-50 border border-red-100 rounded-2xl p-6 text-center">
          <p className="text-red-600 text-sm mb-4">{errorMsg}</p>
          <button
            onClick={generateCode}
            className="text-sm font-medium px-4 py-2 rounded-lg bg-red-100 text-red-700"
          >
            再試行
          </button>
        </div>
      )}

      {status === 'ready' && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 space-y-6">
          {/* 手順 */}
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 rounded-full text-xs font-bold text-white flex items-center justify-center"
                style={{ background: 'var(--primary-gradient)' }}>1</span>
              <div>
                <p className="text-sm font-medium text-gray-700">下のボタンをタップ</p>
                <p className="text-xs text-gray-400 mt-0.5">LINEが開き、連携コードが自動入力されます</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 rounded-full text-xs font-bold text-white flex items-center justify-center"
                style={{ background: 'var(--primary-gradient)' }}>2</span>
              <div>
                <p className="text-sm font-medium text-gray-700">LINEで送信</p>
                <p className="text-xs text-gray-400 mt-0.5">そのまま送信ボタンを押すだけ</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 rounded-full text-xs font-bold text-white flex items-center justify-center"
                style={{ background: 'var(--primary-gradient)' }}>3</span>
              <div>
                <p className="text-sm font-medium text-gray-700">このページで自動確認</p>
                <p className="text-xs text-gray-400 mt-0.5">連携完了後、自動でダッシュボードへ移動します</p>
              </div>
            </div>
          </div>

          {/* 連携コード表示 */}
          <div className="bg-gray-50 rounded-xl px-6 py-4 text-center">
            <p className="text-xs text-gray-400 mb-1">連携コード（有効期限：24時間）</p>
            <p className="text-2xl font-bold tracking-widest" style={{ color: 'var(--primary)', fontFamily: 'monospace' }}>
              {code}
            </p>
          </div>

          {/* LINEで送信ボタン or 手動案内 */}
          {lineUrl ? (
            <a
              href={lineUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full py-3.5 rounded-xl text-white font-medium text-sm transition-opacity hover:opacity-90"
              style={{ background: '#06C755' }}
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.627-.63h2.386c.349 0 .63.285.63.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.627-.63.349 0 .631.285.631.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.629 0 .344-.281.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314" />
              </svg>
              LINEで送信する
            </a>
          ) : (
            <div className="bg-yellow-50 border border-yellow-100 rounded-xl px-5 py-4 text-sm text-yellow-800">
              上のコードをコピーして、LINEボットに送信してください
            </div>
          )}

          {/* ポーリング中の表示 */}
          <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            連携完了を待っています...
          </div>

          {/* スキップ */}
          <button
            onClick={() => router.push('/dashboard')}
            className="w-full text-center text-xs text-gray-400 hover:text-gray-600 transition-colors py-1"
          >
            あとで設定する →
          </button>
        </div>
      )}
    </div>
  )
}
