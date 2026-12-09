import { useMemo, useState } from 'react'
import { Download, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react'
import QuotesTable from '@/components/QuotesTable'
import { QueryState } from '@/components/ui/QueryState'
import { Badge, Button, Card, CardHeader, DataBadge, Input } from '@/components/ui/primitives'
import { SYMBOLS, UNIVERSE, useQuotes, type Quote } from '@/lib/market'
import { cn } from '@/lib/utils'

type Field = 'price' | 'changePct' | 'volumeM' | 'fromHigh52' | 'sector'
type Op = '>' | '<' | '='
interface Rule { id: number; field: Field; op: Op; value: string }
interface Saved { name: string; join: 'AND' | 'OR'; rules: Omit<Rule, 'id'>[] }

const FIELDS: { id: Field; label: string; numeric: boolean }[] = [
  { id: 'price', label: 'Price', numeric: true },
  { id: 'changePct', label: 'Change %', numeric: true },
  { id: 'volumeM', label: 'Volume (M)', numeric: true },
  { id: 'fromHigh52', label: '% below 52w high', numeric: true },
  { id: 'sector', label: 'Sector', numeric: false },
]
const SECTORS = [...new Set(Object.values(UNIVERSE))]
const KEY = 'tx.screens'

const metric = (q: Quote, f: Field): number | string =>
  f === 'price' ? q.price : f === 'changePct' ? q.changePct : f === 'volumeM' ? q.volume / 1e6
    : f === 'fromHigh52' ? (q.high52 ? ((q.high52 - q.price) / q.high52) * 100 : NaN) : q.sector

function test(q: Quote, r: Rule) {
  if (r.value === '') return true
  const m = metric(q, r.field)
  if (r.field === 'sector') return m === r.value
  const v = Number(r.value)
  return r.op === '>' ? (m as number) > v : (m as number) < v
}

const loadSaved = (): Saved[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] } }
let nextId = 1
const sel = 'h-8 rounded border border-line bg-bg-2 px-2 text-xs text-fg hover:border-cyan'
const blank = (): Rule => ({ id: nextId++, field: 'changePct', op: '>', value: '' })

export default function Screener() {
  const { data, isLoading, error } = useQuotes(SYMBOLS)
  const [join, setJoin] = useState<'AND' | 'OR'>('AND')
  const [rules, setRules] = useState<Rule[]>([blank()])
  const [saved, setSaved] = useState<Saved[]>(loadSaved)
  const [name, setName] = useState('')

  const rows = useMemo(() => {
    const active = rules.filter((r) => r.value !== '')
    if (!data) return []
    if (!active.length) return data
    return data.filter((q) => (join === 'AND' ? active.every((r) => test(q, r)) : active.some((r) => test(q, r))))
  }, [data, rules, join])

  const patch = (id: number, p: Partial<Rule>) => setRules(rules.map((r) => (r.id === id ? { ...r, ...p } : r)))
  const persist = (s: Saved[]) => { setSaved(s); localStorage.setItem(KEY, JSON.stringify(s)) }
  const save = () => {
    const n = name.trim()
    if (!n) return
    persist([...saved.filter((s) => s.name !== n), { name: n, join, rules: rules.map((r) => ({ field: r.field, op: r.op, value: r.value })) }])
    setName('')
  }
  const load = (s: Saved) => { setJoin(s.join); setRules(s.rules.map((r) => ({ ...r, id: nextId++ }))) }

  function exportCsv() {
    const head = 'symbol,name,price,changePct,volume,sector,currency'
    const body = rows.map((q) => [q.symbol, `"${q.name}"`, q.price, q.changePct, q.volume, q.sector, q.currency].join(','))
    const url = URL.createObjectURL(new Blob([[head, ...body].join('\n')], { type: 'text/csv' }))
    Object.assign(document.createElement('a'), { href: url, download: 'screener.csv' }).click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-3">
      <h1 className="text-sm font-semibold uppercase tracking-widest">Stock Screener</h1>
      <Card>
        <CardHeader
          title="Filters"
          right={
            <div className="flex items-center gap-1" role="group" aria-label="Combine rules with">
              {(['AND', 'OR'] as const).map((j) => (
                <button key={j} onClick={() => setJoin(j)} className={cn('rounded px-2 py-0.5 text-[10px] font-semibold tracking-widest', join === j ? 'bg-accent text-on-accent' : 'text-fg-2 hover:text-cyan')}>{j}</button>
              ))}
            </div>
          }
        />
        <div className="space-y-2 p-3">
          {rules.map((r, n) => {
            const f = FIELDS.find((x) => x.id === r.field)!
            return (
              <div key={r.id} className="flex flex-wrap items-center gap-2">
                <span className="w-10 text-[10px] font-semibold tracking-widest text-muted">{n === 0 ? 'WHERE' : join}</span>
                <select aria-label="Field" className={sel} value={r.field} onChange={(e) => patch(r.id, { field: e.target.value as Field, op: e.target.value === 'sector' ? '=' : '>', value: '' })}>
                  {FIELDS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
                </select>
                <select aria-label="Operator" className={sel} value={r.op} onChange={(e) => patch(r.id, { op: e.target.value as Op })}>
                  {f.numeric ? <><option value=">">&gt;</option><option value="<">&lt;</option></> : <option value="=">is</option>}
                </select>
                {f.numeric ? (
                  <Input aria-label="Value" type="number" className="w-28" value={r.value} onChange={(e) => patch(r.id, { value: e.target.value })} placeholder="value" />
                ) : (
                  <select aria-label="Value" className={sel} value={r.value} onChange={(e) => patch(r.id, { value: e.target.value })}>
                    <option value="">Any</option>
                    {SECTORS.map((s) => <option key={s}>{s}</option>)}
                  </select>
                )}
                <button aria-label="Remove rule" className="text-muted hover:text-down" onClick={() => setRules(rules.filter((x) => x.id !== r.id))}><X size={14} /></button>
              </div>
            )
          })}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button variant="outline" size="sm" onClick={() => setRules([...rules, { ...blank(), field: 'price' }])}><Plus size={13} /> Add rule</Button>
            <Button variant="outline" size="sm" onClick={() => { setRules([blank()]); setJoin('AND') }}><RotateCcw size={13} /> Reset</Button>
            <Button variant="outline" size="sm" onClick={exportCsv}><Download size={13} /> CSV</Button>
            <span className="ml-auto flex items-center gap-2">
              <Input aria-label="Screen name" className="w-36" placeholder="Save as…" value={name} onChange={(e) => setName(e.target.value)} />
              <Button size="sm" onClick={save} disabled={!name.trim()}><Save size={13} /> Save</Button>
            </span>
          </div>
          {saved.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-2">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-muted">Saved screens</span>
              {saved.map((s) => (
                <Badge key={s.name} tone="info" className="gap-2 py-1">
                  <button onClick={() => load(s)} className="hover:underline">{s.name}</button>
                  <button aria-label={`Delete ${s.name}`} onClick={() => persist(saved.filter((x) => x.name !== s.name))}><Trash2 size={10} /></button>
                </Badge>
              ))}
            </div>
          )}
        </div>
      </Card>
      <Card>
        <CardHeader title={`${rows.length} results`} right={<DataBadge kind="delayed" source="Yahoo Finance" />} />
        {data ? <QuotesTable data={rows} /> : <QueryState loading={isLoading} error={error} />}
      </Card>
      <p className="text-[11px] text-muted">Universe: {SYMBOLS.length} US large caps. Fundamental ratios (P/E, market cap) need a fundamentals data provider and are not available yet.</p>
    </div>
  )
}
