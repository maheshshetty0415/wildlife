import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  Edit3,
  Eye,
  Filter,
  Globe2,
  PawPrint,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import {
  ErrorBanner,
  LoadingState,
  StatusBadge,
  SuccessBanner,
} from '../components/Common';
import CinematicHero from '../components/wildlife/CinematicHero';
import PageBackdropTexture from '../components/wildlife/PageBackdropTexture';

const EMPTY_FORM = {
  animal_id: '',
  species: 'Asian Elephant',
  scientific_name: 'Elephas maximus',
  region: 'Western Ghats',
  location: '',
  latitude: '11.9416',
  longitude: '76.3422',
  observation_date: '2026-11-15',
  population_count: '5',
  conservation_status: 'Endangered',
  activity_type: 'Foraging',
};

const SPECIES_PRESETS = {
  'Asian Elephant': { scientific_name: 'Elephas maximus', status: 'Endangered' },
  'Bengal Tiger': { scientific_name: 'Panthera tigris tigris', status: 'Endangered' },
  'Indian Leopard': { scientific_name: 'Panthera pardus fusca', status: 'Vulnerable' },
  'Indian Rhinoceros': { scientific_name: 'Rhinoceros unicornis', status: 'Vulnerable' },
  'Spotted Deer': { scientific_name: 'Axis axis', status: 'Least Concern' },
  'Sloth Bear': { scientific_name: 'Melursus ursinus', status: 'Vulnerable' },
  Gaur: { scientific_name: 'Bos gaurus', status: 'Vulnerable' },
  'Indian Peafowl': { scientific_name: 'Pavo cristatus', status: 'Least Concern' },
  Gharial: { scientific_name: 'Gavialis gangeticus', status: 'Critically Endangered' },
};

