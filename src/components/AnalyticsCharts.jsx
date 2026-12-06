import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const PALETTE = ['#1E7A3E', '#2B6CB0', '#14263A', '#2E8B57', '#3B78B5', '#64748B'];

export default function AnalyticsCharts({
  donutTitle = 'Breakdown by Status',
  donutData = [],
  barTitle = 'Activity by Category',
  barData = [],
  highlightsTitle = 'Operational Summary',
  highlights = [],
}) {
  const totalDonut = donutData.reduce((sum, item) => sum + (item.value || 0), 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left Donut Chart */}
      <div className="gsap-card lg:col-span-4 bg-white rounded-2xl border border-[#DCE6F0] p-5 shadow-sm flex flex-col justify-between">
        <div>
          <h3 className="font-display text-sm font-bold text-[#14263A]">{donutTitle}</h3>
          <p className="text-xs text-[#475569] mt-0.5">Distribution across active records</p>
        </div>

        {totalDonut === 0 ? (
          <div className="h-48 flex items-center justify-center text-xs text-[#64748B]">
            No records available yet.
          </div>
        ) : (
          <div className="mt-3 flex items-center gap-4">
            <div className="w-40 h-40 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={42}
                    outerRadius={66}
                    paddingAngle={3}
                  >
                    {donutData.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={PALETTE[index % PALETTE.length]}
                        stroke="none"
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#14263A',
                      border: 'none',
                      borderRadius: '10px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="flex-1 min-w-0 space-y-2">
              {donutData.map((item, idx) => {
                const pct = totalDonut > 0 ? Math.round((item.value / totalDonut) * 100) : 0;
                return (
                  <div key={item.name} className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: PALETTE[idx % PALETTE.length] }}
                      />
                      <span className="text-[#14263A] truncate">{item.name}</span>
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-[#475569]">
                      {pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Middle Bar Chart */}
      <div className="gsap-card lg:col-span-5 bg-white rounded-2xl border border-[#DCE6F0] p-5 shadow-sm">
        <div className="mb-3">
          <h3 className="font-display text-sm font-bold text-[#14263A]">{barTitle}</h3>
          <p className="text-xs text-[#475569] mt-0.5">Comparative volume overview</p>
        </div>

        {barData.length === 0 ? (
          <div className="h-48 flex items-center justify-center text-xs text-[#64748B]">
            No activity metrics yet.
          </div>
        ) : (
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#475569', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#475569', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  cursor={{ fill: '#F4F8FB' }}
                  contentStyle={{
                    backgroundColor: '#14263A',
                    border: 'none',
                    borderRadius: '10px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={42}>
                  {barData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={idx % 2 === 0 ? '#1E7A3E' : '#2B6CB0'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Right Summary List Card */}
      <div className="gsap-card lg:col-span-3 bg-white rounded-2xl border border-[#DCE6F0] p-5 shadow-sm flex flex-col justify-between">
        <div>
          <h3 className="font-display text-sm font-bold text-[#14263A]">{highlightsTitle}</h3>
          <p className="text-xs text-[#475569] mt-0.5">Live platform snapshot</p>

          <div className="mt-4 divide-y divide-[#F4F8FB]">
            {highlights.map((item) => (
              <div
                key={item.label}
                className="py-2.5 flex items-center justify-between gap-3 text-xs"
              >
                <span className="text-[#475569] truncate">{item.label}</span>
                <span className="font-mono tabular-nums font-bold text-[#14263A] shrink-0">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {highlights.length > 0 && (
          <div className="mt-4 pt-3 border-t border-[#F4F8FB] flex items-center justify-between text-[11px] text-[#64748B]">
            <span>Updated via live sync</span>
            <span className="font-semibold text-[#1E7A3E]">Sahulat 2026</span>
          </div>
        )}
      </div>
    </div>
  );
}
