/** Revenue won and deals won, month by month (T8). Two charts, because dollars and counts don't share a scale. */
import { useState, type ReactElement, type ReactNode } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, type DotItemDotProps } from 'recharts'
import { useData } from '../api/queries'
import type { Month } from '../api/types'
import { count, money, shortMoney } from '../lib/format'

const HEIGHT = 116
const MARGIN = { top: 8, right: 18, bottom: 0, left: 0 }
const INK = 'var(--stage-Won)'
const nameOf = (month: Month) => `${month.label} ${month.year}${month.so_far ? ', so far' : ''}`

export function MonthlyCharts() {
  const { data } = useData<Month[]>('deals/won-by-month')
  const [asTable, setAsTable] = useState(false)
  if (!data) return <div className="monthly" />
  const now = data[data.length - 1]
  if (data.every((month) => month.count === 0)) {
    return (
      <div className="monthly none">
        <Chart title="Revenue won">What you win each month will show here.</Chart>
        <Chart title="Deals won">The number of deals you win each month will show here.</Chart>
      </div>
    )
  }
  const swap = <button type="button" className="link" onClick={() => setAsTable(!asTable)}>{asTable ? 'Show as charts' : 'Show as a table'}</button>
  if (asTable) {
    return (
      <section className="monthly astable" aria-label="Won by month">
        <div className="charthead"><h2>Won by month</h2>{swap}</div>
        <table>
          <thead><tr><td />{data.map((month) => <th key={nameOf(month)} scope="col" className="right">{month.label}{month.so_far && <small>so far</small>}</th>)}</tr></thead>
          <tbody>
            <tr><th scope="row">Revenue won</th>{data.map((month) => <td key={nameOf(month)} className="right n">{money(month.revenue)}</td>)}</tr>
            <tr><th scope="row">Deals won</th>{data.map((month) => <td key={nameOf(month)} className="right n">{month.count}</td>)}</tr>
          </tbody>
        </table>
      </section>
    )
  }
  return (
    <div className="monthly">
      <Chart title="Revenue won" figure={money(now.revenue)} month={now}>
        <Sized>
          <LineChart data={data} margin={MARGIN} title="Revenue won by month" desc="Use the arrow keys to read each month.">
            {frame(shortMoney)}
            <Tooltip isAnimationActive={false} cursor={{ stroke: 'var(--ring)', strokeWidth: 1 }} content={(tip) => <Told month={tip.active ? (tip.payload?.[0]?.payload as Month) : undefined} say={(month) => money(month.revenue)} />} />
            <Line dataKey="revenue" stroke={INK} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" isAnimationActive={false} activeDot={{ r: 5, fill: INK, stroke: 'var(--page)', strokeWidth: 2 }} dot={EndDot} />
          </LineChart>
        </Sized>
      </Chart>
      <Chart title="Deals won" figure={String(now.count)} month={now} end={swap}>
        <Sized>
          <BarChart data={data} margin={MARGIN} title="Deals won by month" desc="Use the arrow keys to read each month.">
            {frame(String)}
            <Tooltip isAnimationActive={false} cursor={{ fill: 'var(--hair)' }} content={(tip) => <Told month={tip.active ? (tip.payload?.[0]?.payload as Month) : undefined} say={(month) => count(month.count, 'deal')} />} />
            <Bar dataKey="count" fill={INK} maxBarSize={18} isAnimationActive={false} />
          </BarChart>
        </Sized>
      </Chart>
    </div>
  )
}

const Sized = ({ children }: { children: ReactElement }) => <ResponsiveContainer width="100%" height={HEIGHT} initialDimension={{ width: 460, height: HEIGHT }}>{children}</ResponsiveContainer>

const frame = (say: (value: number) => string) => [
  <CartesianGrid key="grid" vertical={false} stroke="var(--mist)" strokeWidth={1} />,
  <XAxis key="x" dataKey={nameOf} interval={0} height={38} tickLine={false} axisLine={false} tick={MonthTick} />,
  <YAxis key="y" width={44} tickCount={3} allowDecimals={false} tickLine={false} axisLine={false} tickFormatter={say} tick={{ fontSize: 12, fontFamily: 'var(--mono)', fill: 'var(--ink-2)' }} />,
]

/** "Dec", with "so far" under the month that isn't over. */
function MonthTick({ x, y, payload }: { x: string | number; y: string | number; payload: { value: string } }) {
  const soFar = payload.value.endsWith('so far')
  return (
    <text x={x} y={Number(y) + 4} textAnchor="middle" className="monthname">
      {payload.value.slice(0, 3)}{soFar && <tspan x={x} dy={13}>so far</tspan>}
    </text>
  )
}

/** The line ends at a dot for this month, which the figure above it is about. */
function EndDot({ cx, cy, index, payload }: DotItemDotProps) {
  return (payload as Month).so_far ? <circle key={index} cx={cx} cy={cy} r={4} fill={INK} stroke="var(--page)" strokeWidth={2} /> : <g key={index} />
}

const Told = ({ month, say }: { month?: Month; say: (month: Month) => string }) => (month ? <div className="charttip"><b>{nameOf(month)}</b><span className="n">{say(month)}</span></div> : null)

function Chart({ title, figure, month, end, children }: { title: string; figure?: string; month?: Month; end?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <div className="charthead"><h2>{title}</h2>{figure && month && <p><span className="n">{figure}</span> in {month.label} so far</p>}{end}</div>
      {typeof children === 'string' ? <p className="quiet">{children}</p> : children}
    </section>
  )
}
