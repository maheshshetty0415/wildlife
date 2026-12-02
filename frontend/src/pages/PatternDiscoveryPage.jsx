import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Lightbulb,
  PawPrint,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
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
import { ErrorBanner, KpiCard, LoadingState } from '../components/Common';
import CinematicHero from '../components/wildlife/CinematicHero';
import PageBackdropTexture from '../components/wildlife/PageBackdropTexture';

export default function PatternDiscoveryPage({ systemStatus }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getPatterns();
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

  if (loading && !data) {
    return <LoadingState message="Running NumPy & Pandas pattern discovery algorithms..." />;
  }

  const temporal = data?.temporal || {};
  const spatial = data?.spatial || {};
  const species = data?.species || {};
  const anomalies = data?.anomalies || [];

  return (
    <div>
      <CinematicHero
        imageSrc="/assets/wildlife/indian-peafowl.webp"
        imageAlt="Close-up portrait of an Indian Peafowl"
        speciesLabel="Indian Peafowl"
        scientificName="Pavo cristatus"
        eyebrow="TEMPORAL, SPATIAL & ANOMALY ENGINE"
        title="Discovering Patterns in Nature"
        subtitle="Uncover seasonal cycles, spatial shifts, and statistical population anomalies powered by Apache HBase, Pandas, and NumPy."
        objectPosition="66% 32%"
        scrollTargetId="pattern-discovery-section"
      />

      <PageBackdropTexture imageSrc="/assets/wildlife/indian-peafowl.webp" objectPosition="66% 32%">
        <div id="pattern-discovery-section" className="scroll-mt-24 space-y-6">

      {error && <ErrorBanner message={error} onRetry={loadData} />}

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Peak Activity Season"
          value={temporal.peak_season || 'N/A'}
          subtitle={`Peak month: ${temporal.peak_period || 'N/A'} (${temporal.peak_observations ?? 0} obs)`}
          icon={TrendingUp}
        />
        <KpiCard
          title="Primary Hotspot Region"
          value={spatial.top_region || 'N/A'}
          subtitle={`${spatial.top_region_share_pct ?? 0}% share of total sightings`}
          icon={Compass}
        />
        <KpiCard
          title="Dominant Species"
          value={species.most_common_species || 'N/A'}
          subtitle={`${species.most_common_count ?? 0} total documented sightings`}
          icon={PawPrint}
        />
        <KpiCard
          title="Flagged Anomalies"
          value={anomalies.length}
          subtitle="Statistical outliers requiring field review"
          icon={AlertTriangle}
        />
      </div>

      {/* A. Temporal & B. Spatial Pattern Discovery */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-gray-200/90 bg-white/95 p-5 shadow-md backdrop-blur-md">
          <h2 className="mb-1 flex items-center gap-2 font-serif text-lg font-semibold text-[#1F2937]">
            <TrendingUp className="h-4 w-4 text-amber-500" />
            A. Temporal Pattern Discovery
          </h2>
          <p className="mb-4 text-xs text-[#6B7280]">
            Monthly observation cadence and seasonal fluctuations (Quiet season: {temporal.quietest_season})
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={temporal.monthly_series || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                <XAxis dataKey="period" tick={{ fontSize: 10, fill: '#6B7280' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} />
                <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#E5E7EB', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="observations"
                  name="Monthly Sightings"
                  stroke="#EAB308"
                  strokeWidth={2.5}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(temporal.seasonal_summary || []).map((s) => (
              <div key={s.season} className="rounded-lg bg-gray-50 p-2.5 text-xs">
                <p className="font-semibold text-[#1F2937]">{s.season.split(' ')[0]}</p>
                <p className="text-[11px] text-[#6B7280]">{s.observations} obs</p>
                <p className="text-[11px] font-medium text-amber-700">Avg grp: {s.avg_population}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200/90 bg-white/95 p-5 shadow-md backdrop-blur-md">
          <h2 className="mb-1 flex items-center gap-2 font-serif text-lg font-semibold text-[#1F2937]">
            <Compass className="h-4 w-4 text-amber-500" />
            B. Spatial Pattern Discovery
          </h2>
          <p className="mb-4 text-xs text-[#6B7280]">
            Regional concentration & 6-month vs prior 6-month observation shifts
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={spatial.region_comparison || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                <XAxis dataKey="region" tick={{ fontSize: 10, fill: '#6B7280' }} interval={0} angle={-12} textAnchor="end" height={50} />
                <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} />
                <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#E5E7EB', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="recent_6m_observations" name="Recent 6 Months" fill="#FACC15" radius={[6, 6, 0, 0]} />
                <Bar dataKey="prior_6m_observations" name="Prior 6 Months" fill="#1F2937" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {(spatial.significant_changes || []).map((r) => (
              <span
                key={r.region}
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                  r.change_pct >= 0
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-orange-200 bg-orange-50 text-orange-800'
                }`}
              >
                {r.region}: {r.change_pct > 0 ? `+${r.change_pct}%` : `${r.change_pct}%`} shift
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* C. Species Pattern Discovery */}
      <div className="rounded-xl border border-gray-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-[#1F2937]">
              <PawPrint className="h-4 w-4 text-amber-500" />
              C. Species Pattern Discovery (Endangered vs Non-Endangered)
            </h2>
            <p className="text-xs text-[#6B7280]">
              Taxonomic observation frequencies and threatened species monitoring share
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(species.endangered_vs_non || []).map((grp) => (
              <div
                key={grp.category}
                className="rounded-xl border border-yellow-200 bg-[#FEF9C3]/60 px-3 py-1.5 text-xs"
              >
                <span className="font-bold text-[#1F2937]">{grp.category}: </span>
                <span className="font-semibold text-amber-900">
                  {grp.observations} obs ({grp.share_pct}%)
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={species.species_frequency || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
              <XAxis dataKey="species" tick={{ fontSize: 10, fill: '#6B7280' }} interval={0} angle={-12} textAnchor="end" height={50} />
              <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} />
              <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#E5E7EB', fontSize: '12px' }} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="observations" name="Observations" fill="#FACC15" radius={[6, 6, 0, 0]} />
              <Bar dataKey="avg_count" name="Avg Group Size" fill="#6B7280" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* D. Anomaly Detection */}
      <div className="rounded-xl border border-orange-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-[#1F2937]">
              <AlertTriangle className="h-4 w-4 text-orange-500" />
              D. Statistical Anomaly Detection (Z-Score Outlier Analysis)
            </h2>
            <p className="text-xs text-[#6B7280]">
              Unusual increases or decreases flagged via NumPy Z-score thresholds for further ecological investigation.
            </p>
          </div>
          <span className="rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-800">
            {anomalies.length} Anomalies Flagged
          </span>
        </div>

        {anomalies.length === 0 ? (
          <p className="text-xs text-[#6B7280]">No statistically significant anomalies detected.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {anomalies.map((anom) => (
              <div
                key={anom.anomaly_id}
                className="rounded-xl border border-orange-200 bg-orange-50/60 p-4 text-xs"
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-bold text-orange-900">
                    <AlertTriangle className="h-3.5 w-3.5 text-orange-600" />
                    {anom.direction} — {anom.species}
                  </span>
                  <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-orange-800 ring-1 ring-orange-200">
                    z = {anom.z_score}
                  </span>
                </div>
                <p className="leading-relaxed text-[#1F2937]">{anom.description}</p>
                <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-[#6B7280]">
                  <span>Region: {anom.region}</span>
                  <span>Date: {anom.observation_date}</span>
                  <span>Observed: {anom.observed_value} (Mean: {anom.baseline_mean})</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* E. Conservation Insights & Recommendations */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-yellow-200/80 bg-[#FFFBEB]/85 p-5 shadow-sm backdrop-blur-sm">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[#1F2937]">
            <Sparkles className="h-4 w-4 text-amber-500" />
            E. Synthesized Pattern Insights
          </h2>
          <div className="space-y-3">
            {(data?.insights || []).map((ins, i) => (
              <div key={i} className="rounded-xl border border-yellow-200 bg-[#FEF9C3]/45 p-3.5 text-xs">
                <div className="mb-1 flex items-center justify-between">
                  <span className="font-bold text-[#1F2937]">{ins.title}</span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-yellow-300">
                    {ins.category}
                  </span>
                </div>
                <p className="text-[#6B7280]">{ins.summary}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[#1F2937]">
            <Lightbulb className="h-4 w-4 text-amber-500" />
            Data-Supported Conservation Recommendations
          </h2>
          <div className="space-y-3">
            {(data?.recommendations || []).map((rec, i) => (
              <div key={i} className="flex items-start gap-3 rounded-xl bg-gray-50 p-3.5 text-xs">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <p className="leading-relaxed text-[#1F2937]">{rec}</p>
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
