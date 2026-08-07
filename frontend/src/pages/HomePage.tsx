import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileText, Activity, CheckCircle2, UserPlus, AlertTriangle, Mars, Venus, User, SlidersHorizontal, X, Search } from 'lucide-react'
import Header from '../components/Header'
import Footer from '../components/Footer'
import { Card } from '../components/ui/card'
import { Badge } from '../components/ui/badge'

type PatientKey = 'active' | 'stable'
type FilterKey = 'all' | PatientKey
type GenderFilter = 'all' | '1' | '2'

interface Patient {
  code: string
  name: string
  gender: string
  age: number
  diagnosis: string
  reason: string
  dept: string
  visit: string
  visitDate: string
  status: string
  key: PatientKey
  rawVisitDate: string
  missingOutDiagnosis: boolean
}

interface RawPatient {
  ma_bn_an: string
  ho_ten: string
  dm_gioitinhid: string
  birthdayyear: string
  departmentid: string
  medicalrecorddate_in: string
  medicalrecorddate_out: string
  chandoan_out_main: string
  chandoan_in: string
  lydobnvaonoitru: string
}

const STATUS_STYLES: Record<PatientKey, { statusFg: string; avatarFg: string }> = {
  active: { statusFg: '#3B63E0', avatarFg: '#3B63E0' },
  stable: { statusFg: '#2E8B57', avatarFg: '#2E8B57' },
}

const FILTERS: { key: FilterKey; label: string; dot: string }[] = [
  { key: 'all', label: 'Tất cả', dot: '#9AA3B8' },
  { key: 'active', label: 'Đang điều trị', dot: '#3B63E0' },
  { key: 'stable', label: 'Đã ra viện', dot: '#2E8B57' },
]

const CURRENT_YEAR = new Date().getFullYear()

