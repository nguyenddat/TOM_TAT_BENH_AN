import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Sparkles, FileDown, X } from 'lucide-react'
import Header from '../components/Header'
import Footer from '../components/Footer'
import PatientData from '../components/PatientData'
import PatientAiPanel from '../components/PatientAiPanel'
import '../App.css'

const AI_WIDTH_KEY = 'ai-sidebar-width'
const MIN_WIDTH = 320
const MAX_WIDTH = 900

function getInitialWidth(): number {
  const saved = Number(localStorage.getItem(AI_WIDTH_KEY))
  if (saved && saved >= MIN_WIDTH && saved <= MAX_WIDTH) return saved
  return 420
}

export default function PatientPage() {
  const { patientId } = useParams<{ patientId: string }>()
  const [data, setData] = useState<Record<string, string> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [aiOpen, setAiOpen] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')
  const [aiWidth, setAiWidth] = useState(getInitialWidth)
  const [resizing, setResizing] = useState(false)
  const resizingRef = useRef(false)
  const [headerHeight, setHeaderHeight] = useState(0)

  useEffect(() => {
    const el = document.querySelector('header')
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setHeaderHeight(entry.contentRect.height))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    if (!patientId) return
    setLoading(true)
    setError('')
    setData(null)
    async function load() {
      try {
        const r = await fetch(`/api/patient/${patientId}`)
        if (!r.ok) {
          const e = await r.json().catch(() => ({ detail: `Lỗi ${r.status}` }))
          throw new Error(e.detail ?? `Lỗi ${r.status}`)
        }
        const d = await r.json()
        setData(d.data)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Lỗi không xác định')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [patientId])

  useEffect(() => {
    function onMove(e: MouseEvent) {
      if (!resizingRef.current) return
      const w = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, window.innerWidth - e.clientX))
      setAiWidth(w)
    }
    function onUp() {
      if (!resizingRef.current) return
      resizingRef.current = false
      setResizing(false)
      setAiWidth(w => {
        localStorage.setItem(AI_WIDTH_KEY, String(w))
        return w
      })
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [])

  function startResize() {
    resizingRef.current = true
    setResizing(true)
  }

  async function handleExportDocx() {
    const pid = (patientId ?? '').trim()
    if (!pid || exporting) return
    setExporting(true)
    setExportError('')
    try {
      const summaryRes = await fetch('/api/summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ma_bn_an: pid }),
      })
      if (!summaryRes.ok) {
        const detail = await summaryRes.json().catch(() => ({ detail: summaryRes.statusText }))
        throw new Error(detail.detail ?? `Lỗi ${summaryRes.status}`)
      }
      const summaryData = await summaryRes.json()
      const summary = String(summaryData.summary ?? '').trim()
      if (!summary) throw new Error('Không có tóm tắt để xuất')

      const exportRes = await fetch('/api/export-docx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ma_bn_an: pid, summary }),
      })
      if (!exportRes.ok) {
        const detail = await exportRes.json().catch(() => ({ detail: exportRes.statusText }))
        throw new Error(detail.detail ?? `Lỗi ${exportRes.status}`)
      }
      const blob = await exportRes.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `tom_tat_${pid}.docx`
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      setExportError(e instanceof Error ? e.message : 'Lỗi không xác định')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className={`min-h-screen flex flex-col bg-background ${resizing ? 'select-none' : ''}`}>
      <Header />

      {/* content area — natural page scroll (most robust across browsers/resolutions), margin-right co giãn when AI panel open */}
      <div
        className="relative flex-1"
        style={{
          marginRight: aiOpen ? aiWidth : 0,
          transition: resizing ? 'none' : 'margin-right .2s ease',
        }}
      >
        <main className="w-full max-w-[1320px] mx-auto px-3 sm:px-4 lg:px-6 py-3 lg:py-4 pb-6">
          <PatientData data={data} loading={loading} error={error} patientId={patientId} headerHeight={headerHeight} />
        </main>
        <Footer />

        {/* AI sidebar toggle */}
        {!aiOpen && (
          <button
            onClick={() => setAiOpen(true)}
            className="fixed z-40 w-10 h-10 rounded-full bg-primary text-white shadow-lg hover:scale-105 transition-transform grid place-items-center"
            style={{
              top: headerHeight + 16,
              right: 20,
            }}
            aria-label="Mở tính năng AI"
            title="Tính năng AI"
          >
            <Sparkles size={17} className="block" />
          </button>
        )}

        {/* Export docx bubble — below AI toggle */}
        <button
          onClick={handleExportDocx}
          disabled={exporting || !(patientId ?? '').trim()}
          className="fixed z-40 w-10 h-10 rounded-full bg-card border border-border text-primary shadow-lg hover:scale-105 transition-transform grid place-items-center disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
          style={{
            top: headerHeight + 16 + 50,
            right: 20,
          }}
          aria-label="Xuất báo cáo DOCX"
          title="Xuất báo cáo DOCX"
        >
          {exporting ? (
            <span className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          ) : (
            <FileDown size={17} className="block" />
          )}
        </button>
        {exportError && (
          <div
            className="fixed z-40 max-w-[240px] text-[12px] bg-[#fdf0ee] border border-[#f3d9d4] text-[#b5544b] rounded-md px-3 py-2 shadow-lg"
            style={{ top: headerHeight + 16 + 96, right: 20 }}
          >
            {exportError}
          </div>
        )}
      </div>

      {/* AI sidebar — fixed below header, never covers nav bar, pinned to viewport while page scrolls */}
      <div
        className="fixed right-0 bg-background border-l border-border shadow-2xl flex flex-col overflow-hidden z-50"
        style={{
          top: headerHeight,
          height: `calc(100vh - ${headerHeight}px)`,
          width: aiOpen ? aiWidth : 0,
          transition: resizing ? 'none' : 'width .2s ease',
        }}
      >
        <div
          onMouseDown={startResize}
          className="absolute top-0 h-full w-[6px] -translate-x-1/2 cursor-col-resize z-10 group"
          style={{ left: 0 }}
        >
          <div className="w-[2px] h-full mx-auto bg-transparent group-hover:bg-primary transition-colors" />
        </div>
        <button
          onClick={() => setAiOpen(false)}
          className="absolute top-2 right-2 z-20 w-7 h-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted transition-colors"
          aria-label="Đóng tính năng AI"
          title="Đóng"
        >
          <X size={16} />
        </button>
        <div className="flex-1 min-h-0" style={{ width: aiWidth }}>
          <PatientAiPanel key={`ai-${patientId}`} patientId={patientId} />
        </div>
      </div>
    </div>
  )
}
