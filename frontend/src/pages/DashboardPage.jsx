import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Calendar,
  Database,
  Globe2,
  Lightbulb,
  MapPinned,
  PawPrint,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../api/client';
import {
  ErrorBanner,
  KpiCard,
  LoadingState,
  StatusBadge,
} from '../components/Common';
import CinematicHero from '../components/wildlife/CinematicHero';
import PageBackdropTexture from '../components/wildlife/PageBackdropTexture';

const HIGHLIGHT_TERMS = [
  'Asian Elephant',
  'Bengal Tiger',
  'Indian Leopard',
  'Indian Rhinoceros',
  'Spotted Deer',
  'Sloth Bear',
  'Gaur',
  'Indian Peafowl',
  'Gharial',
  'Western Ghats',
  'Eastern Plains',
  'Central Highlands',
  'Corbett Foothills',
  'Kaziranga Reserve',
  'Sundarbans Delta',
  'Endangered',
  'Critically Endangered',
];

function formatHighlightedInsight(text) {
  const regex = new RegExp(`(${HIGHLIGHT_TERMS.join('|')})`, 'g');
  return text.split(regex).map((part, idx) =>
    HIGHLIGHT_TERMS.includes(part) ? (
      <strong key={idx} className="rounded bg-[#FEF9C3] px-1 py-0.5 font-semibold text-[#1F2937]">
        {part}
      </strong>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

const PIE_COLORS = [
  '#FACC15',
  '#EAB308',
  '#CA8A04',
  '#1F2937',
  '#4B5563',
  '#9CA3AF',
  '#FDE047',
  '#F59E0B',
  '#78716C',
];

export default function DashboardPage({ systemStatus }) {
  const [dashboard, setDashboard] = useState(null);
  const [trends, setTrends] = useState(null);
  const [granularity, setGranularity] = useState('monthly');
  const [selectedYear, setSelectedYear] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [dashRes, trendRes] = await Promise.all([
        api.getDashboard(),
        api.getTrends(granularity, selectedYear),
      ]);
      setDashboard(dashRes);
      setTrends(trendRes);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [systemStatus?.active_mode]);

  useEffect(() => {
    api
      .getTrends(granularity, selectedYear)
      .then(setTrends)
      .catch(() => {});
  }, [granularity, selectedYear]);

  if (loading && !dashboard) return <LoadingState message="Computing live conservation analytics..." />;

  const kpis = dashboard?.kpis || {};
  const trendSeries = trends?.series || dashboard?.observation_trends || [];
  const availableYears = trends?.available_years || [];

  const scrollToAnalytics = () => {
    const el = document.getElementById('dashboard-analytics');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div>
      <CinematicHero
        imageSrc="/assets/wildlife/asian-elephant.webp"
        imageAlt="Close-up portrait of an Asian Elephant"
        speciesLabel="Asian Elephant"
        scientificName="Elephas maximus"
        eyebrow="WILDLIFE CONSERVATION"
        title="Protecting Wildlife Through Data & Discovery"
        subtitle="Discover biodiversity, identify wildlife patterns and support smarter conservation through Big Data analytics."
        objectPosition="72% 32%"
        actions={
          <button
            type="button"
            onClick={scrollToAnalytics}
            className="inline-flex items-center gap-2 rounded-xl bg-[#FACC15] px-5 py-2.5 text-xs font-bold text-[#1F2937] shadow-sm transition-colors hover:bg-[#EAB308]"
          >
            Explore Analytics
          </button>
        }
      />

      <PageBackdropTexture imageSrc="/assets/wildlife/asian-elephant.webp" objectPosition="75% 30%">
        <div id="dashboard-analytics" className="scroll-mt-24 space-y-6">
          <div className="flex flex-col gap-3 rounded-2xl border border-yellow-200/80 bg-[#FFFBEB]/85 p-5 shadow-sm backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-serif text-2xl font-bold tracking-tight text-[#1F2937]">
                  Conservation Analytics Overview
                </h2>
                <span className="rounded-full border border-yellow-300 bg-[#FEF9C3] px-2.5 py-0.5 text-xs font-semibold text-[#1F2937]">
                  {dashboard?.mode === 'hbase' ? 'Apache HBase Source' : 'Demo Mode Dataset'}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#6B7280]">
                Real-time analytical metrics derived dynamically from the active wildlife observation dataset.
              </p>
            </div>
            <button
              onClick={loadData}
              className="inline-flex items-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#1F2937] shadow-sm hover:bg-[#FEF9C3] sm:self-auto"
            >
              <RefreshCw className="h-3.5 w-3.5 text-amber-600" />
              Refresh Analytics
            </button>
          </div>

          {error && <ErrorBanner message={error} onRetry={loadData} />}

          {/* 6 KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard
          title="Total Wildlife Observations"
          value={kpis.total_observations?.toLocaleString() ?? '0'}
          subtitle={`${kpis.total_population_observed?.toLocaleString() ?? 0} total individuals sighted`}
          icon={Activity}
        />
        <KpiCard
          title="Total Species"
          value={kpis.total_species ?? '0'}
          subtitle="Distinct taxonomic species monitored"
          icon={PawPrint}
        />
        <KpiCard
          title="Endangered Species"
          value={kpis.endangered_species ?? '0'}
          subtitle="Endangered & Critically Endangered taxa"
          icon={ShieldAlert}
        />
        <KpiCard
          title="Regions Monitored"
          value={kpis.regions_monitored ?? '0'}
          subtitle="Active conservation zones & corridors"
          icon={MapPinned}
        />
        <KpiCard
          title="Monthly Wildlife Activity"
          value={kpis.monthly_wildlife_activity ?? '0'}
          subtitle={`Latest active period: ${kpis.latest_month_label || 'N/A'}`}
          icon={Calendar}
        />
        <KpiCard
          title="Total Data Records Stored"
          value={kpis.total_data_records_stored?.toLocaleString() ?? '0'}
          subtitle={
            dashboard?.mode === 'hbase'
              ? 'Stored in HBase wildlife_observations'
              : 'Indexed in Demo Store (HBase schema ready)'
          }
          icon={Database}
        />
      </div>

      {/* Row 1 Charts: Observation Trends + Species Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-gray-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm lg:col-span-7">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-[#1F2937]">
                <TrendingUp className="h-4 w-4 text-amber-500" />
                Wildlife Observation Trends
              </h2>
              <p className="text-xs text-[#6B7280]">
                Observations and population counts tracked over time
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5">
                {['monthly', 'yearly'].map((g) => (
                  <button
                    key={g}
                    onClick={() => {
                      setGranularity(g);
                      if (g === 'yearly') setSelectedYear('');
                    }}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold capitalize transition-colors ${
                      granularity === g
                        ? 'bg-[#FACC15] text-[#1F2937] shadow-sm'
                        : 'text-[#6B7280] hover:text-[#1F2937]'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
              <select
                value={selectedYear}
                onChange={(e) => {
                  const yr = e.target.value;
                  setSelectedYear(yr);
                  if (yr && granularity === 'yearly') {
                    setGranularity('monthly');
                  }
                }}
                className="rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-[#1F2937] focus:border-[#FACC15] focus:outline-none"
              >
                <option value="">All Years</option>
                {availableYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="h-72">
            {trendSeries.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-[#6B7280]">
                No trend data available for the selected filter.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                {granularity === 'yearly' || trendSeries.length === 1 ? (
                  <BarChart data={trendSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#6B7280' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '10px',
                        borderColor: '#E5E7EB',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar
                      dataKey="observations"
                      name="Observations"
                      fill="#FACC15"
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar
                      dataKey="population"
                      name="Individuals Counted"
                      fill="#1F2937"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                ) : (
                  <LineChart data={trendSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#6B7280' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '10px',
                        borderColor: '#E5E7EB',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Line
                      type="monotone"
                      dataKey="observations"
                      name="Observations"
                      stroke="#EAB308"
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: '#FACC15', stroke: '#1F2937', strokeWidth: 1 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="population"
                      name="Individuals Counted"
                      stroke="#1F2937"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                )}
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm lg:col-span-5">
          <div className="mb-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#1F2937]">
              <PawPrint className="h-4 w-4 text-amber-500" />
              Species Distribution
            </h2>
            <p className="text-xs text-[#6B7280]">Proportion of observations by wildlife species</p>
          </div>

          <div className="relative h-72">
            <div className="pointer-events-none absolute inset-x-0 top-[36%] flex flex-col items-center justify-center text-center">
              <span className="text-2xl font-extrabold leading-none text-[#1F2937]">
                {kpis.total_observations ?? 0}
              </span>
              <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
                {kpis.total_species ?? 0} Species
              </span>
            </div>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={dashboard?.species_distribution || []}
                  dataKey="observations"
                  nameKey="species"
                  cx="50%"
                  cy="43%"
                  innerRadius={52}
                  outerRadius={84}
                  paddingAngle={2}
                >
                  {(dashboard?.species_distribution || []).map((entry, idx) => (
                    <Cell key={entry.species} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name, props) => [
                    `${value} obs (${props.payload.share_pct}%)`,
                    name,
                  ]}
                  contentStyle={{ borderRadius: '10px', borderColor: '#E5E7EB', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2 Charts: Population by Region + Endangered Species Overview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm">
          <div className="mb-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#1F2937]">
              <Globe2 className="h-4 w-4 text-amber-500" />
              Wildlife Population by Region
            </h2>
            <p className="text-xs text-[#6B7280]">
              Comparison of recorded observations and total individuals per conservation zone
            </p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dashboard?.population_by_region || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                <XAxis dataKey="region" tick={{ fontSize: 10, fill: '#6B7280' }} interval={0} angle={-12} textAnchor="end" height={52} />
                <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} />
                <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#E5E7EB', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="observations" name="Observations" fill="#FACC15" radius={[6, 6, 0, 0]} />
                <Bar dataKey="population" name="Total Population" fill="#1F2937" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm">
          <div className="mb-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#1F2937]">
              <ShieldAlert className="h-4 w-4 text-amber-500" />
              Endangered Species Overview
            </h2>
            <p className="text-xs text-[#6B7280]">
              Observations grouped by IUCN-style conservation status categories
            </p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dashboard?.endangered_overview || []} layout="vertical" margin={{ left: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#6B7280' }} />
                <YAxis dataKey="status" type="category" width={130} tick={{ fontSize: 11, fill: '#1F2937' }} />
                <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#E5E7EB', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="observations" name="Observations" fill="#FACC15" radius={[0, 6, 6, 0]} />
                <Bar dataKey="species_count" name="Species Count" fill="#6B7280" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3: Recent Wildlife Activity + Conservation Insights */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-2xl border border-gray-200/90 bg-white/95 p-5 shadow-md backdrop-blur-md xl:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#1F2937]">Recent Wildlife Activity</h2>
              <p className="text-xs text-[#6B7280]">Latest observation records from active storage</p>
            </div>
            <span className="rounded-full bg-[#FEF9C3] px-3 py-1 text-xs font-semibold text-[#1F2937] ring-1 ring-[#FACC15]/50">
              Latest {dashboard?.recent_activity?.length || 0} Records
            </span>
          </div>
          <div className="overflow-x-auto rounded-xl border border-yellow-200/70 bg-white">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-yellow-200/80 bg-[#FFFBEB] text-[10px] uppercase tracking-wider text-[#6B7280]">
                  <th className="px-3 py-3 font-bold">ID</th>
                  <th className="px-3 py-3 font-bold">Species</th>
                  <th className="px-3 py-3 font-bold">Region</th>
                  <th className="px-3 py-3 font-bold">Date</th>
                  <th className="px-3 py-3 font-bold">Count</th>
                  <th className="px-3 py-3 font-bold">Activity</th>
                  <th className="px-3 py-3 font-bold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(dashboard?.recent_activity || []).map((rec) => (
                  <tr key={rec.observation_id} className="transition-colors hover:bg-[#FFFBEB]/85">
                    <td className="px-3 py-2.5 font-mono font-semibold text-[#1F2937]">
                      {rec.observation_id}
                    </td>
                    <td className="px-3 py-2.5 font-medium text-[#1F2937]">{rec.species}</td>
                    <td className="px-3 py-2.5 text-[#6B7280]">{rec.region}</td>
                    <td className="px-3 py-2.5 text-[#6B7280]">{rec.observation_date}</td>
                    <td className="px-3 py-2.5 font-semibold text-[#1F2937]">{rec.population_count}</td>
                    <td className="px-3 py-2.5 text-[#6B7280]">{rec.activity_type}</td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={rec.conservation_status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm xl:col-span-4">
          <div className="mb-4 flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FEF9C3] ring-1 ring-[#FACC15]">
              <Lightbulb className="h-4 w-4 text-amber-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1F2937]">Conservation Insights</h2>
              <p className="text-xs text-[#6B7280]">Auto-generated from active dataset</p>
            </div>
          </div>

          <div className="space-y-3">
            {(dashboard?.conservation_insights || []).map((insight, index) => (
              <div
                key={index}
                className="rounded-xl border border-yellow-200 bg-[#FFFBEB]/95 p-3.5 text-xs leading-relaxed text-[#1F2937] shadow-sm"
              >
                <div className="mb-1 flex items-center gap-1.5 font-bold text-amber-800">
                  <AlertCircle className="h-3.5 w-3.5" />
                  <span>Analytical Finding #{index + 1}</span>
                </div>
                <p>{formatHighlightedInsight(insight)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
        </div>
      </PageBackdropTexture>
    </div>
  );
}