function relativeDate(dateStr: string): string {
  if (!dateStr) return 'Không rõ'
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return dateStr
  const diffMs = Date.now() - d.getTime()
  const diffDays = Math.floor(diffMs / 86400000)
  if (diffDays === 0) return 'Hôm nay'
  if (diffDays === 1) return 'Hôm qua'
  if (diffDays < 7) return `${diffDays} ngày trước`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} tuần trước`
  return `${Math.floor(diffDays / 30)} tháng trước`
}

function formatDMY(dateStr: string): string {
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return ''
  const day = String(d.getDate()).padStart(2, '0')
  const month = String(d.getMonth() + 1).padStart(2, '0')
  return `${day}/${month}/${d.getFullYear()}`
}

function mapRawPatient(r: RawPatient): Patient {
  const discharged = !!r.medicalrecorddate_out
  return {
    code: r.ma_bn_an,
    name: r.ho_ten || r.ma_bn_an,
    gender: r.dm_gioitinhid,
    age: r.birthdayyear ? CURRENT_YEAR - parseInt(r.birthdayyear, 10) : 0,
    diagnosis: r.chandoan_out_main || r.chandoan_in || 'Chưa có chẩn đoán',
    reason: r.lydobnvaonoitru || '',
    dept: r.departmentid || 'N/A',
    visit: relativeDate(r.medicalrecorddate_in),
    visitDate: formatDMY(r.medicalrecorddate_in),
    status: discharged ? 'Đã ra viện' : 'Đang điều trị',
    key: discharged ? 'stable' : 'active',
    rawVisitDate: r.medicalrecorddate_in,
    missingOutDiagnosis: discharged && !r.chandoan_out_main,
  }
}

function isWithinLastDays(dateStr: string, days: number): boolean {
  if (!dateStr) return false
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return false
  const diffMs = Date.now() - d.getTime()
  return diffMs >= 0 && diffMs <= days * 86400000
}

function GenderAvatar({ gender, color }: { gender: string; color: string }) {
  const Icon = gender === '1' ? Mars : gender === '2' ? Venus : User
  return (
    <div
      className="flex-none w-11 h-11 rounded-lg flex items-center justify-center"
      style={{ background: `${color}22`, color }}
    >
      <Icon size={20} strokeWidth={2} />
    </div>
  )
}

export default function HomePage() {
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all')
  const [query, setQuery] = useState('')
  const [exactDate, setExactDate] = useState('')
  const [patients, setPatients] = useState<Patient[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [genderFilter, setGenderFilter] = useState<GenderFilter>('all')
  const navigate = useNavigate()

  const PAGE_SIZE = 5

  useEffect(() => {
    fetch('/api/patients')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json()
      })
      .then((data) => {
        setPatients((data.patients as RawPatient[]).map(mapRawPatient))
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const filtered = patients.filter((p) => {
    const q = query.trim().toLowerCase()
    const matchQ = !q || p.code.toLowerCase().includes(q)
    const matchExact = !exactDate || (p.rawVisitDate && p.rawVisitDate.slice(0, 10) === exactDate)
    const matchF = activeFilter === 'all' || p.key === activeFilter
    const matchG = genderFilter === 'all' || p.gender === genderFilter
    const matchFrom = !dateFrom || (p.rawVisitDate && p.rawVisitDate.slice(0, 10) >= dateFrom)
    const matchTo = !dateTo || (p.rawVisitDate && p.rawVisitDate.slice(0, 10) <= dateTo)
    return matchQ && matchExact && matchF && matchG && matchFrom && matchTo
  })

  const hasAdvancedFilters = !!dateFrom || !!dateTo || genderFilter !== 'all' || activeFilter !== 'all'

  function resetAdvancedFilters() {
    setDateFrom('')
    setDateTo('')
    setGenderFilter('all')
    setActiveFilter('all')
    setPage(1)
  }

  function resetBasicFilters() {
    setQuery('')
    setExactDate('')
    setPage(1)
  }

  const totalCount = patients.length
  const activeCount = patients.filter((p) => p.key === 'active').length
  const stableCount = patients.filter((p) => p.key === 'stable').length
  const newCount = patients.filter((p) => isWithinLastDays(p.rawVisitDate, 7)).length
  const missingDiagnosisCount = patients.filter((p) => p.missingOutDiagnosis).length

  const kpis: { label: string; sub: string; value: number; color: string; icon: typeof FileText; warn?: boolean }[] = [
    { label: 'Tổng hồ sơ', sub: 'Toàn bộ bệnh án', value: totalCount, color: '#3B63E0', icon: FileText },
    { label: 'Đang điều trị', sub: 'Chưa ra viện', value: activeCount, color: '#3B63E0', icon: Activity },
    { label: 'Đã ra viện', sub: 'Hoàn tất điều trị', value: stableCount, color: '#2E8B57', icon: CheckCircle2 },
    { label: 'Hồ sơ mới', sub: 'Trong 7 ngày', value: newCount, color: '#6D5FE0', icon: UserPlus },
    { label: 'Thiếu chẩn đoán ra viện', sub: 'Cần bổ sung', value: missingDiagnosisCount, color: '#C4531D', icon: AlertTriangle, warn: true },
  ]

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const hasBasicFilters = !!query || !!exactDate
  const countLabel = `${filtered.length} hồ sơ${hasBasicFilters || hasAdvancedFilters ? ' (đã lọc)' : ''}`

  function goTo(p: number) {
    setPage(Math.max(1, Math.min(p, totalPages)))
    window.scrollTo({ top: document.getElementById('patient-list')?.offsetTop ?? 0, behavior: 'smooth' })
  }

  function changeFilter(f: FilterKey) {
    setActiveFilter(f)
    setPage(1)
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      <main className="flex-1 w-full max-w-[1240px] mx-auto px-3 sm:px-4 lg:px-6 py-3 lg:py-4 pb-6">
        <div className="flex items-start justify-between gap-3 flex-wrap mb-3">
          <div>
            <h1 className="text-[18px] font-bold tracking-[-0.01em] text-foreground m-0">Tìm kiếm bệnh án</h1>
            <p className="text-[12.5px] text-muted-foreground m-0">Tra cứu và theo dõi hồ sơ bệnh nhân</p>
          </div>
          <Badge variant="secondary">{loading ? 'Đang tải' : countLabel}</Badge>
        </div>

        {/* KPI ROW */}
        <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5 mb-3">
          {kpis.map((k) => {
            const Icon = k.icon
            return (
              <Card key={k.label} className="p-3">
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <span className="text-[12.5px] font-medium text-muted-foreground">{k.label}</span>
                  <span
                    className="flex-none w-7 h-7 rounded-lg flex items-center justify-center"
                    style={{ background: `${k.color}22`, color: k.color }}
                  >
                    <Icon size={14} strokeWidth={2} />
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-[21px] font-extrabold tracking-[-0.02em]" style={{ color: k.color }}>
                    {loading ? '—' : k.value}
                  </div>
                  {k.warn && !loading && k.value > 0 && (
                    <Badge variant="destructive">Cần chú ý</Badge>
                  )}
                </div>
                <div className="text-[11.5px] text-muted-foreground mt-0.5">{k.sub}</div>
              </Card>
            )
          })}
        </section>

        {/* PATIENT LIST */}
        <section>
          <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
            <h2 className="flex items-center gap-1.5 text-[14px] font-bold text-foreground m-0">
              <FileText size={14} className="text-primary" />
              Danh sách bệnh nhân
            </h2>
          </div>

          {/* BASIC FILTER ROW */}
          <Card className="p-3 mb-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
              <div>
                <label className="block text-[11.5px] font-semibold text-muted-foreground mb-1">Mã bệnh án</label>
                <div className="relative">
                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => { setQuery(e.target.value); setPage(1) }}
                    placeholder="Nhập mã bệnh án…"
                    className="w-full pl-8 pr-2.5 py-1.5 border border-border rounded-md bg-card text-[13px] text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 transition-colors"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11.5px] font-semibold text-muted-foreground mb-1">Ngày vào viện</label>
                <input
                  type="date"
                  value={exactDate}
                  onChange={(e) => { setExactDate(e.target.value); setPage(1) }}
                  className="w-full px-2.5 py-1.5 border border-border rounded-md bg-card text-[13px] text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 transition-colors"
                />
              </div>
              <div className="flex items-end gap-2">
                <button
                  onClick={() => setAdvancedOpen((o) => !o)}
                  className={`flex-1 flex items-center justify-center gap-[7px] px-3 py-[9px] rounded-md text-[12.5px] font-semibold border cursor-pointer transition-colors ${advancedOpen || hasAdvancedFilters ? 'bg-primary-container text-primary border-primary/30' : 'bg-card text-muted-foreground border-border hover:bg-accent'}`}
                >
                  <SlidersHorizontal size={13} />
                  Bộ lọc nâng cao
                  {hasAdvancedFilters && (
                    <span className="w-[7px] h-[7px] rounded-full flex-none bg-primary" />
                  )}
                </button>
                {hasBasicFilters && (
                  <button
                    onClick={resetBasicFilters}
                    title="Xóa bộ lọc cơ bản"
                    className="w-[34px] h-[34px] flex-none rounded-md border border-border bg-card flex items-center justify-center text-muted-foreground hover:bg-accent transition-colors"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
          </Card>

          {advancedOpen && (
            <Card className="p-3 mb-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
                <div>
                  <label className="block text-[11.5px] font-semibold text-muted-foreground mb-1">Từ ngày vào viện</label>
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => { setDateFrom(e.target.value); setPage(1) }}
                    className="w-full px-2.5 py-1.5 border border-border rounded-md bg-card text-[13px] text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] font-semibold text-muted-foreground mb-1">Đến ngày vào viện</label>
                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => { setDateTo(e.target.value); setPage(1) }}
                    className="w-full px-2.5 py-1.5 border border-border rounded-md bg-card text-[13px] text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] font-semibold text-muted-foreground mb-1">Giới tính</label>
                  <select
                    value={genderFilter}
                    onChange={(e) => { setGenderFilter(e.target.value as GenderFilter); setPage(1) }}
                    className="w-full px-2.5 py-1.5 border border-border rounded-md bg-card text-[13px] text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 transition-colors"
                  >
                    <option value="all">Tất cả</option>
                    <option value="1">Nam</option>
                    <option value="2">Nữ</option>
                  </select>
                </div>
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <label className="block text-[11.5px] font-semibold text-muted-foreground mb-1">Trạng thái điều trị</label>
                    <select
                      value={activeFilter}
                      onChange={(e) => changeFilter(e.target.value as FilterKey)}
                      className="w-full px-2.5 py-1.5 border border-border rounded-md bg-card text-[13px] text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 transition-colors"
                    >
                      {FILTERS.map((f) => (
                        <option key={f.key} value={f.key}>{f.label}</option>
                      ))}
                    </select>
                  </div>
                  <button
                    onClick={resetAdvancedFilters}
                    disabled={!hasAdvancedFilters}
                    title="Xóa bộ lọc nâng cao"
                    className="w-[30px] h-[30px] flex-none rounded-md border border-border bg-card flex items-center justify-center text-muted-foreground hover:bg-accent disabled:opacity-40 disabled:cursor-default transition-colors"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
            </Card>
          )}

          {error && (
            <div className="mb-3 px-4 py-3 bg-destructive/10 border border-destructive/30 rounded-md text-destructive text-[13px]">
              Không thể tải danh sách bệnh nhân: {error}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="p-3.5 animate-pulse flex gap-3">
                  <div className="w-11 h-11 rounded-lg bg-muted flex-none" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 bg-muted rounded w-3/4" />
                    <div className="h-3 bg-muted rounded w-1/2" />
                    <div className="h-3 bg-muted rounded w-2/3" />
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <div id="patient-list" className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {paginated.map((p) => {
                const s = STATUS_STYLES[p.key]
                return (
                  <Card
                    key={p.code}
                    className="p-3.5 text-left cursor-pointer flex gap-3 items-start hover:border-primary/40 hover:shadow-md transition-all duration-150"
                    onClick={() => navigate(`/patient/${p.code}`)}
                  >
                    <GenderAvatar gender={p.gender} color={s.avatarFg} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2.5">
                        <span className="text-[14px] font-bold text-foreground truncate">{p.name}</span>
                        <span className="flex-none text-[11px] font-bold tracking-[0.04em] text-muted-foreground">{p.code}</span>
                      </div>
                      <div className="text-[12.5px] text-muted-foreground mt-1 mb-2.5 truncate">
                        {p.reason || p.diagnosis}
                      </div>
                      <div className="flex items-center justify-between gap-2.5">
                        <span
                          className="inline-flex items-center gap-[6px] px-2.5 py-[3px] rounded-full text-[11.5px] font-semibold"
                          style={{ background: `${s.statusFg}22`, color: s.statusFg }}
                        >
                          <span className="w-1.5 h-1.5 rounded-full flex-none" style={{ background: s.statusFg }} />
                          {p.status}
                        </span>
                        <span className="text-[11.5px] text-muted-foreground">{p.visitDate || p.visit}</span>
                      </div>
                    </div>
                  </Card>
                )
              })}
              {paginated.length === 0 && (
                <div className="sm:col-span-2 text-center py-14 text-muted-foreground text-[13.5px]">
                  Không tìm thấy bệnh nhân phù hợp
                </div>
              )}
            </div>
          )}

          {!loading && totalPages > 1 && (
            <div className="flex items-center justify-between mt-3">
              <span className="text-[12.5px] text-muted-foreground">
                Trang {safePage} / {totalPages} · {filtered.length} hồ sơ
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => goTo(safePage - 1)}
                  disabled={safePage === 1}
                  className="w-8 h-8 flex items-center justify-center rounded-md border border-border bg-card text-muted-foreground text-[13px] font-semibold cursor-pointer hover:border-primary/40 disabled:opacity-40 disabled:cursor-default transition-colors"
                >
                  ‹
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
                  .reduce<(number | '…')[]>((acc, p, idx, arr) => {
                    if (idx > 0 && p - (arr[idx - 1] as number) > 1) acc.push('…')
                    acc.push(p)
                    return acc
                  }, [])
                  .map((p, idx) =>
                    p === '…' ? (
                      <span key={`ellipsis-${idx}`} className="w-8 h-8 flex items-center justify-center text-muted-foreground/60 text-[13px]">…</span>
                    ) : (
                      <button
                        key={p}
                        onClick={() => goTo(p)}
                        className={`w-8 h-8 flex items-center justify-center rounded-md border text-[13px] font-semibold cursor-pointer transition-colors ${p === safePage ? 'bg-foreground text-background border-foreground' : 'bg-card text-muted-foreground border-border hover:border-primary/40'}`}
                      >
                        {p}
                      </button>
                    )
                  )}
                <button
                  onClick={() => goTo(safePage + 1)}
                  disabled={safePage === totalPages}
                  className="w-8 h-8 flex items-center justify-center rounded-md border border-border bg-card text-muted-foreground text-[13px] font-semibold cursor-pointer hover:border-primary/40 disabled:opacity-40 disabled:cursor-default transition-colors"
                >
                  ›
                </button>
              </div>
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  )
}
