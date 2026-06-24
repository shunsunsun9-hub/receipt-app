export default function MembersPage() {
  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--foreground)' }}>メンバー管理</h1>
        <p className="text-sm mt-1" style={{ color: '#6b7a8d' }}>
          組織メンバーの招待・ロール設定を行います
        </p>
      </div>
      <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
        <div className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, #eef4fb, #dceef8)' }}>
          <svg className="w-7 h-7" style={{ color: 'var(--primary-light)' }}
            fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
        </div>
        <p className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
          メンバー管理機能は準備中です
        </p>
        <p className="text-xs mt-1" style={{ color: '#6b7a8d' }}>
          近日実装予定
        </p>
      </div>
    </div>
  )
}