export default function WildlifeDataPage({ systemStatus }) {
  const [searchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';

  const [filters, setFilters] = useState({
    search: initialSearch,
    species: '',
    region: '',
    status: '',
    start_date: '',
    end_date: '',
    sort_by: 'observation_date',
    sort_order: 'desc',
    page: 1,
    page_size: 12,
  });

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');

  const [selectedRecord, setSelectedRecord] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const q = searchParams.get('search') || '';
    if (q !== filters.search) {
      setFilters((prev) => ({ ...prev, search: q, page: 1 }));
    }
  }, [searchParams]);

  const fetchRecords = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getWildlife(filters);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, [filters, systemStatus?.active_mode]);

  const handleSort = (column) => {
    setFilters((prev) => ({
      ...prev,
      sort_by: column,
      sort_order: prev.sort_by === column && prev.sort_order === 'asc' ? 'desc' : 'asc',
      page: 1,
    }));
  };

  const openAddModal = () => {
    setEditingId(null);
    setFormState(EMPTY_FORM);
    setFormErrors({});
    setFormOpen(true);
  };

  const openEditModal = (rec) => {
    setEditingId(rec.observation_id);
    setFormState({
      animal_id: rec.animal_id,
      species: rec.species,
      scientific_name: rec.scientific_name,
      region: rec.region,
      location: rec.location,
      latitude: String(rec.latitude),
      longitude: String(rec.longitude),
      observation_date: rec.observation_date,
      population_count: String(rec.population_count),
      conservation_status: rec.conservation_status,
      activity_type: rec.activity_type,
    });
    setFormErrors({});
    setFormOpen(true);
  };

  const validateForm = () => {
    const errs = {};
    if (!formState.animal_id.trim()) errs.animal_id = 'Animal ID is required.';
    if (!formState.species.trim()) errs.species = 'Species name is required.';
    if (!formState.scientific_name.trim()) errs.scientific_name = 'Scientific name is required.';
    if (!formState.region.trim()) errs.region = 'Region is required.';
    if (!formState.location.trim()) errs.location = 'Location is required.';
    const lat = Number(formState.latitude);
    if (Number.isNaN(lat) || lat < -90 || lat > 90) errs.latitude = 'Latitude must be between -90 and 90.';
    const lon = Number(formState.longitude);
    if (Number.isNaN(lon) || lon < -180 || lon > 180) errs.longitude = 'Longitude must be between -180 and 180.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(formState.observation_date)) errs.observation_date = 'Valid YYYY-MM-DD date required.';
    const pop = Number(formState.population_count);
    if (!Number.isInteger(pop) || pop < 1) errs.population_count = 'Population count must be a positive integer.';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setSubmitting(true);
    setError(null);
    const payload = {
      ...formState,
      latitude: Number(formState.latitude),
      longitude: Number(formState.longitude),
      population_count: Number(formState.population_count),
    };
    try {
      if (editingId) {
        await api.updateWildlife(editingId, payload);
        setSuccessMsg(`Observation ${editingId} updated successfully.`);
      } else {
        const res = await api.createWildlife(payload);
        setSuccessMsg(`Observation ${res.item.observation_id} added to active storage.`);
      }
      setFormOpen(false);
      fetchRecords();
    } catch (err) {
      setFormErrors({ submit: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (obsId) => {
    if (!window.confirm(`Delete observation ${obsId}?`)) return;
    try {
      await api.deleteWildlife(obsId);
      setSuccessMsg(`Observation ${obsId} deleted.`);
      fetchRecords();
    } catch (err) {
      setError(err.message);
    }
  };

  const facets = data?.facets || { species: [], regions: [], statuses: [] };

  const sortableHeaders = [
    ['observation_id', 'Obs ID'],
    ['animal_id', 'Animal ID'],
    ['species', 'Species'],
    ['scientific_name', 'Scientific Name'],
    ['region', 'Region'],
    ['location', 'Location'],
    ['observation_date', 'Date'],
    ['population_count', 'Count'],
    ['conservation_status', 'Status'],
    ['activity_type', 'Activity'],
  ];

  return (
    <div>
      <CinematicHero
        imageSrc="/assets/wildlife/bengal-tiger.webp"
        imageAlt="Close-up portrait of a Bengal Tiger"
        speciesLabel="Bengal Tiger"
        scientificName="Panthera tigris tigris"
        eyebrow="FIELD OBSERVATION REGISTRY"
        title="Every Observation Tells a Story"
        subtitle="Search, filter, inspect, add, edit, and export wildlife observation records stored across Apache HBase and Demo datasets."
        objectPosition="68% 35%"
        scrollTargetId="wildlife-explorer-section"
        actions={
          <>
            <a
              href={api.getExportWildlifeUrl(filters)}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-sm hover:border-[#FACC15] hover:bg-white/15"
            >
              <Download className="h-4 w-4 text-[#FACC15]" />
              Export Filtered CSV
            </a>
            <button
              onClick={openAddModal}
              className="inline-flex items-center gap-2 rounded-xl bg-[#FACC15] px-4 py-2.5 text-xs font-bold text-[#1F2937] shadow-sm hover:bg-[#EAB308]"
            >
              <Plus className="h-4 w-4" />
              Add Observation
            </button>
          </>
        }
      />

      <PageBackdropTexture imageSrc="/assets/wildlife/bengal-tiger.webp" objectPosition="68% 35%">
        <div id="wildlife-explorer-section" className="scroll-mt-24 space-y-6">
          <SuccessBanner message={successMsg} />
          {error && <ErrorBanner message={error} onRetry={fetchRecords} />}

          {/* Prominent Registry Summary Band */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Hero Record Counter Card */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#FACC15]/50 bg-[#14171C]/95 p-5 text-white shadow-lg backdrop-blur-md lg:col-span-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#FACC15]">
                    <Database className="h-3.5 w-3.5" />
                    Observation Registry
                  </span>
                  <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-200">
                    {data?.mode === 'hbase' ? 'Apache HBase' : 'Demo Store'}
                  </span>
                </div>
                <div className="mt-3 flex items-baseline gap-3">
                  <span className="font-serif text-4xl font-bold leading-none text-white sm:text-5xl">
                    {data?.total ?? 0}
                  </span>
                  <span className="text-xs font-medium text-gray-300">
                    matching observation records
                  </span>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                <button
                  onClick={openAddModal}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#FACC15] px-3 py-1.5 text-xs font-bold text-[#1F2937] shadow-sm transition-colors hover:bg-[#EAB308]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  New Sighting
                </button>
                <a
                  href={api.getExportWildlifeUrl(filters)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:border-[#FACC15]"
                >
                  <Download className="h-3.5 w-3.5 text-[#FACC15]" />
                  Export CSV
                </a>
              </div>
            </div>

            {/* 3 Interactive Summary Cards: Species, Regions, Conservation Categories */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-8">
              <div className="flex flex-col justify-between rounded-2xl border border-gray-200/85 bg-white/95 p-4 shadow-md backdrop-blur-md">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                      Species Covered
                    </p>
                    <p className="mt-1.5 font-serif text-3xl font-bold text-[#1F2937]">
                      {facets.species.length}
                    </p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEF9C3] ring-1 ring-[#FACC15]/50">
                    <PawPrint className="h-5 w-5 text-amber-700" />
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1">
                  {facets.species.slice(0, 3).map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() =>
                        setFilters((p) => ({
                          ...p,
                          species: p.species === sp ? '' : sp,
                          page: 1,
                        }))
                      }
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                        filters.species === sp
                          ? 'bg-[#FACC15] text-[#1F2937]'
                          : 'bg-[#FFFBEB] text-[#6B7280] ring-1 ring-yellow-200 hover:bg-[#FEF9C3] hover:text-[#1F2937]'
                      }`}
                    >
                      {sp}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-gray-200/85 bg-white/95 p-4 shadow-md backdrop-blur-md">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                      Conservation Zones
                    </p>
                    <p className="mt-1.5 font-serif text-3xl font-bold text-[#1F2937]">
                      {facets.regions.length}
                    </p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEF9C3] ring-1 ring-[#FACC15]/50">
                    <Globe2 className="h-5 w-5 text-amber-700" />
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1">
                  {facets.regions.slice(0, 3).map((rg) => (
                    <button
                      key={rg}
                      type="button"
                      onClick={() =>
                        setFilters((p) => ({
                          ...p,
                          region: p.region === rg ? '' : rg,
                          page: 1,
                        }))
                      }
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                        filters.region === rg
                          ? 'bg-[#FACC15] text-[#1F2937]'
                          : 'bg-[#FFFBEB] text-[#6B7280] ring-1 ring-yellow-200 hover:bg-[#FEF9C3] hover:text-[#1F2937]'
                      }`}
                    >
                      {rg}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-gray-200/85 bg-white/95 p-4 shadow-md backdrop-blur-md">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                      Conservation Tiers
                    </p>
                    <p className="mt-1.5 font-serif text-3xl font-bold text-[#1F2937]">
                      {facets.statuses.length}
                    </p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEF9C3] ring-1 ring-[#FACC15]/50">
                    <ShieldAlert className="h-5 w-5 text-amber-700" />
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1">
                  {facets.statuses.slice(0, 3).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() =>
                        setFilters((p) => ({
                          ...p,
                          status: p.status === st ? '' : st,
                          page: 1,
                        }))
                      }
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                        filters.status === st
                          ? 'bg-[#FACC15] text-[#1F2937]'
                          : 'bg-[#FFFBEB] text-[#6B7280] ring-1 ring-yellow-200 hover:bg-[#FEF9C3] hover:text-[#1F2937]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Search & Multi-Criteria Filter Panel */}
          <div className="rounded-2xl border border-yellow-200/90 bg-[#FFFBEB]/90 p-5 shadow-md backdrop-blur-md">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-amber-700" />
                <h2 className="font-serif text-lg font-semibold text-[#1F2937]">
                  Search &amp; Filter Sightings
                </h2>
              </div>
              {(filters.search || filters.species || filters.region || filters.status || filters.start_date) && (
                <span className="rounded-full bg-[#FEF9C3] px-2.5 py-0.5 text-[11px] font-semibold text-amber-900 ring-1 ring-[#FACC15]/60">
                  Active Filters Applied
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
              <div className="relative lg:col-span-3">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value, page: 1 }))}
                  placeholder="Search ID, species, location..."
                  className="w-full rounded-xl border border-gray-200 bg-white py-2 pl-9 pr-3 text-xs focus:border-[#FACC15] focus:outline-none"
                />
              </div>

              <select
                value={filters.species}
                onChange={(e) => setFilters((p) => ({ ...p, species: e.target.value, page: 1 }))}
                className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs focus:border-[#FACC15] focus:outline-none lg:col-span-2"
              >
                <option value="">All Species</option>
                {facets.species.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <select
                value={filters.region}
                onChange={(e) => setFilters((p) => ({ ...p, region: e.target.value, page: 1 }))}
                className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs focus:border-[#FACC15] focus:outline-none lg:col-span-2"
              >
                <option value="">All Regions</option>
                {facets.regions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>

              <select
                value={filters.status}
                onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value, page: 1 }))}
                className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs focus:border-[#FACC15] focus:outline-none lg:col-span-2"
              >
                <option value="">All Statuses</option>
                {facets.statuses.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>

              <div className="flex min-w-0 gap-2 lg:col-span-3">
                <input
                  type="date"
                  value={filters.start_date}
                  onChange={(e) => setFilters((p) => ({ ...p, start_date: e.target.value, page: 1 }))}
                  className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-white px-2.5 py-2 text-xs focus:border-[#FACC15] focus:outline-none"
                  title="Start date"
                />
                <button
                  onClick={() =>
                    setFilters({
                      search: '',
                      species: '',
                      region: '',
                      status: '',
                      start_date: '',
                      end_date: '',
                      sort_by: 'observation_date',
                      sort_order: 'desc',
                      page: 1,
                      page_size: 12,
                    })
                  }
                  className="shrink-0 rounded-xl border border-yellow-300 bg-[#FEF9C3] px-3.5 py-2 text-xs font-bold text-[#1F2937] hover:bg-[#FACC15]"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>

      {/* Table */}
      {loading && !data ? (
        <LoadingState message="Fetching wildlife observation records..." />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-gray-200/90 bg-white/95 shadow-lg backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-yellow-200/70 bg-[#FFFBEB]/75 px-5 py-3.5">
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#1F2937]">
                Field Sighting Records
              </h3>
              <p className="text-[11px] text-[#6B7280]">
                Click column headers to sort or click a record row to inspect its HBase row key
              </p>
            </div>
            <span className="rounded-full bg-[#FEF9C3] px-3 py-1 text-[11px] font-bold text-[#1F2937] ring-1 ring-[#FACC15]/50">
              Page {data?.page || 1} of {data?.total_pages || 1}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px]">
              <thead>
                <tr className="border-b border-yellow-200/80 bg-[#FFFBEB] text-[10px] uppercase tracking-wider text-[#6B7280]">
                  {sortableHeaders.map(([key, label]) => (
                    <th key={key} className="whitespace-nowrap px-2 py-3 font-bold">
                      <button
                        onClick={() => handleSort(key)}
                        className="inline-flex items-center gap-1 hover:text-[#1F2937]"
                      >
                        {label}
                        <ArrowUpDown className="h-3 w-3 text-amber-600/80" />
                      </button>
                    </th>
                  ))}
                  <th className="px-2 py-3 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(data?.items || []).length === 0 ? (
                  <tr>
                    <td colSpan={11} className="px-4 py-12 text-center">
                      <p className="text-sm font-semibold text-[#1F2937]">
                        No wildlife observations match your filters
                      </p>
                      <p className="mt-1 text-xs text-[#6B7280]">
                        Try adjusting species, region, date range, or search terms.
                      </p>
                    </td>
                  </tr>
                ) : (
                  (data?.items || []).map((rec) => {
                    const isSelected = selectedRecord?.observation_id === rec.observation_id;
                    return (
                    <tr
                      key={rec.observation_id}
                      onClick={() => setSelectedRecord(rec)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-[#FEF9C3]/70 ring-1 ring-inset ring-[#FACC15]/70'
                          : 'hover:bg-[#FFFBEB]/80'
                      }`}
                    >
                      <td className="whitespace-nowrap px-2 py-3 font-mono font-bold text-[#1F2937]">
                        {rec.observation_id}
                      </td>
                      <td className="whitespace-nowrap px-2 py-3 font-mono text-[#6B7280]">
                        {rec.animal_id}
                      </td>
                      <td className="whitespace-nowrap px-2 py-3 font-semibold text-[#1F2937]">
                        {rec.species}
                      </td>
                      <td
                        className="max-w-[105px] truncate px-2 py-3 italic text-[#6B7280]"
                        title={rec.scientific_name}
                      >
                        {rec.scientific_name}
                      </td>
                      <td className="whitespace-nowrap px-2 py-3 text-[#1F2937]">{rec.region}</td>
                      <td
                        className="max-w-[115px] truncate px-2 py-3 text-[#6B7280]"
                        title={rec.location}
                      >
                        {rec.location}
                      </td>
                      <td className="whitespace-nowrap px-2 py-3 text-[#6B7280]">
                        {rec.observation_date}
                      </td>
                      <td className="whitespace-nowrap px-2 py-3 font-bold text-[#1F2937]">
                        {rec.population_count}
                      </td>
                      <td className="whitespace-nowrap px-2 py-3">
                        <StatusBadge status={rec.conservation_status} />
                      </td>
                      <td className="whitespace-nowrap px-2 py-3 text-[#6B7280]">
                        {rec.activity_type}
                      </td>
                      <td className="whitespace-nowrap px-2 py-3 text-right">
                        <div className="inline-flex items-center gap-0.5">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedRecord(rec);
                            }}
                            className="rounded-lg p-1 text-gray-500 hover:bg-[#FEF9C3] hover:text-[#1F2937]"
                            title="View Details"
                            aria-label="View Details"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditModal(rec);
                            }}
                            className="rounded-lg p-1 text-gray-500 hover:bg-[#FEF9C3] hover:text-[#1F2937]"
                            title="Edit Record"
                            aria-label="Edit Record"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(rec.observation_id);
                            }}
                            className="rounded-lg p-1 text-gray-500 hover:bg-orange-50 hover:text-orange-700"
                            title="Delete Record"
                            aria-label="Delete Record"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Enhanced Pagination Footer */}
          <div className="flex flex-col items-center justify-between gap-3 border-t border-yellow-200/70 bg-[#FFFBEB]/65 px-5 py-3.5 text-xs text-[#6B7280] sm:flex-row">
            <span>
              Showing{' '}
              <strong className="text-[#1F2937]">
                {data?.total ? (data.page - 1) * data.page_size + 1 : 0}
              </strong>{' '}
              to{' '}
              <strong className="text-[#1F2937]">
                {Math.min((data?.page || 1) * (data?.page_size || 12), data?.total || 0)}
              </strong>{' '}
              of <strong className="text-[#1F2937]">{data?.total || 0}</strong> records
            </span>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                disabled={!data || data.page <= 1}
                onClick={() => setFilters((p) => ({ ...p, page: p.page - 1 }))}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 font-semibold text-[#1F2937] transition-colors hover:bg-[#FEF9C3] disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              {(() => {
                const totalPages = data?.total_pages || 1;
                const current = data?.page || 1;
                const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
                  (p) => p === 1 || p === totalPages || Math.abs(p - current) <= 1,
                );
                return pages.map((p, idx) => (
                  <React.Fragment key={p}>
                    {idx > 0 && p - pages[idx - 1] > 1 && (
                      <span className="px-1 text-gray-400">...</span>
                    )}
                    <button
                      onClick={() => setFilters((prev) => ({ ...prev, page: p }))}
                      className={`min-w-[30px] rounded-lg px-2 py-1.5 text-xs font-bold transition-colors ${
                        current === p
                          ? 'bg-[#FACC15] text-[#1F2937] shadow-sm'
                          : 'border border-gray-200 bg-white text-[#6B7280] hover:bg-[#FFFBEB] hover:text-[#1F2937]'
                      }`}
                    >
                      {p}
                    </button>
                  </React.Fragment>
                ));
              })()}
              <button
                disabled={!data || data.page >= data.total_pages}
                onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 font-semibold text-[#1F2937] transition-colors hover:bg-[#FEF9C3] disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#1F2937]">
                  Observation {selectedRecord.observation_id}
                </h3>
                <p className="text-xs italic text-[#6B7280]">{selectedRecord.scientific_name}</p>
              </div>
              <button
                onClick={() => setSelectedRecord(null)}
                aria-label="Close details modal"
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              {[
                ['Animal ID', selectedRecord.animal_id],
                ['Species', selectedRecord.species],
                ['Region', selectedRecord.region],
                ['Location', selectedRecord.location],
                ['Coordinates (Demo)', `${selectedRecord.latitude}, ${selectedRecord.longitude}`],
                ['Observation Date', selectedRecord.observation_date],
                ['Population Count', selectedRecord.population_count],
                ['Activity Type', selectedRecord.activity_type],
              ].map(([label, val]) => (
                <div key={label} className="rounded-lg bg-gray-50 p-2.5">
                  <dt className="text-[11px] font-medium text-[#6B7280]">{label}</dt>
                  <dd className="mt-0.5 font-semibold text-[#1F2937]">{val}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-3 rounded-lg border border-yellow-200 bg-[#FEF9C3]/60 p-3 text-xs">
              <p className="font-semibold text-[#1F2937]">HBase Row Key Structure</p>
              <code className="mt-1 block break-all font-mono text-[11px] text-amber-900">
                {selectedRecord.hbase_row_key ||
                  `${selectedRecord.animal_id}#${selectedRecord.observation_date}#${selectedRecord.observation_id}`}
              </code>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-[#1F2937]">
                {editingId ? `Edit Observation ${editingId}` : 'Add Wildlife Observation'}
              </h3>
              <button
                onClick={() => setFormOpen(false)}
                aria-label="Close observation form"
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formErrors.submit && (
              <div className="mb-3 rounded-lg border border-orange-200 bg-orange-50 p-3 text-xs text-orange-800">
                {formErrors.submit}
              </div>
            )}

            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F2937]">Animal ID *</label>
                <input
                  value={formState.animal_id}
                  onChange={(e) => setFormState({ ...formState, animal_id: e.target.value })}
                  placeholder="e.g. ANI-ELE-01"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:border-[#FACC15] focus:outline-none"
                />
                {formErrors.animal_id && <p className="mt-1 text-[11px] text-orange-600">{formErrors.animal_id}</p>}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F2937]">Species *</label>
                <select
                  value={formState.species}
                  onChange={(e) => {
                    const sp = e.target.value;
                    const preset = SPECIES_PRESETS[sp];
                    setFormState({
                      ...formState,
                      species: sp,
                      scientific_name: preset ? preset.scientific_name : formState.scientific_name,
                      conservation_status: preset ? preset.status : formState.conservation_status,
                    });
                  }}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:border-[#FACC15] focus:outline-none"
                >
                  {Object.keys(SPECIES_PRESETS).map((sp) => (
                    <option key={sp} value={sp}>
                      {sp}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F2937]">Scientific Name *</label>
                <input
                  value={formState.scientific_name}
                  onChange={(e) => setFormState({ ...formState, scientific_name: e.target.value })}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:border-[#FACC15] focus:outline-none"
                />
                {formErrors.scientific_name && (
                  <p className="mt-1 text-[11px] text-orange-600">{formErrors.scientific_name}</p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F2937]">Conservation Status *</label>
                <select
                  value={formState.conservation_status}
                  onChange={(e) => setFormState({ ...formState, conservation_status: e.target.value })}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:border-[#FACC15] focus:outline-none"
                >
                  {['Critically Endangered', 'Endangered', 'Vulnerable', 'Near Threatened', 'Least Concern'].map(
                    (st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F2937]">Region *</label>
                <select
                  value={formState.region}
                  onChange={(e) => setFormState({ ...formState, region: e.target.value })}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:border-[#FACC15] focus:outline-none"
                >
                  {[
                    'Western Ghats',
                    'Kaziranga Reserve',
                    'Sundarbans Delta',
                    'Corbett Foothills',
                    'Central Highlands',
                    'Eastern Plains',
                  ].map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F2937]">Location *</label>
                <input
                  value={formState.location}
                  onChange={(e) => setFormState({ ...formState, location: e.target.value })}
                  placeholder="e.g. Kabini Corridor Sector A"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:border-[#FACC15] focus:outline-none"
                />
                {formErrors.location && <p className="mt-1 text-[11px] text-orange-600">{formErrors.location}</p>}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F2937]">Latitude *</label>
                <input
                  type="number"
                  step="0.0001"
                  value={formState.latitude}
                  onChange={(e) => setFormState({ ...formState, latitude: e.target.value })}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:border-[#FACC15] focus:outline-none"
                />
                {formErrors.latitude && <p className="mt-1 text-[11px] text-orange-600">{formErrors.latitude}</p>}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F2937]">Longitude *</label>
                <input
                  type="number"
                  step="0.0001"
                  value={formState.longitude}
                  onChange={(e) => setFormState({ ...formState, longitude: e.target.value })}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:border-[#FACC15] focus:outline-none"
                />
                {formErrors.longitude && <p className="mt-1 text-[11px] text-orange-600">{formErrors.longitude}</p>}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F2937]">Observation Date *</label>
                <input
                  type="date"
                  value={formState.observation_date}
                  onChange={(e) => setFormState({ ...formState, observation_date: e.target.value })}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:border-[#FACC15] focus:outline-none"
                />
                {formErrors.observation_date && (
                  <p className="mt-1 text-[11px] text-orange-600">{formErrors.observation_date}</p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F2937]">Population Count *</label>
                <input
                  type="number"
                  min="1"
                  value={formState.population_count}
                  onChange={(e) => setFormState({ ...formState, population_count: e.target.value })}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:border-[#FACC15] focus:outline-none"
                />
                {formErrors.population_count && (
                  <p className="mt-1 text-[11px] text-orange-600">{formErrors.population_count}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#1F2937]">Activity Type *</label>
                <select
                  value={formState.activity_type}
                  onChange={(e) => setFormState({ ...formState, activity_type: e.target.value })}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs focus:border-[#FACC15] focus:outline-none"
                >
                  {['Foraging', 'Migration', 'Resting', 'Nesting', 'Watering', 'Territorial Patrol', 'Grazing'].map(
                    (act) => (
                      <option key={act} value={act}>
                        {act}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div className="mt-2 flex justify-end gap-2 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-[#6B7280] hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-[#FACC15] px-5 py-2 text-xs font-bold text-[#1F2937] shadow-sm hover:bg-[#EAB308] disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : editingId ? 'Save Changes' : 'Create Observation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
        </div>
      </PageBackdropTexture>
    </div>
  );
}
