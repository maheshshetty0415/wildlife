import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Compass, MapPinned, Navigation, Route } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../api/client';
import {
  DemoDisclaimer,
  ErrorBanner,
  KpiCard,
  LoadingState,
  StatusBadge,
} from '../components/Common';
import CinematicHero from '../components/wildlife/CinematicHero';
import PageBackdropTexture from '../components/wildlife/PageBackdropTexture';

const SEASON_COLORS = [
  '#FACC15',
  '#1F2937',
  '#EAB308',
  '#6B7280',
  '#F59E0B',
  '#10B981',
  '#D97706',
];

export default function MigrationPatternsPage({ systemStatus }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [movementPage, setMovementPage] = useState(1);
  const [selectedMoveIdx, setSelectedMoveIdx] = useState(null);
  const pageSize = 12;

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getMigration();
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [systemStatus?.active_mode]);

  if (loading && !data) return <LoadingState message="Analyzing regional movement transitions..." />;

  return (
    <div>
      <CinematicHero
        imageSrc="/assets/wildlife/spotted-deer.webp"
        imageAlt="Close-up portrait of a Spotted Deer stag"
        speciesLabel="Spotted Deer (Chital)"
        scientificName="Axis axis"
        eyebrow="CORRIDOR & SEASONAL MOVEMENT"
        title="Understanding the Journey of Wildlife"
        subtitle="Analyze historical and sample region-to-region movement corridors, frequently visited habitats, and seasonal activity patterns."
        objectPosition="68% 30%"
        scrollTargetId="migration-analytics-section"
      />

      <PageBackdropTexture imageSrc="/assets/wildlife/spotted-deer.webp" objectPosition="68% 30%">
        <div id="migration-analytics-section" className="scroll-mt-24 space-y-6">

      <DemoDisclaimer
        text={
          data?.disclaimer ||
          'Demonstration using synthetic and historical observation records. Does not track live animal locations.'
        }
      />

      {error && <ErrorBanner message={error} onRetry={loadData} />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          title="Inter-Region Transitions"
          value={data?.total_transitions ?? 0}
          subtitle="Recorded shifts between distinct regions"
          icon={Route}
        />
        <KpiCard
          title="Tracked Migratory IDs"
          value={data?.tracked_migratory_animals ?? 0}
          subtitle="Sample animal groups observed across regions"
          icon={Compass}
        />
        <KpiCard
          title="Active Corridors"
          value={data?.region_flows?.length ?? 0}
          subtitle="Distinct region-to-region movement pairs"
          icon={Navigation}
        />
      </div>

      {/* Region-to-Region Flows & Monthly Movement Trends */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm">
          <h2 className="mb-1 text-base font-bold text-[#1F2937]">Region-to-Region Movement Flows</h2>
          <p className="mb-4 text-xs text-[#6B7280]">
            Top corridors derived from consecutive animal ID sightings across regions
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={(data?.region_flows || []).slice(0, 8)} layout="vertical" margin={{ left: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#6B7280' }} />
                <YAxis dataKey="corridor" type="category" width={190} tick={{ fontSize: 10, fill: '#1F2937' }} />
                <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#E5E7EB', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="transitions" name="Transitions" fill="#FACC15" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm">
          <h2 className="mb-1 text-base font-bold text-[#1F2937]">Monthly Movement Trends</h2>
          <p className="mb-4 text-xs text-[#6B7280]">
            Comparison of migration-tagged observations against total monthly sightings
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data?.monthly_movement_trends || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#6B7280' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} />
                <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#E5E7EB', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="migration_observations"
                  name="Migration Activity"
                  stroke="#EAB308"
                  strokeWidth={2.5}
                />
                <Line
                  type="monotone"
                  dataKey="total_observations"
                  name="Total Sightings"
                  stroke="#1F2937"
                  strokeWidth={1.8}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Frequently Visited Regions & Seasonal Activity Patterns */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm">
          <h2 className="mb-1 flex items-center gap-2 text-base font-bold text-[#1F2937]">
            <MapPinned className="h-4 w-4 text-amber-500" />
            Frequently Visited Regions
          </h2>
          <p className="mb-4 text-xs text-[#6B7280]">Total visits vs explicit migration events per region</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.frequently_visited_regions || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                <XAxis dataKey="region" tick={{ fontSize: 10, fill: '#6B7280' }} interval={0} angle={-12} textAnchor="end" height={52} />
                <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} />
                <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#E5E7EB', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="total_visits" name="Total Visits" fill="#FACC15" radius={[6, 6, 0, 0]} />
                <Bar dataKey="migration_events" name="Migration Events" fill="#1F2937" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm">
          <h2 className="mb-1 text-base font-bold text-[#1F2937]">Seasonal Activity Patterns</h2>
          <p className="mb-4 text-xs text-[#6B7280]">
            Behavioral activity distribution across Indian ecological seasons
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.seasonal_activity_patterns || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                <XAxis dataKey="season" tick={{ fontSize: 10, fill: '#6B7280' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} />
                <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#E5E7EB', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                {(data?.activity_keys || []).map((act, idx) => (
                  <Bar
                    key={act}
                    dataKey={act}
                    stackId="a"
                    fill={SEASON_COLORS[idx % SEASON_COLORS.length]}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Animal Movement Records Table */}
      {(() => {
        const allMoves = data?.movement_records || [];
        const totalMoves = allMoves.length;
        const totalMovePages = Math.max(1, Math.ceil(totalMoves / pageSize));
        const currentPage = Math.min(movementPage, totalMovePages);
        const startIdx = (currentPage - 1) * pageSize;
        const pageMoves = allMoves.slice(startIdx, startIdx + pageSize);
        return (
      <div className="overflow-hidden rounded-2xl border border-gray-200/90 bg-white/95 shadow-lg backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-yellow-200/70 bg-[#FFFBEB]/75 px-5 py-4">
          <div>
            <h2 className="font-serif text-lg font-semibold text-[#1F2937]">Sample Animal Movement Records</h2>
            <p className="text-xs text-[#6B7280]">
              Sequential regional transitions detected across historical sightings by Animal ID
            </p>
          </div>
          <span className="rounded-full bg-[#FEF9C3] px-3 py-1 text-[11px] font-bold text-[#1F2937] ring-1 ring-[#FACC15]/50">
            {totalMoves} Transitions Logged
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-yellow-200/80 bg-[#FFFBEB] text-[10px] uppercase tracking-wider text-[#6B7280]">
                <th className="px-4 py-3 font-bold">Animal ID</th>
                <th className="px-4 py-3 font-bold">Species</th>
                <th className="px-4 py-3 font-bold">Corridor Transition</th>
                <th className="px-4 py-3 font-bold">Previous Date</th>
                <th className="px-4 py-3 font-bold">Arrival Date</th>
                <th className="px-4 py-3 font-bold">Group Size</th>
                <th className="px-4 py-3 font-bold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {pageMoves.map((m, idx) => {
                const absIdx = startIdx + idx;
                const isSelected = selectedMoveIdx === absIdx;
                return (
                <tr
                  key={`${m.animal_id}-${m.arrival_date}-${absIdx}`}
                  onClick={() => setSelectedMoveIdx(isSelected ? null : absIdx)}
                  className={`cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#FEF9C3]/75 ring-1 ring-inset ring-[#FACC15]/70'
                      : 'hover:bg-[#FFFBEB]/85'
                  }`}
                >
                  <td className="px-4 py-3 font-mono font-bold text-[#1F2937]">{m.animal_id}</td>
                  <td className="px-4 py-3 font-semibold text-[#1F2937]">{m.species}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFBEB] px-2.5 py-0.5 font-medium text-[#1F2937] ring-1 ring-yellow-200/80">
                      <span>{m.from_region}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-amber-600" />
                      <span>{m.to_region}</span>
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[#6B7280]">{m.departure_date}</td>
                  <td className="px-4 py-3 text-[#6B7280]">{m.arrival_date}</td>
                  <td className="px-4 py-3 font-bold text-[#1F2937]">{m.population_count}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={m.conservation_status} />
                  </td>
                </tr>
              );
              })}
            </tbody>
          </table>
        </div>
        {totalMoves > pageSize && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-yellow-200/70 bg-[#FFFBEB]/65 px-5 py-3 text-xs text-[#6B7280] sm:flex-row">
            <span>
              Showing <strong className="text-[#1F2937]">{startIdx + 1}</strong> to{' '}
              <strong className="text-[#1F2937]">{Math.min(startIdx + pageSize, totalMoves)}</strong> of{' '}
              <strong className="text-[#1F2937]">{totalMoves}</strong> movements
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setMovementPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1 font-semibold text-[#1F2937] hover:bg-[#FEF9C3] disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <span className="px-2 font-bold text-[#1F2937]">
                Page {currentPage} / {totalMovePages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalMovePages}
                onClick={() => setMovementPage((p) => Math.min(totalMovePages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1 font-semibold text-[#1F2937] hover:bg-[#FEF9C3] disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
        );
      })()}
        </div>
      </PageBackdropTexture>
    </div>
  );
}
