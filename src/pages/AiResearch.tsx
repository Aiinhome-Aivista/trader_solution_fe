import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import { Badge, Button, Card, CardHeader, Input } from '@/components/ui/primitives'
import { SYMBOLS, UNIVERSE, useQuotes, type Quote } from '@/lib/market'
import { changeColor, cn, fmtCompact, fmtPct, fmtPrice } from '@/lib/utils'

const EXAMPLES = ['top gainers', 'tech stocks up more than 1%', 'losers in energy', 'volume above 30M', 'price under 100']

/** Local, rule-based parser over live quotes. This is NOT a language model. */
function run(text: string, all: Quote[]): { rows: Quote[]; explain: string } {
  const t = text.toLowerCase()
  let rows = [...all]
  const parts: string[] = []
  const sector =
    [...new Set(Object.values(UNIVERSE))].find((s) => t.includes(s.toLowerCase().split(' ')[0])) ??
    (t.includes('tech') ? 'Technology' : t.includes('bank') ? 'Financials' : undefined)
  if (sector) { rows = rows.filter((q) => q.sector === sector); parts.push(`sector = ${sector}`) }

  const pct = t.match(/(\d+(?:\.\d+)?)\s*%/)
  const down = /down|fell|below|under|less|loser|decliner/.test(t)
  if (pct) {
    const v = Number(pct[1])
    if (down) { rows = rows.filter((q) => q.changePct <= -v); parts.push(`change ≤ -${v}%`) }
    else { rows = rows.filter((q) => q.changePct >= v); parts.push(`change ≥ ${v}%`) }
  }
  const vol = t.match(/volume\s*(?:above|over|>|more than)?\s*(\d+(?:\.\d+)?)\s*m/)
  if (vol) { rows = rows.filter((q) => q.volume >= Number(vol[1]) * 1e6); parts.push(`volume ≥ ${vol[1]}M`) }
  const px = t.match(/price\s*(under|below|over|above)\s*\$?(\d+(?:\.\d+)?)/)
  if (px) {
    const v = Number(px[2])
    const lt = px[1] === 'under' || px[1] === 'below'
    rows = rows.filter((q) => (lt ? q.price < v : q.price > v))
    parts.push(`price ${lt ? '<' : '>'} ${v}`)
  }
  if (!pct) {
    if (/loser|worst|decliner|down/.test(t)) { rows.sort((a, b) => a.changePct - b.changePct); parts.push('weakest first') }
    else if (/gainer|best|top|up/.test(t)) { rows.sort((a, b) => b.changePct - a.changePct); parts.push('strongest first') }
  } else rows.sort((a, b) => (down ? a.changePct - b.changePct : b.changePct - a.changePct))
  return { rows: rows.slice(0, 15), explain: parts.length ? parts.join(' · ') : 'No recognised filter; showing all tracked stocks.' }
}

export default function AiResearch() {
  const { data = [] } = useQuotes(SYMBOLS)
  const [q, setQ] = useState('')
  const [result, setResult] = useState<ReturnType<typeof run> | null>(null)
  const [asked, setAsked] = useState('')
  const ask = (text: string) => {
    if (!text.trim()) return
    setAsked(text)
    setResult(run(text, data))
    setQ('')
  }
  const submit = (e: FormEvent) => { e.preventDefault(); ask(q) }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <h1 className="text-sm font-semibold uppercase tracking-widest">AI Research</h1>
        <Badge tone="ai"><Sparkles size={10} /> NATURAL-LANGUAGE SCREEN</Badge>
      </div>
      <Card className="border-ai/40">
        <CardHeader title="Ask the market" right={<Badge tone="warn">LLM NOT CONNECTED</Badge>} />
        <div className="space-y-3 p-3">
          <form onSubmit={submit} className="flex gap-2">
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. tech stocks up more than 1%" aria-label="Ask" className="border-ai/40 focus:border-ai" />
            <Button type="submit" className="bg-ai text-white shadow-none hover:bg-ai/80"><Sparkles size={14} /> Ask</Button>
          </form>
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((e) => (
              <button key={e} onClick={() => ask(e)} className="rounded border border-ai/30 px-2 py-1 text-[11px] text-ai hover:bg-ai/10">{e}</button>
            ))}
          </div>
          <p className="text-[11px] text-muted">
            Questions are read by a simple local keyword parser over live quotes (sector, % change, volume, price, gainers/losers). Free-form research summaries and explanations need an LLM backend, which is not connected yet.
          </p>
        </div>
      </Card>
      {result && (
        <Card>
          <CardHeader title={`“${asked}”`} right={<span className="text-[11px] text-ai">{result.explain}</span>} />
          {result.rows.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted">No stocks match.</p>
          ) : (
            <ul>
              {result.rows.map((r) => (
                <li key={r.symbol} className="flex items-center gap-4 border-b border-line/50 px-3 py-1.5 text-[12.5px] last:border-0">
                  <Link to={`/research/${r.symbol}`} className="w-14 font-semibold hover:text-cyan">{r.symbol}</Link>
                  <span className="flex-1 truncate text-fg-2">{r.name}</span>
                  <span className="num">{fmtPrice(r.price)}</span>
                  <span className={cn('num w-16 text-right', changeColor(r.changePct))}>{fmtPct(r.changePct)}</span>
                  <span className="num hidden w-16 text-right text-muted sm:inline">{fmtCompact(r.volume)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </div>
  )
}
