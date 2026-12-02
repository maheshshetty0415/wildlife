import React, { useEffect, useState } from 'react';
import { Award, PawPrint, ShieldAlert, TrendingDown, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../api/client';
import { ErrorBanner, KpiCard, LoadingState, StatusBadge } from '../components/Common';
import CinematicHero from '../components/wildlife/CinematicHero';
import PageBackdropTexture from '../components/wildlife/PageBackdropTexture';

const STATUS_COLORS = ['#EA580C', '#FACC15', '#EAB308', '#10B981', '#6B7280'];

export default function SpeciesAnalysisPage({ systemStatus }) {
  const [selectedSpecies, setSelectedSpecies] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = async (sp = selectedSpecies) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getSpeciesAnalysis(sp);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(selectedSpecies);
  }, [selectedSpecies, systemStatus?.active_mode]);

  if (loading && !data) return <LoadingState message="Analyzing species populations and trends..." />;

  const most = data?.most_observed;
  const least = data?.least_observed;

  return (
    <div>
      <CinematicHero
        imageSrc="/assets/wildlife/indian-rhinoceros.webp"
        imageAlt="Close-up portrait of an Indian One-Horned Rhinoceros"
        speciesLabel="Indian Rhinoceros"
        scientificName="Rhinoceros unicornis"
        eyebrow="BIODIVERSITY & TAXONOMIC INSIGHTS"
        title="Discover the Diversity of Wildlife"
        subtitle="Examine species-wise observation frequency, conservation status distribution, and historical population trends."
        objectPosition="72% 40%"
        scrollTargetId="species-analytics-section"
        actions={
          <div className="flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 backdrop-blur-sm">
            <label className="text-xs font-semibold text-gray-200">Inspect Species:</label>
            <select
              value={selectedSpecies || data?.selected_species || ''}
              onChange={(e) => setSelectedSpecies(e.target.value)}
              className="rounded-lg border border-white/20 bg-[#14171C] px-3 py-1 text-xs font-semibold text-white focus:border-[#FACC15] focus:outline-none"
            >
              {(data?.species_summary || []).map((s) => (
                <option key={s.species} value={s.species}>
                  {s.species} ({s.observations} obs)
                </option>
              ))}
            </select>
          </div>
        }
      />

      <PageBackdropTexture imageSrc="/assets/wildlife/indian-rhinoceros.webp" objectPosition="72% 40%">
        <div id="species-analytics-section" className="scroll-mt-24 space-y-6">

      {error && <ErrorBanner message={error} onRetry={() => loadData(selectedSpecies)} />}

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          title="Total Species Recorded"
          value={data?.total_species ?? 0}
          subtitle="Distinct species in active dataset"
          icon={PawPrint}
        />
        <KpiCard
          title="Most Frequently Observed"
          value={most?.species || 'N/A'}
          subtitle={
            most
              ? `${most.observations} sightings • ${most.total_population} individuals`
              : 'No data'
          }
          icon={Award}
        />
        <KpiCard
          title="Least Frequently Observed"
          value={least?.species || 'N/A'}
          subtitle={
            least
              ? `${least.observations} sightings • ${least.conservation_status}`
              : 'No data'
          }
          icon={TrendingDown}
        />
      </div>

      {/* Endangered Species Status Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(data?.endangered_distribution || []).map((st) => (
          <div
            key={st.status}
            className="rounded-xl border border-yellow-200/80 bg-[#FFFBEB]/85 p-4 shadow-sm backdrop-blur-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <StatusBadge status={st.status} />
              <span className="text-xs font-bold text-[#1F2937]">{st.species_count} species</span>
            </div>
            <p className="mt-2.5 text-lg font-extrabold text-[#1F2937]">
              {st.observations} <span className="text-xs font-medium text-[#6B7280]">observations</span>
            </p>
            <p className="text-[11px] text-[#6B7280]">{st.total_population} individuals recorded</p>
          </div>
        ))}
      </div>

      {/* Selected Species Historical Trend + Endangered Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-gray-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-[#1F2937]">
                <TrendingUp className="h-4 w-4 text-amber-500" />
                Historical Trend: {data?.selected_species}
              </h2>
              <p className="text-xs text-[#6B7280]">
                Monthly observations and population counts for the selected species
              </p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.selected_trends || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#6B7280' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} />
                <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#E5E7EB', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="population"
                  name="Individuals Observed"
                  stroke="#EAB308"
                  fill="#FEF9C3"
                  strokeWidth={2.5}
                />
                <Area
                  type="monotone"
                  dataKey="observations"
                  name="Sightings"
                  stroke="#1F2937"
                  fill="#F3F4F6"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm lg:col-span-5">
          <div className="mb-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#1F2937]">
              <ShieldAlert className="h-4 w-4 text-amber-500" />
              Endangered Species Distribution
            </h2>
            <p className="text-xs text-[#6B7280]">Observation volume by conservation status</p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.endangered_distribution || []}
                  dataKey="observations"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={86}
                  paddingAngle={2}
                >
                  {(data?.endangered_distribution || []).map((entry, idx) => (
                    <Cell key={entry.status} fill={STATUS_COLORS[idx % STATUS_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#E5E7EB', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Species Comparison Chart + Selected Species Regional Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-gray-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm lg:col-span-8">
          <h2 className="mb-1 text-base font-bold text-[#1F2937]">Species Comparison Chart</h2>
          <p className="mb-4 text-xs text-[#6B7280]">
            Comparing observation frequency and total recorded population across all species
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.species_summary || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                <XAxis dataKey="species" tick={{ fontSize: 10, fill: '#6B7280' }} interval={0} angle={-15} textAnchor="end" height={55} />
                <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} />
                <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#E5E7EB', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="observations" name="Observations" fill="#FACC15" radius={[6, 6, 0, 0]} />
                <Bar dataKey="total_population" name="Total Individuals" fill="#1F2937" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm lg:col-span-4">
          <h2 className="mb-1 text-base font-bold text-[#1F2937]">
            {data?.selected_species}: Habitats & Activities
          </h2>
          <p className="mb-4 text-xs text-[#6B7280]">Regional presence and behavioral breakdown</p>
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Regions Observed
              </p>
              <div className="space-y-2">
                {(data?.selected_regions || []).map((r) => (
                  <div
                    key={r.region}
                    className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-[#1F2937]">{r.region}</span>
                    <span className="rounded-md bg-[#FEF9C3] px-2 py-0.5 font-bold text-[#1F2937]">
                      {r.observations} obs ({r.population})
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Observed Activities
              </p>
              <div className="flex flex-wrap gap-2">
                {(data?.selected_activities || []).map((a) => (
                  <span
                    key={a.activity}
                    className="rounded-full border border-yellow-300 bg-[#FEF9C3]/70 px-3 py-1 text-xs font-semibold text-[#1F2937]"
                  >
                    {a.activity}: {a.observations}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full Species Table */}
      <div className="overflow-hidden rounded-2xl border border-gray-200/90 bg-white/95 shadow-lg backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-yellow-200/70 bg-[#FFFBEB]/75 px-5 py-4">
          <div>
            <h2 className="font-serif text-lg font-semibold text-[#1F2937]">Species-Wise Observation Summary</h2>
            <p className="text-xs text-[#6B7280]">Click any row to highlight and inspect its historical trend above</p>
          </div>
          <span className="rounded-full bg-[#FEF9C3] px-3 py-1 text-[11px] font-bold text-[#1F2937] ring-1 ring-[#FACC15]/50">
            {data?.species_summary?.length || 0} Species Indexed
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-yellow-200/80 bg-[#FFFBEB] text-[10px] uppercase tracking-wider text-[#6B7280]">
                <th className="px-4 py-3 font-bold">Species</th>
                <th className="px-4 py-3 font-bold">Scientific Name</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 font-bold">Observations</th>
                <th className="px-4 py-3 font-bold">Total Population</th>
                <th className="px-4 py-3 font-bold">Avg Group Size</th>
                <th className="px-4 py-3 font-bold">Regions</th>
                <th className="px-4 py-3 font-bold">Last Observed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(data?.species_summary || []).map((sp) => (
                <tr
                  key={sp.species}
                  onClick={() => setSelectedSpecies(sp.species)}
                  className={`cursor-pointer transition-colors ${
                    selectedSpecies === sp.species
                      ? 'bg-[#FEF9C3]/75 ring-1 ring-inset ring-[#FACC15]/70'
                      : 'hover:bg-[#FFFBEB]/85'
                  }`}
                >
                  <td className="px-4 py-3 font-bold text-[#1F2937]">{sp.species}</td>
                  <td className="px-4 py-3 italic text-[#6B7280]">{sp.scientific_name}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={sp.conservation_status} />
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#1F2937]">{sp.observations}</td>
                  <td className="px-4 py-3 text-[#1F2937]">{sp.total_population}</td>
                  <td className="px-4 py-3 text-[#6B7280]">{sp.avg_group_size}</td>
                  <td className="px-4 py-3 text-[#6B7280]">{sp.regions_count}</td>
                  <td className="px-4 py-3 text-[#6B7280]">{sp.last_observed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
        </div>
      </PageBackdropTexture>
    </div>
  );
}
