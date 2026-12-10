import { useState } from 'react'
import {
  createColumnHelper, flexRender, getCoreRowModel, getSortedRowModel, useReactTable, type SortingState,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, Star } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import type { Quote } from '@/lib/market'
import { changeColor, cn, fmtCompact, fmtPct, fmtPrice } from '@/lib/utils'
import { toggleWatch, useAppDispatch, useAppSelector } from '@/store'

const col = createColumnHelper<Quote>()

export default function QuotesTable({ data }: { data: Quote[] }) {
  const location = useLocation()
  const from = `${location.pathname}${location.search}`
  const [sorting, setSorting] = useState<SortingState>([])
  const watch = useAppSelector((s) => s.ui.watchlist)
  const dispatch = useAppDispatch()

  const columns = [
    col.display({
      id: 'star',
      header: '',
      cell: ({ row }) => {
        const on = watch.includes(row.original.symbol)
        return (
          <button aria-label={on ? 'Remove from watchlist' : 'Add to watchlist'} onClick={() => dispatch(toggleWatch(row.original.symbol))}>
            <Star size={14} className={on ? 'fill-warn text-warn' : 'text-muted'} />
          </button>
        )
      },
    }),
    col.accessor('symbol', {
      header: 'Symbol',
      cell: (c) => (
        <Link to={`/charts?symbol=${c.getValue()}`} state={{ from }} className="font-semibold text-fg hover:text-accent">
          {c.getValue()}
        </Link>
      ),
    }),
    col.accessor('name', { header: 'Name', cell: (c) => <span className="text-muted">{c.getValue()}</span> }),
    col.accessor('price', { header: 'Price', cell: (c) => <span className="num">{fmtPrice(c.getValue())}</span> }),
    col.accessor('changePct', {
      header: 'Chg %',
      cell: (c) => <span className={cn('num', changeColor(c.getValue()))}>{fmtPct(c.getValue())}</span>,
    }),
    col.accessor('volume', { header: 'Volume', cell: (c) => <span className="num">{fmtCompact(c.getValue())}</span> }),
    col.accessor('sector', { header: 'Sector', cell: (c) => <span className="text-muted">{c.getValue()}</span> }),
  ]

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  const numeric = new Set(['price', 'changePct', 'volume'])

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[12.5px]">
        <thead>
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id} className="border-b border-line text-xs text-muted">
              {hg.headers.map((h) => {
                const sorted = h.column.getIsSorted()
                return (
                  <th
                    key={h.id}
                    onClick={h.column.getToggleSortingHandler()}
                    className={cn('select-none px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest', numeric.has(h.column.id) ? 'text-right' : 'text-left', h.column.getCanSort() && 'cursor-pointer hover:text-fg')}
                  >
                    <span className="inline-flex items-center gap-1">
                      {flexRender(h.column.columnDef.header, h.getContext())}
                      {sorted === 'asc' && <ArrowUp size={12} />}
                      {sorted === 'desc' && <ArrowDown size={12} />}
                    </span>
                  </th>
                )
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((r) => (
            <tr key={r.id} className="border-b border-line/50 transition-colors hover:bg-cyan/5">
              {r.getVisibleCells().map((c) => (
                <td key={c.id} className={cn('px-3 py-1.5', numeric.has(c.column.id) && 'text-right')}>
                  {flexRender(c.column.columnDef.cell, c.getContext())}
                </td>
              ))}
            </tr>
          ))}
          {table.getRowModel().rows.length === 0 && (
            <tr><td colSpan={columns.length} className="px-3 py-8 text-center text-muted">No instruments match.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
