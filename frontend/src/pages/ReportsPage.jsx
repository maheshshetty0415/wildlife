import React, { useEffect, useState } from 'react';
import { Download, FileBarChart, Printer } from 'lucide-react';
import { api } from '../api/client';
import { ErrorBanner, LoadingState, StatusBadge } from '../components/Common';
import CinematicHero from '../components/wildlife/CinematicHero';
import PageBackdropTexture from '../components/wildlife/PageBackdropTexture';

const REPORT_TYPES = [
  { id: 'summary', label: 'Wildlife Observation Summary' },
  { id: 'species', label: 'Species-Wise Analysis Report' },
  { id: 'region', label: 'Region-Wise Analysis Report' },
  { id: 'migration', label: 'Migration Pattern Report' },
  { id: 'conservation', label: 'Conservation Status Report' },
  { id: 'patterns', label: 'Pattern Discovery Report' },
];

export default function ReportsPage({ systemStatus }) {
  const [reportType, setReportType] = useState('summary');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadReport = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getReport(reportType, startDate, endDate);
      setReport(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [reportType, systemStatus?.active_mode]);

  const rows = report?.table_rows || [];
  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
  const activeLabel = REPORT_TYPES.find((r) => r.id === reportType)?.label;

  return (
    <div>
      <CinematicHero
        imageSrc="/assets/wildlife/gharial.webp"
        imageAlt="Close-up portrait of an Indian Gharial"
        speciesLabel="Indian Gharial"
        scientificName="Gavialis gangeticus"
        eyebrow="EXPORTABLE CONSERVATION SUMMARIES"
        title="Insights That Inspire Conservation"
        subtitle="Generate date-filtered analytical reports, export tables to CSV, or print academic review summaries."
        objectPosition="64% 40%"
        scrollTargetId="reports-section"
        actions={
          <div className="flex flex-wrap gap-2">
            <a
              href={api.getReportCsvUrl(reportType, startDate, endDate)}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-sm hover:border-[#FACC15] hover:bg-white/15"
            >
              <Download className="h-4 w-4 text-[#FACC15]" />
              Download CSV
            </a>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#FACC15] px-4 py-2.5 text-xs font-bold text-[#1F2937] shadow-sm hover:bg-[#EAB308]"
            >
              <Printer className="h-4 w-4" />
              Print Report
            </button>
          </div>
        }
      />

      <PageBackdropTexture imageSrc="/assets/wildlife/gharial.webp" objectPosition="64% 40%">
        <div id="reports-section" className="scroll-mt-24 space-y-6">

      {error && <ErrorBanner message={error} onRetry={loadReport} />}

      {/* Report Category Cards */}
      <div className="no-print grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {REPORT_TYPES.map((r) => {
          const active = reportType === r.id;
          return (
            <button
              type="button"
              key={r.id}
              onClick={() => setReportType(r.id)}
              className={`flex items-center justify-between rounded-xl border p-4 text-left shadow-sm backdrop-blur-sm transition-all ${
                active
                  ? 'border-[#FACC15] bg-[#FEF9C3]/90 ring-1 ring-[#FACC15]'
                  : 'border-gray-200/90 bg-white/90 hover:border-yellow-300 hover:bg-[#FFFBEB]'
              }`}
            >
              <div>
                <p className="text-xs font-bold text-[#1F2937]">{r.label}</p>
                <p className="mt-0.5 text-[11px] text-[#6B7280]">Click to preview &amp; export</p>
              </div>
              <FileBarChart className={`h-4 w-4 shrink-0 ${active ? 'text-amber-700' : 'text-gray-400'}`} />
            </button>
          );
        })}
      </div>

      {/* Report Controls */}
      <div className="no-print rounded-xl border border-gray-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-[#1F2937]">Report Type</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-[#1F2937] focus:border-[#FACC15] focus:outline-none"
            >
              {REPORT_TYPES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1F2937]">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs focus:border-[#FACC15] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#1F2937]">End Date</label>
            <div className="flex gap-2">
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs focus:border-[#FACC15] focus:outline-none"
              />
              <button
                onClick={loadReport}
                className="shrink-0 rounded-xl bg-[#FACC15] px-4 py-2 text-xs font-bold text-[#1F2937] hover:bg-[#EAB308]"
              >
                Generate
              </button>
            </div>
          </div>
        </div>
      </div>

      {loading && !report ? (
        <LoadingState message="Compiling report..." />
      ) : (
        <div className="print-card space-y-5 rounded-xl border border-gray-200/90 bg-white/95 p-6 shadow-sm backdrop-blur-sm">
          {/* Printable Report Header */}
          <div className="flex flex-col justify-between gap-3 border-b border-gray-200 pb-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <FileBarChart className="h-5 w-5 text-amber-600" />
                <h2 className="text-lg font-bold text-[#1F2937]">{activeLabel}</h2>
              </div>
              <p className="mt-1 text-xs text-[#6B7280]">
                Wildlife Conservation Data Analytics • Storage Mode:{' '}
                <strong className="uppercase text-[#1F2937]">{report?.mode}</strong>
              </p>
            </div>
            <div className="rounded-xl bg-[#FEF9C3]/70 px-4 py-2 text-xs">
              <p>
                <strong>Window:</strong> {report?.meta?.start_date || 'N/A'} to{' '}
                {report?.meta?.end_date || 'N/A'}
              </p>
              <p>
                <strong>Records Evaluated:</strong> {report?.meta?.record_count ?? 0}
              </p>
            </div>
          </div>

          {/* Highlight Insights if available */}
          {report?.data?.conservation_insights && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {report.data.conservation_insights.map((ins, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-yellow-200 bg-[#FEF9C3]/45 p-3 text-xs text-[#1F2937]"
                >
                  {ins}
                </div>
              ))}
            </div>
          )}

          {report?.data?.insights && Array.isArray(report.data.insights) && typeof report.data.insights[0] === 'string' && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {report.data.insights.map((ins, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-yellow-200 bg-[#FEF9C3]/45 p-3 text-xs text-[#1F2937]"
                >
                  {ins}
                </div>
              ))}
            </div>
          )}

          {/* Report Table */}
          <div className="overflow-x-auto rounded-xl border border-yellow-200/70 bg-white">
            {rows.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#6B7280]">
                No records found for the selected report criteria.
              </p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-yellow-200/80 bg-[#FFFBEB] text-[10px] uppercase tracking-wider text-[#6B7280]">
                    {columns.map((col) => (
                      <th key={col} className="whitespace-nowrap px-3.5 py-3 font-bold">
                        {col.replace(/_/g, ' ')}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {rows.map((row, idx) => (
                    <tr key={idx} className="transition-colors hover:bg-[#FFFBEB]/85">
                      {columns.map((col) => {
                        const val = row[col];
                        return (
                          <td key={col} className="px-3.5 py-2.5 text-[#1F2937]">
                            {col === 'conservation_status' || col === 'status' ? (
                              <StatusBadge status={String(val)} />
                            ) : (
                              String(val ?? '—')
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
        </div>
      </PageBackdropTexture>
    </div>
  );
}
