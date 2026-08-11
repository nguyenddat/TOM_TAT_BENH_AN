import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Moon, Sun, Menu, X } from 'lucide-react'

const THEME_KEY = 'theme'

function getInitialDark(): boolean {
  const saved = localStorage.getItem(THEME_KEY)
  if (saved) return saved === 'dark'
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export default function Header() {
  const [dark, setDark] = useState(getInitialDark)
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light')
  }, [dark])

  const onHome = location.pathname.startsWith('/patient')
  const onStats = location.pathname === '/dashboard' || location.pathname === '/'

  const navTabs = (
    <>
      <button
        onClick={() => { setMobileOpen(false); navigate('/dashboard') }}
        className={`px-2.5 py-1.5 rounded-md text-[13px] font-semibold transition-colors text-left ${onStats ? 'text-primary bg-primary-container' : 'text-on-surface-variant bg-transparent'}`}
      >
        Thống kê
      </button>
      <button
        onClick={() => { setMobileOpen(false); navigate('/patient') }}
        className={`px-2.5 py-1.5 rounded-md text-[13px] font-semibold transition-colors text-left ${onHome ? 'text-primary bg-primary-container' : 'text-on-surface-variant bg-transparent'}`}
      >
        Bệnh án
      </button>
      <button
        disabled
        title="Sắp ra mắt"
        className="px-2.5 py-1.5 rounded-md text-[13px] font-semibold text-on-surface-variant/50 cursor-not-allowed text-left"
      >
        Quản trị
      </button>
    </>
  )

  return (
    <header
      className="bg-surface-bright border-b border-outline-variant sticky top-0 z-30"
    >
      <div className="flex items-center gap-3 lg:gap-6 px-3 sm:px-4 lg:px-6 py-2">
        <div className="flex items-center gap-2 flex-none cursor-pointer" onClick={() => { setMobileOpen(false); navigate('/') }}>
          <svg width="28" height="28" viewBox="0 0 100 100" className="flex-none">
            <circle cx="50" cy="34" r="15" fill="#8DC63F"/>
            <path d="M50 46 C50 46 20 42 18 12 C48 12 50 46 50 46 Z" fill="#1E9B5A"/>
            <path d="M50 46 C50 46 80 42 82 12 C52 12 50 46 50 46 Z" fill="#1E9B5A"/>
            <path d="M6 66 C22 76 30 56 46 66 C30 76 22 56 6 66 Z" fill="#1D7FC4"/>
            <path d="M42 66 C58 76 66 56 82 66 C66 76 58 56 42 66 Z" fill="#1D7FC4"/>
          </svg>
          <div className="leading-tight">
            <div className="text-[14px] font-bold tracking-[-0.01em] text-on-surface whitespace-nowrap">Hỏi đáp Bệnh Án</div>
            <div className="text-[10px] font-medium text-on-surface-variant whitespace-nowrap">Bệnh viện UBHN</div>
          </div>
        </div>

        <nav className="hidden lg:flex items-center gap-0.5 flex-none">{navTabs}</nav>

        <div className="flex items-center gap-1.5 sm:gap-3 flex-none ml-auto">
          <button
            onClick={() => setDark((d) => !d)}
            title={dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            className="w-8 h-8 rounded-md border border-outline-variant flex items-center justify-center flex-none text-on-surface-variant hover:bg-surface-container transition-colors"
          >
            {dark ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <div className="hidden sm:block text-right leading-[1.2]">
            <div className="text-[13px] font-bold text-on-surface">BS. Nguyễn Văn A</div>
            <div className="text-[10px] font-semibold tracking-[0.1em] text-on-surface-variant uppercase">Nội khoa</div>
          </div>
          <div className="w-8 h-8 rounded-md bg-primary-container flex items-center justify-center flex-none">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="8" r="4" stroke="#7C93EC" strokeWidth="2"/>
              <path d="M5 20a7 7 0 0 1 14 0" stroke="#7C93EC" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="lg:hidden w-8 h-8 rounded-md border border-outline-variant flex items-center justify-center flex-none text-on-surface-variant hover:bg-surface-container transition-colors"
            aria-label="Menu"
          >
            {mobileOpen ? <X size={15} /> : <Menu size={15} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-outline-variant px-3 sm:px-4 py-3 flex flex-col gap-1">
          <nav className="flex flex-col gap-1">{navTabs}</nav>
        </div>
      )}
    </header>
  )
}
