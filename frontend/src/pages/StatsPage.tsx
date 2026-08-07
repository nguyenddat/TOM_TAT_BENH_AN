import { useMemo, useState } from 'react'
import { LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { MessageSquare, Stethoscope, ThumbsUp, RefreshCw, TrendingUp, PieChart as PieChartIcon, LayoutGrid } from 'lucide-react'
import Header from '../components/Header'
import Footer from '../components/Footer'
import { Card } from '../components/ui/card'
import { Badge } from '../components/ui/badge'

type RangeKey = '7' | '14' | '30' | '90'

const RANGE_OPTIONS: { key: RangeKey; label: string }[] = [
  { key: '7', label: '7 ngày' },
  { key: '14', label: '14 ngày' },
  { key: '30', label: '30 ngày' },
  { key: '90', label: '90 ngày' },
]

function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function formatVN(d: Date): string {
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
}

function seededRandom(seed: string): number {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0
  return (h % 1000) / 1000
}

function genDailySeries(start: Date, end: Date, nonce: number) {
  const days: { date: string; label: string; value: number }[] = []
  const d = new Date(start)
  while (d <= end) {
    const r = seededRandom(`${toISODate(d)}-${nonce}`)
    days.push({
      date: toISODate(d),
      label: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
      value: Math.round(8 + r * 40),
    })
    d.setDate(d.getDate() + 1)
  }
  return days
}

// Mock topic clusters — proxy cho kết quả phân cụm câu hỏi (vd. clustering embedding sau này).
const QUESTION_CLUSTERS = [
  { key: 'timmach', label: 'Tim mạch', base: 14 },
  { key: 'hohap', label: 'Hô hấp', base: 11 },
  { key: 'tieuhoa', label: 'Tiêu hóa', base: 9 },
  { key: 'nhikhoa', label: 'Nhi khoa', base: 7 },
  { key: 'khac', label: 'Khác', base: 6 },
] as const

const MEMBERS_PER_CLUSTER = 6
const CLUSTER_GRAY = '#C7CCDA'
const CLUSTER_RED = '#E0463B'

function weekStart(d: Date): Date {
  const s = new Date(d)
  const day = (s.getDay() + 6) % 7 // Mon = 0
  s.setDate(s.getDate() - day)
  s.setHours(0, 0, 0, 0)
  return s
}

const WEEKDAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

function distinctWeekKeys(start: Date, end: Date) {
  const keys = new Set<string>()
  const d = new Date(start)
  while (d <= end) {
    keys.add(toISODate(weekStart(d)))
    d.setDate(d.getDate() + 1)
  }
  return Array.from(keys).sort().slice(-MEMBERS_PER_CLUSTER)
}

// Mỗi cụm chủ đề: line xám = 1 tuần trong khoảng lọc (giá trị theo từng thứ), line đỏ = tâm cụm (trung bình các tuần theo từng thứ).
function genClusterSubplotSeries(start: Date, end: Date, nonce: number) {
  const weekKeys = distinctWeekKeys(start, end)
  const memberCount = weekKeys.length || 1
  return QUESTION_CLUSTERS.map((c) => {
    const data = WEEKDAY_LABELS.map((wd, dayIdx) => {
      const row: Record<string, number | string> = { label: wd }
      let sum = 0
      weekKeys.forEach((wk, m) => {
        const r = seededRandom(`${c.key}-${wk}-d${dayIdx}-${nonce}`)
        const v = Math.max(1, Math.round(c.base + (r - 0.5) * c.base * 1.2))
        row[`m${m}`] = v
        sum += v
      })
      row.centroid = Math.round(sum / memberCount)
      return row
    })
    return { key: c.key, label: c.label, data, memberCount }
  })
}

// Mock tỷ lệ nhãn đánh giá câu trả lời.
const FEEDBACK_LABELS = [
  { key: 'dung', label: 'Đúng', color: '#2E8B57', base: 55 },
  { key: 'sai', label: 'Sai', color: '#E0463B', base: 20 },
  { key: 'loi', label: 'Lỗi hệ thống', color: '#E0A83B', base: 15 },
  { key: 'khac', label: 'Khác', color: '#A7AFC2', base: 10 },
] as const

function genFeedbackDistribution(nonce: number) {
  const raw = FEEDBACK_LABELS.map((f) => {
    const r = seededRandom(`feedback-${f.key}-${nonce}`)
    return { ...f, raw: Math.max(1, f.base + (r - 0.5) * f.base * 0.8) }
  })
  const total = raw.reduce((sum, x) => sum + x.raw, 0)
  return raw.map((x) => ({ ...x, value: Math.round((x.raw / total) * 100) }))
}

export default function StatsPage() {
  const [range, setRange] = useState<RangeKey>('30')
  const [nonce, setNonce] = useState(0)

  const today = useMemo(() => new Date(), [])
  const fromDate = useMemo(() => {
    const d = new Date(today)
    d.setDate(d.getDate() - (parseInt(range, 10) - 1))
    return d
  }, [today, range])

  const rangeSeries = useMemo(() => genDailySeries(fromDate, today, nonce), [fromDate, today, nonce])
  const clusterSubplots = useMemo(() => genClusterSubplotSeries(fromDate, today, nonce), [fromDate, today, nonce])
  const feedbackDistribution = useMemo(() => genFeedbackDistribution(nonce), [nonce])

  const totalQuestions = rangeSeries.reduce((sum, d) => sum + d.value, 0)
  const activeDoctors = 2 + Math.round(seededRandom(`doctors-${range}-${nonce}`) * 14)
  const satisfaction = 78 + Math.round(seededRandom(`sat-${range}-${nonce}`) * 20)

  const kpis = [
    {
      label: 'Tổng số câu hỏi',
      value: totalQuestions,
      sub: `Trong ${RANGE_OPTIONS.find((r) => r.key === range)?.label}`,
      color: '#3B63E0',
      icon: MessageSquare,
    },
    {
      label: 'Bác sĩ hoạt động',
      value: activeDoctors,
      sub: 'Đã có hội thoại',
      color: '#2E8B57',
      icon: Stethoscope,
    },
    {
      label: 'Tỷ lệ hài lòng',
      value: `${satisfaction}%`,
      sub: 'Trên tổng phản hồi',
      color: '#6D5FE0',
      icon: ThumbsUp,
    },
  ]

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      <main className="flex-1 w-full max-w-[1240px] mx-auto px-3 sm:px-4 lg:px-6 py-3 lg:py-4 pb-6">
        <div className="flex items-start justify-between gap-3 flex-wrap mb-3">
          <div>
            <h1 className="text-[18px] font-bold tracking-[-0.01em] text-foreground m-0">Thống kê</h1>
            <p className="text-[12.5px] text-muted-foreground m-0">Tổng quan hoạt động hệ thống</p>
          </div>
          <Badge variant="secondary">Dữ liệu minh họa</Badge>
        </div>

        {/* FILTER ROW */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-3 items-end">
          <div>
            <label className="block text-[11.5px] font-semibold text-muted-foreground mb-1">Khoảng thời gian</label>
            <select
              value={range}
              onChange={(e) => setRange(e.target.value as RangeKey)}
              className="w-full px-2.5 py-1.5 border border-border rounded-md bg-card text-[13px] text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 transition-colors"
            >
              {RANGE_OPTIONS.map((o) => (
                <option key={o.key} value={o.key}>{o.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11.5px] font-semibold text-muted-foreground mb-1">Từ ngày</label>
            <div className="px-2.5 py-1.5 border border-border rounded-md bg-card text-[13px] text-foreground">
              {formatVN(fromDate)}
            </div>
          </div>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="block text-[11.5px] font-semibold text-muted-foreground mb-1">Đến ngày</label>
              <div className="px-2.5 py-1.5 border border-border rounded-md bg-card text-[13px] text-foreground">
                {formatVN(today)}
              </div>
            </div>
            <button
              onClick={() => setNonce((n) => n + 1)}
              title="Làm mới dữ liệu"
              className="w-[30px] h-[30px] flex-none rounded-md border border-border bg-card flex items-center justify-center text-muted-foreground hover:bg-accent transition-colors"
            >
              <RefreshCw size={14} />
            </button>
          </div>
        </section>

        {/* KPI ROW */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-3">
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
                <div className="text-[21px] font-extrabold tracking-[-0.02em]" style={{ color: k.color }}>
                  {k.value}
                </div>
                <div className="text-[11.5px] text-muted-foreground mt-0.5">{k.sub}</div>
              </Card>
            )
          })}
        </section>

        {/* CHART: câu hỏi theo ngày + tỷ lệ đánh giá câu trả lời */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 mb-2.5">
          <Card className="p-3">
            <h3 className="flex items-center gap-1.5 text-[13px] font-bold text-foreground mb-1.5">
              <TrendingUp size={14} className="text-primary" />
              Câu hỏi theo ngày
            </h3>
            <div className="h-[190px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={rangeSeries} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'currentColor' }} className="text-muted-foreground" interval="preserveStartEnd" />
                  <YAxis tick={{ fontSize: 11, fill: 'currentColor' }} className="text-muted-foreground" allowDecimals={false} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                  <Line type="monotone" dataKey="value" name="Câu hỏi" stroke="#3B63E0" strokeWidth={2.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-3">
            <h3 className="flex items-center gap-1.5 text-[13px] font-bold text-foreground mb-1.5">
              <PieChartIcon size={14} className="text-primary" />
              Tỷ lệ đánh giá câu trả lời
            </h3>
            <div className="h-[190px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={feedbackDistribution}
                    dataKey="value"
                    nameKey="label"
                    innerRadius={40}
                    outerRadius={65}
                    paddingAngle={2}
                  >
                    {feedbackDistribution.map((f) => (
                      <Cell key={f.key} fill={f.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ fontSize: 12, borderRadius: 8 }}
                    formatter={(value: number) => [`${value}%`, '']}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </section>

        {/* CHART: xu hướng hỏi đáp về chủ đề trong tuần (small multiples: line xám = tuần, line đỏ = tâm cụm) */}
        <section>
          <Card className="p-3">
            <h3 className="flex items-center gap-1.5 text-[13px] font-bold text-foreground mb-2">
              <LayoutGrid size={14} className="text-primary" />
              Xu hướng hỏi đáp về chủ đề trong tuần
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {clusterSubplots.map((cl) => (
                <div key={cl.key}>
                  <div className="text-[11.5px] font-semibold text-muted-foreground mb-1 text-center">{cl.label}</div>
                  <div className="h-[115px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={cl.data} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
                        <XAxis dataKey="label" tick={{ fontSize: 9, fill: 'currentColor' }} className="text-muted-foreground" />
                        <YAxis hide allowDecimals={false} />
                        <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                        {Array.from({ length: cl.memberCount }).map((_, m) => (
                          <Line
                            key={`m${m}`}
                            type="monotone"
                            dataKey={`m${m}`}
                            name={`Tuần #${m + 1}`}
                            stroke={CLUSTER_GRAY}
                            strokeWidth={1}
                            dot={false}
                            isAnimationActive={false}
                          />
                        ))}
                        <Line
                          type="monotone"
                          dataKey="centroid"
                          name="Tâm cụm"
                          stroke={CLUSTER_RED}
                          strokeWidth={2.5}
                          dot={false}
                          isAnimationActive={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </section>
      </main>

      <Footer />
    </div>
  )
}
