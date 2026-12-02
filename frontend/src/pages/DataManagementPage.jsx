import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FolderUp,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { api } from '../api/client';
import {
  DemoDisclaimer,
  ErrorBanner,
  KpiCard,
  SuccessBanner,
} from '../components/Common';
import CinematicHero from '../components/wildlife/CinematicHero';
import PageBackdropTexture from '../components/wildlife/PageBackdropTexture';

export default function DataManagementPage({ systemStatus }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [validationResult, setValidationResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');

  const handleRunUpload = async (dryRun) => {
    if (!selectedFile) {
      setError('Please select a CSV file first.');
      return;
    }
    setLoading(true);
    setError(null);
    setSuccessMsg('');
    try {
      const res = await api.uploadCsv(selectedFile, dryRun);
      setValidationResult(res);
      if (!dryRun) {
        setSuccessMsg(
          `Imported ${res.imported_count} valid records into ${
            res.mode === 'hbase' ? 'Apache HBase' : 'Demo Store'
          }. (${res.rejected_count} rejected)`
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetDemo = async () => {
    setLoading(true);
    setError(null);
    setSuccessMsg('');
    try {
      const res = await api.resetDemoData();
      setSuccessMsg(`Restored Demo Mode dataset to original ${res.record_count} synthetic records.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <CinematicHero
        imageSrc="/assets/wildlife/sloth-bear.webp"
        imageAlt="Close-up portrait of an Indian Sloth Bear"
        speciesLabel="Sloth Bear"
        scientificName="Melursus ursinus"
        eyebrow="DATASET VALIDATION & INGESTION"
        title="Wildlife Data, Organized for Discovery"
        subtitle="Upload, validate, preview, and ingest wildlife CSV datasets into the active storage layer (Demo Store or Apache HBase)."
        objectPosition="68% 35%"
        scrollTargetId="data-management-section"
        actions={
          <>
            <a
              href={api.getSampleCsvUrl()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#FACC15] px-4 py-2.5 text-xs font-bold text-[#1F2937] shadow-sm hover:bg-[#EAB308]"
            >
              <Download className="h-4 w-4" />
              Download Sample CSV (192 rows)
            </a>
            {systemStatus?.active_mode === 'demo' && (
              <button
                onClick={handleResetDemo}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-sm hover:border-[#FACC15] hover:bg-white/15"
              >
                <RotateCcw className="h-4 w-4 text-[#FACC15]" />
                Reset Demo Dataset
              </button>
            )}
          </>
        }
      />

      <PageBackdropTexture imageSrc="/assets/wildlife/sloth-bear.webp" objectPosition="68% 35%">
        <div id="data-management-section" className="scroll-mt-24 space-y-6">
          <DemoDisclaimer text="The included sample CSV contains synthetic wildlife conservation observations across 9 species and 6 regions for academic Big Data demonstration." />

          <SuccessBanner message={successMsg} />
          {error && <ErrorBanner message={error} />}

          {/* Premium Drag-and-Drop Upload Area */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const dropped = e.dataTransfer.files?.[0];
              if (dropped) {
                setSelectedFile(dropped);
                setValidationResult(null);
              }
            }}
            className={`rounded-2xl border-2 border-dashed p-6 shadow-sm backdrop-blur-sm transition-colors ${
              dragActive
                ? 'border-[#FACC15] bg-[#FEF9C3]/80'
                : 'border-yellow-300/90 bg-gradient-to-r from-white/90 via-[#FFFBEB]/85 to-[#FEF9C3]/65'
            }`}
          >
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1.5">
                <h2 className="flex items-center gap-2 text-base font-bold text-[#1F2937]">
                  <FolderUp className="h-5 w-5 text-amber-500" />
                  Drag &amp; Drop or Select Wildlife CSV Dataset
                </h2>
                <p className="max-w-xl text-xs leading-relaxed text-[#6B7280]">
                  Required columns:{' '}
                  <code className="font-mono text-[#1F2937]">
                    animal_id, species, scientific_name, region, location, latitude, longitude,
                    observation_date, population_count, conservation_status, activity_type
                  </code>
                </p>
                {selectedFile && (
                  <p className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF9C3] px-3 py-1 text-[11px] font-semibold text-[#1F2937]">
                    <FileSpreadsheet className="h-3.5 w-3.5 text-amber-700" />
                    Selected: {selectedFile.name}
                  </p>
                )}
              </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="file"
              accept=".csv"
              onChange={(e) => {
                setSelectedFile(e.target.files?.[0] || null);
                setValidationResult(null);
              }}
              className="block rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-[#1F2937] file:mr-3 file:rounded-lg file:border-0 file:bg-[#FEF9C3] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-[#1F2937]"
            />
            <button
              onClick={() => handleRunUpload(true)}
              disabled={loading || !selectedFile}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#1F2937] shadow-sm hover:bg-[#FFFBEB] disabled:opacity-40"
            >
              <FileSpreadsheet className="h-4 w-4 text-amber-600" />
              Validate &amp; Preview
            </button>
            <button
              onClick={() => handleRunUpload(false)}
              disabled={loading || !selectedFile}
              className="inline-flex items-center gap-2 rounded-xl bg-[#FACC15] px-4 py-2.5 text-xs font-bold text-[#1F2937] shadow-sm hover:bg-[#EAB308] disabled:opacity-40"
            >
              <Upload className="h-4 w-4" />
              Import Valid Records
            </button>
          </div>
        </div>
      </div>

      {/* Validation Metrics */}
      {validationResult && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <KpiCard title="Total Rows Parsed" value={validationResult.total_rows} icon={FileSpreadsheet} />
            <KpiCard
              title="Valid Records"
              value={validationResult.valid_count}
              subtitle="Passed schema checks"
              icon={CheckCircle2}
            />
            <KpiCard
              title="Imported Records"
              value={validationResult.imported_count}
              subtitle={validationResult.dry_run ? 'Preview mode only' : 'Written to storage'}
              icon={Upload}
            />
            <KpiCard
              title="Duplicates Found"
              value={validationResult.duplicate_count}
              subtitle="Skipped duplicates"
              icon={AlertTriangle}
            />
            <KpiCard
              title="Rejected Records"
              value={validationResult.rejected_count}
              subtitle={`${validationResult.missing_value_rows} missing values`}
              icon={AlertTriangle}
            />
          </div>

          {/* Preview Table */}
          <div className="overflow-hidden rounded-2xl border border-gray-200/90 bg-white/95 shadow-lg backdrop-blur-md">
            <div className="border-b border-yellow-200/70 bg-[#FFFBEB]/75 px-5 py-4">
              <h3 className="font-serif text-lg font-semibold text-[#1F2937]">
                Dataset Preview (First {validationResult.preview_rows?.length || 0} rows)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-yellow-200/80 bg-[#FFFBEB] text-[10px] uppercase tracking-wider text-[#6B7280]">
                    <th className="px-3.5 py-3 font-bold">Validation</th>
                    <th className="px-3.5 py-3 font-bold">Animal ID</th>
                    <th className="px-3.5 py-3 font-bold">Species</th>
                    <th className="px-3.5 py-3 font-bold">Region</th>
                    <th className="px-3.5 py-3 font-bold">Date</th>
                    <th className="px-3.5 py-3 font-bold">Count</th>
                    <th className="px-3.5 py-3 font-bold">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {(validationResult.preview_rows || []).map((row, i) => (
                    <tr key={i} className="transition-colors hover:bg-[#FFFBEB]/85">
                      <td className="px-3.5 py-2.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            row._validation === 'valid'
                              ? 'bg-emerald-50 text-emerald-700'
                              : row._validation === 'duplicate'
                              ? 'bg-[#FEF9C3] text-amber-800'
                              : 'bg-orange-50 text-orange-700'
                          }`}
                        >
                          {row._validation}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 font-mono">{row.animal_id || '—'}</td>
                      <td className="px-3.5 py-2.5 font-medium">{row.species || '—'}</td>
                      <td className="px-3.5 py-2.5">{row.region || '—'}</td>
                      <td className="px-3.5 py-2.5">{row.observation_date || '—'}</td>
                      <td className="px-3.5 py-2.5">{row.population_count || '—'}</td>
                      <td className="px-3.5 py-2.5 text-[#6B7280]">{row._reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Rejected Records Details */}
          {validationResult.rejected_records?.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-orange-200/90 bg-white/95 shadow-sm backdrop-blur-sm">
              <div className="border-b border-orange-100 bg-orange-50/70 px-5 py-3.5">
                <h3 className="text-sm font-bold text-orange-900">
                  Rejected Records ({validationResult.rejected_count})
                </h3>
              </div>
              <div className="divide-y divide-gray-100">
                {validationResult.rejected_records.map((rej, idx) => (
                  <div key={idx} className="flex flex-col gap-1 px-5 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
                    <span className="font-mono font-semibold text-[#1F2937]">
                      CSV Row #{rej.row_number}
                    </span>
                    <span className="text-orange-700">{rej.reason}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
        </div>
      </PageBackdropTexture>
    </div>
  );
}
