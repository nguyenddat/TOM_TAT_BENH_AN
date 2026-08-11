import { useEffect, useRef, useState } from 'react'
import { Sparkles, Send, ThumbsUp, ThumbsDown } from 'lucide-react'
import type { ChatMessage } from '../types'

const SUMMARY_FIELDS: { key: string; label: string }[] = [
  { key: 'tom_tat_qua_trinh_dien_bien', label: 'Quá trình bệnh lý và diễn biến lâm sàng' },
  { key: 'tien_su_benh',                label: 'Tiền sử bệnh' },
  { key: 'dau_hieu_chinh',              label: 'Dấu hiệu lâm sàng chính' },
  { key: 'tom_tat_ket_qua',             label: 'Kết quả xét nghiệm / cận lâm sàng' },
  { key: 'pttt',                        label: 'Phẫu thuật / thủ thuật' },
  { key: 'tinh_trang_ra_vien',          label: 'Tình trạng ra viện' },
  { key: 'huongdieutri_out',            label: 'Hướng điều trị tiếp theo' },
  { key: 'chandoan_in_icd10',           label: 'Mã ICD-10 vào viện' },
  { key: 'chandoan_out_main_icd10',     label: 'Mã ICD-10 ra viện' },
]

function formatSummaryText(raw: string): string {
  try {
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const obj = parsed as Record<string, string>
      return SUMMARY_FIELDS
        .map(({ key, label }) => (obj[key] ? `${label}:\n${obj[key]}` : null))
        .filter(Boolean)
        .join('\n\n')
    }
  } catch {}
  return raw
}

interface MsgFeedback {
  val: 'up' | 'down' | null
  showReason: boolean
  reason: string
  sent: boolean
}

function blankFb(): MsgFeedback {
  return { val: null, showReason: false, reason: '', sent: false }
}

interface ChatMessageWithFb extends ChatMessage {
  fb: MsgFeedback
}

