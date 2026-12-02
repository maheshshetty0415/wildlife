import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Globe2, MapPin } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../api/client';
import {
  DemoDisclaimer,
  ErrorBanner,
  LoadingState,
  StatusBadge,
} from '../components/Common';
import CinematicHero from '../components/wildlife/CinematicHero';
import PageBackdropTexture from '../components/wildlife/PageBackdropTexture';

const SPECIES_COLORS = {
  'Asian Elephant': '#FACC15',
  'Bengal Tiger': '#EA580C',
  'Indian Leopard': '#D97706',
  'Indian Rhinoceros': '#1F2937',
  'Spotted Deer': '#10B981',
  'Sloth Bear': '#78350F',
  Gaur: '#4B5563',
  'Indian Peafowl': '#0EA5E9',
  Gharial: '#DC2626',
};

export default function GeographicAnalysisPage({ systemStatus }) {
  const [regionFilter, setRegionFilter] = useState('');
  const [speciesFilter, setSpeciesFilter] = useState('');
  const [data, setData] = useState(null);
  const [selectedMarker, setSelectedMarker] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getRegions(regionFilter, speciesFilter);
      setData(res);
      if (res.markers?.length > 0 && !selectedMarker) {
        setSelectedMarker(res.markers[0]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [regionFilter, speciesFilter, systemStatus?.active_mode]);

  if (loading && !data) return <LoadingState message="Loading geographic coordinates..." />;

  const markers = data?.markers || [];

  return (
    <div>
      <CinematicHero
        imageSrc="/assets/wildlife/indian-leopard.webp"
        imageAlt="Close-up portrait of an Indian Leopard"
        speciesLabel="Indian Leopard"
        scientificName="Panthera pardus fusca"
        eyebrow="SPATIAL HABITAT INTELLIGENCE"
        title="Mapping Wildlife Across Regions"
        subtitle="Explore sample conservation zones, regional observation density, and species coordinates on an interactive OpenStreetMap view."
        objectPosition="70% 35%"
        scrollTargetId="geographic-map-section"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="rounded-xl border border-white/25 bg-[#14171C]/90 px-3 py-2 text-xs font-semibold text-white focus:border-[#FACC15] focus:outline-none"
            >
              <option value="">All Regions</option>
              {(data?.available_regions || []).map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <select
              value={speciesFilter}
              onChange={(e) => setSpeciesFilter(e.target.value)}
              className="rounded-xl border border-white/25 bg-[#14171C]/90 px-3 py-2 text-xs font-semibold text-white focus:border-[#FACC15] focus:outline-none"
            >
              <option value="">All Species</option>
              {(data?.available_species || []).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        }
      />

      <PageBackdropTexture imageSrc="/assets/wildlife/indian-leopard.webp" objectPosition="70% 35%">
        <div id="geographic-map-section" className="scroll-mt-24 space-y-6">

      <DemoDisclaimer
        text={
          data?.disclaimer ||
          'Coordinates shown are synthetic/sample demonstration locations and do not represent verified live wildlife positions.'
        }
      />

      {error && <ErrorBanner message={error} onRetry={loadData} />}

      {/* Map + Selected Marker Panel */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-yellow-200/80 bg-white/95 p-5 shadow-lg backdrop-blur-md lg:col-span-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-[#1F2937]">
              <MapPin className="h-4 w-4 text-amber-500" />
              Sample Sighting Locations ({markers.length} markers)
            </h2>
            <div className="flex flex-wrap gap-2">
              {Object.entries(SPECIES_COLORS).map(([sp, color]) => (
                <span key={sp} className="inline-flex items-center gap-1 text-[11px] text-[#6B7280]">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full border border-gray-400"
                    style={{ backgroundColor: color }}
                  />
                  {sp}
                </span>
              ))}
            </div>
          </div>

          <div className="h-[440px] w-full overflow-hidden rounded-xl border border-yellow-300/70 ring-1 ring-[#FACC15]/25 lg:h-[520px]">
            <MapContainer center={[22.5, 82.0]} zoom={5} className="h-full w-full">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {markers.map((m) => {
                const color = SPECIES_COLORS[m.species] || '#FACC15';
                return (
                  <CircleMarker
                    key={m.observation_id}
                    center={[m.latitude, m.longitude]}
                    radius={Math.min(14, Math.max(6, Math.sqrt(m.population_count) * 2.5))}
                    pathOptions={{
                      color: '#1F2937',
                      weight: 1.5,
                      fillColor: color,
                      fillOpacity: 0.85,
                    }}
                    eventHandlers={{
                      click: () => setSelectedMarker(m),
                    }}
                  >
                    <Popup>
                      <div className="text-xs">
                        <p className="font-bold text-[#1F2937]">
                          {m.species} ({m.observation_id})
                        </p>
                        <p className="italic text-gray-500">{m.scientific_name}</p>
                        <p className="mt-1">
                          <strong>Region:</strong> {m.region}
                        </p>
                        <p>
                          <strong>Location:</strong> {m.location}
                        </p>
                        <p>
                          <strong>Date:</strong> {m.observation_date}
                        </p>
                        <p>
                          <strong>Count:</strong> {m.population_count} ({m.activity_type})
                        </p>
                      </div>
                    </Popup>
                  </CircleMarker>
                );
              })}
            </MapContainer>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-4">
          <div className="rounded-xl border border-gray-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#1F2937]">
              <Globe2 className="h-4 w-4 text-amber-500" />
              Selected Observation Details
            </h3>
            {selectedMarker ? (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-[#1F2937]">
                    {selectedMarker.observation_id}
                  </span>
                  <StatusBadge status={selectedMarker.conservation_status} />
                </div>
                <div>
                  <p className="text-base font-bold text-[#1F2937]">{selectedMarker.species}</p>
                  <p className="italic text-[#6B7280]">{selectedMarker.scientific_name}</p>
                </div>
                <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-gray-50 p-3">
                  <div>
                    <p className="text-[11px] text-[#6B7280]">Region</p>
                    <p className="font-semibold text-[#1F2937]">{selectedMarker.region}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#6B7280]">Location</p>
                    <p className="font-semibold text-[#1F2937]">{selectedMarker.location}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#6B7280]">Sample Coords</p>
                    <p className="font-mono font-semibold text-[#1F2937]">
                      {selectedMarker.latitude}, {selectedMarker.longitude}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#6B7280]">Population Count</p>
                    <p className="font-bold text-[#1F2937]">{selectedMarker.population_count}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#6B7280]">Date</p>
                    <p className="font-semibold text-[#1F2937]">{selectedMarker.observation_date}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#6B7280]">Activity</p>
                    <p className="font-semibold text-[#1F2937]">{selectedMarker.activity_type}</p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#6B7280]">Select a marker on the map to inspect details.</p>
            )}
          </div>

          <div className="rounded-xl border border-yellow-200/80 bg-[#FFFBEB]/85 p-5 shadow-sm backdrop-blur-sm">
            <h3 className="mb-3 text-sm font-bold text-[#1F2937]">Activity by Geographical Area</h3>
            <div className="space-y-2.5">
              {(data?.regions || []).map((r) => (
                <button
                  type="button"
                  key={r.region}
                  onClick={() => setRegionFilter(regionFilter === r.region ? '' : r.region)}
                  className={`w-full cursor-pointer rounded-xl border p-3 text-left text-xs transition-colors ${
                    regionFilter === r.region
                      ? 'border-[#FACC15] bg-[#FEF9C3]/85 shadow-sm'
                      : 'border-gray-200/80 bg-white/90 hover:border-yellow-300 hover:bg-[#FFFBEB]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#1F2937]">{r.region}</span>
                    <span className="rounded-full bg-[#FEF9C3] px-2 py-0.5 font-bold text-[#1F2937]">
                      {r.observations} obs
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#6B7280]">
                    {r.total_population} individuals • {r.unique_species} species •{' '}
                    {r.endangered_observations} endangered sightings
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Regional Chart */}
      <div className="rounded-xl border border-gray-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm">
        <h2 className="mb-1 text-base font-bold text-[#1F2937]">Regional Activity Comparison</h2>
        <p className="mb-4 text-xs text-[#6B7280]">
          Total observations vs endangered species sightings across monitored zones
        </p>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data?.regions || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
              <XAxis dataKey="region" tick={{ fontSize: 11, fill: '#6B7280' }} />
              <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} />
              <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#E5E7EB', fontSize: '12px' }} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="observations" name="Total Observations" fill="#FACC15" radius={[6, 6, 0, 0]} />
              <Bar
                dataKey="endangered_observations"
                name="Endangered Sightings"
                fill="#EA580C"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
        </div>
      </PageBackdropTexture>
    </div>
  );
}