export default function PatientAiPanel({ patientId }: { patientId?: string }) {
  const [messages, setMessages] = useState<ChatMessageWithFb[]>([])
  const [history, setHistory] = useState<Array<{ role: string; content: string }>>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const scrollRef = useRef<HTMLDivElement>(null)
  const hasConversation = messages.length > 0

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages])

  async function handleSummarize() {
    if (!patientId?.trim() || isLoading) return

    const userMsg: ChatMessageWithFb = {
      id: Date.now().toString(),
      sender: 'doctor',
      senderName: 'Bác sĩ',
      content: 'Tóm tắt bệnh án này cho tôi',
      fb: blankFb(),
    }
    const assistantId = `${Date.now()}_ai`
    const placeholder: ChatMessageWithFb = {
      id: assistantId,
      sender: 'assistant',
      senderName: 'Trợ lý AI',
      content: '',
      fb: blankFb(),
    }

    setMessages((prev) => [...prev, userMsg, placeholder])
    setIsLoading(true)

    try {
      const res = await fetch('/api/summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ma_bn_an: patientId.trim() }),
      })
      if (!res.ok) {
        const detail = await res.json().catch(() => ({ detail: res.statusText }))
        throw new Error(detail.detail ?? `Lỗi ${res.status}`)
      }
      const data = await res.json()
      const text = formatSummaryText(data.summary ?? '')
      setMessages((prev) => prev.map((m) => (m.id === assistantId ? { ...m, content: text } : m)))
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Lỗi mạng — máy chủ có đang chạy không?'
      setMessages((prev) => prev.map((m) => (m.id === assistantId ? { ...m, content: `Lỗi: ${msg}` } : m)))
    } finally {
      setIsLoading(false)
    }
  }

  async function handleSend() {
    const text = input.trim()
    if (!text || isLoading) return

    const userMsg: ChatMessageWithFb = {
      id: Date.now().toString(),
      sender: 'doctor',
      senderName: 'Bác sĩ',
      content: text,
      fb: blankFb(),
    }
    const assistantId = `${Date.now()}_ai`
    const placeholder: ChatMessageWithFb = {
      id: assistantId,
      sender: 'assistant',
      senderName: 'Trợ lý AI',
      content: '',
      fb: blankFb(),
    }

    setMessages((prev) => [...prev, userMsg, placeholder])
    setInput('')
    setIsLoading(true)

    let accumulated = ''

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_id: patientId ?? '',
          query: text,
          chat_history: history,
        }),
      })

      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({ detail: `Lỗi ${res.status}` }))
        throw new Error(err.detail ?? `Lỗi ${res.status}`)
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })

        const parts = buffer.split('\n\n')
        buffer = parts.pop() ?? ''

        for (const part of parts) {
          const line = part.trim()
          if (!line.startsWith('data: ')) continue
          try {
            const event = JSON.parse(line.slice(6))
            if (event.type === 'token' && event.content) {
              accumulated += event.content
              const snapshot = accumulated
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantId ? { ...m, content: snapshot } : m))
              )
            } else if (event.type === 'error') {
              throw new Error(event.detail)
            }
          } catch {
            // ignore malformed SSE lines
          }
        }
      }

      setHistory((prev) => [
        ...prev,
        { role: 'user', content: text },
        { role: 'assistant', content: accumulated },
      ])
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Lỗi không xác định'
      setMessages((prev) =>
        prev.map((m) => (m.id === assistantId ? { ...m, content: `Lỗi: ${msg}` } : m))
      )
    } finally {
      setIsLoading(false)
    }
  }

  function setMsgFb(id: string, val: 'up' | 'down') {
    setMessages(prev => prev.map(m =>
      m.id === id ? { ...m, fb: { ...m.fb, val, showReason: val === 'down', sent: false } } : m
    ))
  }

  function setMsgReason(id: string, reason: string) {
    setMessages(prev => prev.map(m =>
      m.id === id ? { ...m, fb: { ...m.fb, reason } } : m
    ))
  }

  function sendMsgReason(id: string) {
    setMessages(prev => prev.map(m =>
      m.id === id ? { ...m, fb: { ...m.fb, sent: true, showReason: false } } : m
    ))
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto px-4 py-4 flex flex-col gap-4">
        {!hasConversation ? (
          <div className="m-auto flex flex-col items-center gap-3 text-center max-w-[260px]">
            <span className="w-11 h-11 rounded-full bg-primary-container text-primary flex items-center justify-center flex-none">
              <Sparkles size={20} />
            </span>
            <div className="text-[13px] text-muted-foreground">Chưa có hội thoại nào. Bắt đầu bằng cách tóm tắt bệnh án hoặc đặt câu hỏi.</div>
            <button
              onClick={handleSummarize}
              disabled={isLoading || !(patientId ?? '').trim()}
              className="flex items-center justify-center gap-2 py-3 px-5 bg-primary text-white rounded-[8px] text-[13px] font-semibold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-opacity"
            >
              <Sparkles size={15} />
              Tóm tắt bệnh án
            </button>
          </div>
        ) : (
          <>
            {messages.map((msg) => {
              const isUser = msg.sender === 'doctor'
              const isAi = msg.sender === 'assistant'
              return (
                <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                  <div className="flex flex-col gap-[6px] max-w-[86%]">
                    <div
                      className="text-[13px] leading-relaxed whitespace-pre-wrap px-[13px] py-[9px]"
                      style={{
                        background: isUser ? '#2f6fed' : '#f1f5fb',
                        color: isUser ? '#fff' : '#16263d',
                        borderRadius: isUser ? '13px 13px 4px 13px' : '13px 13px 13px 4px',
                      }}
                    >
                      {msg.content || (isAi ? (
                        <span className="flex gap-1">
                          {[0, 0.2, 0.4].map((delay, i) => (
                            <span
                              key={i}
                              className="w-[6px] h-[6px] rounded-full bg-[#9aa7ba] inline-block"
                              style={{ animation: `blink 1.2s infinite ${delay}s` }}
                            />
                          ))}
                        </span>
                      ) : null)}
                    </div>

                    {isAi && msg.content && (
                      <div className="flex items-center gap-[6px]">
                        <button
                          onClick={() => setMsgFb(msg.id, 'up')}
                          className="w-[24px] h-[24px] inline-flex items-center justify-center rounded-[4px] border transition-colors"
                          style={{
                            border: `1px solid ${msg.fb.val === 'up' ? '#cfe0fc' : '#e4eaf2'}`,
                            background: msg.fb.val === 'up' ? '#eef4fe' : '#fff',
                            color: msg.fb.val === 'up' ? '#2f6fed' : '#9aa7ba',
                          }}
                        >
                          <ThumbsUp size={12} />
                        </button>
                        <button
                          onClick={() => setMsgFb(msg.id, 'down')}
                          className="w-[24px] h-[24px] inline-flex items-center justify-center rounded-[4px] border transition-colors"
                          style={{
                            border: `1px solid ${msg.fb.val === 'down' ? '#f0c9c4' : '#e4eaf2'}`,
                            background: msg.fb.val === 'down' ? '#fdf0ee' : '#fff',
                            color: msg.fb.val === 'down' ? '#d8584f' : '#9aa7ba',
                          }}
                        >
                          <ThumbsDown size={12} />
                        </button>
                        {msg.fb.sent && (
                          <span className="text-[11px] text-[#1d9a6c]">✓ Đã ghi nhận</span>
                        )}
                      </div>
                    )}

                    {isAi && msg.fb.showReason && !msg.fb.sent && (
                      <div className="bg-[#fdf3f1] border border-[#f3d9d4] rounded-[5px] p-2">
                        <textarea
                          value={msg.fb.reason}
                          onChange={(e) => setMsgReason(msg.id, e.target.value)}
                          placeholder="Câu trả lời chưa đúng ở đâu? (không bắt buộc)"
                          className="w-full h-[42px] text-[12px] border border-[#f0d3cd] rounded-md p-[6px] resize-none outline-none font-[inherit] bg-card text-foreground"
                        />
                        <button
                          onClick={() => sendMsgReason(msg.id)}
                          className="mt-[6px] px-3 py-[5px] bg-[#d8584f] text-white text-[11px] font-semibold rounded-md border-none cursor-pointer font-[inherit]"
                        >
                          Gửi
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </>
        )}
      </div>

      <div className="px-4 py-3 border-t border-border flex gap-2 flex-none bg-card">
        <button
          onClick={handleSummarize}
          disabled={isLoading || !(patientId ?? '').trim()}
          title="Tóm tắt bệnh án"
          className="w-[40px] flex-none flex items-center justify-center border border-border rounded-[5px] bg-card text-primary cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary-container/40 transition-colors"
        >
          <Sparkles size={16} />
        </button>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && handleSend()}
          placeholder="Hỏi về bệnh nhân…"
          className="flex-1 px-3 py-[10px] border border-border rounded-[5px] text-[13px] outline-none font-[inherit] text-foreground bg-background focus:border-primary transition-colors"
        />
        <button
          onClick={handleSend}
          disabled={isLoading}
          className="w-[40px] flex-none flex items-center justify-center bg-primary text-white rounded-[5px] border-none cursor-pointer disabled:opacity-50"
        >
          <Send size={16} />
        </button>
      </div>

      <style>{`
        @keyframes blink {
          0%, 80%, 100% { opacity: .2; }
          40% { opacity: 1; }
        }
      `}</style>
    </div>
  )
}
