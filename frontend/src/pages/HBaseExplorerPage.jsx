import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Layers,
  Loader2,
  Play,
  RefreshCw,
  Server,
  TableProperties,
} from 'lucide-react';
import { api } from '../api/client';
import { ErrorBanner, LoadingState, SuccessBanner } from '../components/Common';
import CinematicHero from '../components/wildlife/CinematicHero';
import PageBackdropTexture from '../components/wildlife/PageBackdropTexture';

export default function HBaseExplorerPage({ systemStatus, onRefreshStatus }) {
  const [tablesData, setTablesData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [initializing, setInitializing] = useState(false);
  const [initReport, setInitReport] = useState(null);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');

  const [hostInput, setHostInput] = useState('localhost');
  const [portInput, setPortInput] = useState('9090');
  const [selectedRow, setSelectedRow] = useState(null);

  const loadTables = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getHBaseTables();
      setTablesData(res);
      if (res.connection?.host) setHostInput(res.connection.host);
      if (res.connection?.port) setPortInput(String(res.connection.port));
      const tables = res.tables || [];
      if (!res.connected || tables.length === 0) {
        setSelectedRow(null);
      } else {
        const stillExists =
          selectedRow &&
          tables.some(
            (t) =>
              t.name === selectedRow.table &&
              (t.sample_rows || []).some((r) => r.row_key === selectedRow.row_key),
          );
        if (!stillExists) {
          const firstWithRows = tables.find((t) => (t.sample_rows || []).length > 0);
          setSelectedRow(
            firstWithRows
              ? { table: firstWithRows.name, ...firstWithRows.sample_rows[0] }
              : null,
          );
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTables();
  }, [systemStatus?.active_mode]);

  const handleModeSwitch = async (targetMode) => {
    setBusy(true);
    setError(null);
    setSuccessMsg('');
    try {
      const res = await api.switchMode({
        mode: targetMode,
        hbase_host: hostInput,
        hbase_thrift_port: Number(portInput) || 9090,
      });
      if (!res.switched) {
        setError(res.message);
      } else {
        setSuccessMsg(res.message);
      }
      await onRefreshStatus();
      await loadTables();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleInitTables = async () => {
    setBusy(true);
    setInitializing(true);
    setError(null);
    setSuccessMsg('');
    setInitReport(null);
    try {
      const res = await api.initHBaseTables({
        hbase_host: hostInput.trim() || undefined,
        hbase_thrift_port: Number(portInput) || 9090,
      });
      setInitReport(res);
      if (res.verified) {
        setSuccessMsg(res.message || res.status || 'HBase tables verified.');
      } else {
        setError(res.message || 'Table creation failed verification.');
      }
      await loadTables();
      await onRefreshStatus?.();
    } catch (err) {
      if (err.data) {
        setInitReport(err.data);
      }
      setError(err.message || 'Table creation failed.');
      await loadTables();
      await onRefreshStatus?.();
    } finally {
      setInitializing(false);
      setBusy(false);
    }
  };

  const handleSeedHBase = async () => {
    setBusy(true);
    setError(null);
    setSuccessMsg('');
    try {
      const res = await api.seedHBase();
      setSuccessMsg(`Seeded ${res.seeded_records} wildlife records into Apache HBase.`);
      await loadTables();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading && !tablesData) {
    return <LoadingState message="Probing Apache HBase Thrift interface..." />;
  }

  const conn = tablesData?.connection || {};
  const isConnected = Boolean(tablesData?.connected);

  return (
    <div>
      <CinematicHero
        imageSrc="/assets/wildlife/gaur.webp"
        imageAlt="Close-up portrait of an Indian Gaur"
        speciesLabel="Indian Gaur"
        scientificName="Bos gaurus"
        eyebrow="DISTRIBUTED NOSQL STORAGE"
        title="Powering Conservation Through Big Data"
        subtitle="Inspect Thrift connection status, Apache HBase tables, column families, row-key schemas, and live cell values."
        objectPosition="70% 35%"
        scrollTargetId="hbase-explorer-section"
        actions={
          <button
            onClick={() => {
              onRefreshStatus();
              loadTables();
            }}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-[#FACC15] px-4 py-2.5 text-xs font-bold text-[#1F2937] shadow-sm hover:bg-[#EAB308]"
          >
            <RefreshCw className="h-4 w-4" />
            Re-Verify HBase
          </button>
        }
      />

      <PageBackdropTexture imageSrc="/assets/wildlife/gaur.webp" objectPosition="70% 35%">
        <div id="hbase-explorer-section" className="scroll-mt-24 space-y-6">

      <SuccessBanner message={successMsg} />
      {error && <ErrorBanner message={error} />}

      {/* Connection Status & Mode Switcher */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-gray-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#1F2937]">
              <Server className="h-4 w-4 text-amber-500" />
              HBase Thrift Connection Status
            </h2>
            {isConnected ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Verified Connected
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-bold text-orange-800">
                <AlertTriangle className="h-3.5 w-3.5" />
                Not Connected
              </span>
            )}
          </div>

          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-gray-50 p-3">
              <dt className="text-[#6B7280]">Active Data Mode</dt>
              <dd className="mt-1 font-bold uppercase text-[#1F2937]">
                {tablesData?.active_mode || 'demo'}
              </dd>
            </div>
            <div className="rounded-xl bg-gray-50 p-3">
              <dt className="text-[#6B7280]">Thrift Endpoint</dt>
              <dd className="mt-1 font-mono font-bold text-[#1F2937]">
                {conn.host}:{conn.port}
              </dd>
            </div>
            <div className="rounded-xl bg-gray-50 p-3">
              <dt className="text-[#6B7280]">Probe Latency</dt>
              <dd className="mt-1 font-semibold text-[#1F2937]">{conn.latency_ms ?? 0} ms</dd>
            </div>
            <div className="rounded-xl bg-gray-50 p-3">
              <dt className="text-[#6B7280]">Operation Status</dt>
              <dd className="mt-1 truncate font-semibold text-[#1F2937]" title={tablesData?.operation_status}>
                {tablesData?.operation_status || 'N/A'}
              </dd>
            </div>
          </dl>

          {!isConnected && conn.error && (
            <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50/70 p-3 text-xs text-orange-900">
              <p className="font-bold">Thrift Diagnostic Message:</p>
              <p className="mt-1 font-mono text-[11px]">{conn.error}</p>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-gray-200/90 bg-white/90 p-5 shadow-sm backdrop-blur-sm lg:col-span-6">
          <h2 className="mb-1 flex items-center gap-2 text-base font-bold text-[#1F2937]">
            <Database className="h-4 w-4 text-amber-500" />
            Operating Mode & Cluster Controls
          </h2>
          <p className="mb-4 text-xs text-[#6B7280]">
            Configure HBase Thrift host/port and switch operating mode. HBase Mode activates only after a verified Thrift handshake.
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1F2937]">HBASE_HOST</label>
              <input
                value={hostInput}
                onChange={(e) => setHostInput(e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs font-mono focus:border-[#FACC15] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1F2937]">HBASE_THRIFT_PORT</label>
              <input
                value={portInput}
                onChange={(e) => setPortInput(e.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs font-mono focus:border-[#FACC15] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              onClick={() => handleModeSwitch('demo')}
              disabled={busy}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                tablesData?.active_mode === 'demo'
                  ? 'bg-[#FACC15] text-[#1F2937] ring-2 ring-[#FACC15]/40'
                  : 'border border-gray-200 bg-white text-[#1F2937] hover:bg-gray-50'
              }`}
            >
              Use Demo Mode
            </button>
            <button
              onClick={() => handleModeSwitch('hbase')}
              disabled={busy}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                tablesData?.active_mode === 'hbase' && isConnected
                  ? 'bg-emerald-600 text-white'
                  : 'border border-gray-200 bg-[#1F2937] text-white hover:bg-gray-800'
              }`}
            >
              <Play className="h-3.5 w-3.5" />
              Connect HBase Mode
            </button>
            <button
              onClick={handleInitTables}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#1F2937] hover:bg-yellow-50 disabled:opacity-50"
            >
              {initializing && <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-600" />}
              {initializing ? 'Creating tables...' : 'Create Tables'}
            </button>
            <button
              onClick={handleSeedHBase}
              disabled={busy || !isConnected}
              className="rounded-xl border border-yellow-300 bg-[#FEF9C3] px-3.5 py-2 text-xs font-semibold text-[#1F2937] hover:bg-[#FACC15] disabled:opacity-40"
            >
              Seed Sample Data
            </button>
          </div>
          {initializing && (
            <p role="status" className="mt-3 flex items-center gap-2 text-xs font-medium text-amber-800">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-600" />
              Creating tables and verifying Apache HBase column families...
            </p>
          )}
        </div>
      </div>

      {/* Table Creation & Schema Verification Results */}
      {initReport && (
        <div
          className={`rounded-xl border p-5 shadow-sm backdrop-blur-sm ${
            initReport.verified
              ? 'border-emerald-200 bg-emerald-50/75'
              : initReport.schema_mismatch
              ? 'border-amber-300 bg-amber-50/85'
              : 'border-orange-200 bg-orange-50/85'
          }`}
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {initReport.verified ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-orange-600" />
              )}
              <h3 className="text-sm font-bold text-[#1F2937]">
                Table Creation &amp; Schema Verification
              </h3>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                initReport.verified
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-orange-100 text-orange-800'
              }`}
            >
              {initReport.verified ? 'Schema Verified' : 'Action Required'}
            </span>
          </div>
          <p className="mb-3 text-xs font-medium text-[#1F2937]">
            {initReport.message || initReport.detail}
          </p>
          {initReport.tables?.length > 0 && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {initReport.tables.map((t) => (
                <div
                  key={t.table_name}
                  className="rounded-xl border border-gray-200/90 bg-white/95 p-3.5 text-xs shadow-sm"
                >
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-bold text-[#1F2937]">{t.table_name}</span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                          t.status === 'created'
                            ? 'bg-emerald-100 text-emerald-800'
                            : t.status === 'already_exists'
                            ? 'bg-[#FEF9C3] text-amber-900'
                            : 'bg-orange-100 text-orange-800'
                        }`}
                      >
                        {t.status === 'created'
                          ? 'Created'
                          : t.status === 'already_exists'
                          ? 'Already Exists'
                          : t.status === 'schema_mismatch'
                          ? 'Schema Mismatch'
                          : 'Failed'}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                          t.schema_verified
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {t.schema_verified ? 'CFs Verified' : 'Unverified'}
                      </span>
                    </div>
                  </div>
                  <p className="text-[#6B7280]">{t.message}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-[#6B7280]">Actual CFs:</span>
                    {(t.actual_column_families || []).length > 0 ? (
                      t.actual_column_families.map((cf) => (
                        <span
                          key={cf}
                          className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[11px] text-[#1F2937]"
                        >
                          {cf}
                        </span>
                      ))
                    ) : (
                      <span className="text-[11px] italic text-orange-700">None found</span>
                    )}
                  </div>
                  {t.correction_procedure && (
                    <div className="mt-2.5 rounded-lg border border-amber-200 bg-[#FFFBEB] p-2.5 text-[11px] text-amber-950">
                      <span className="font-bold">Safe Correction Procedure: </span>
                      {t.correction_procedure}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Live HBase Tables & Row Inspector (shown when connected) */}
      {isConnected && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            {(tablesData?.tables || []).map((tbl) => (
              <div
                key={tbl.name}
                className="overflow-hidden rounded-2xl border border-gray-200/90 bg-white/95 shadow-lg backdrop-blur-md"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-yellow-200/70 bg-[#FFFBEB]/80 px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <TableProperties className="h-4 w-4 text-amber-600" />
                    <span className="font-mono text-sm font-bold text-[#1F2937]">{tbl.name}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="rounded-md bg-white px-2.5 py-0.5 font-semibold text-[#1F2937] ring-1 ring-gray-200">
                      CFs: {tbl.column_families.join(', ')}
                    </span>
                    <span className="rounded-md bg-[#FACC15] px-2.5 py-0.5 font-bold text-[#1F2937]">
                      {tbl.record_count} rows
                    </span>
                  </div>
                </div>
                <div className="divide-y divide-gray-100">
                  {tbl.sample_rows.length === 0 ? (
                    <p className="px-5 py-4 text-xs text-[#6B7280]">Table is empty.</p>
                  ) : (
                    tbl.sample_rows.map((r) => (
                      <button
                        key={r.row_key}
                        onClick={() => setSelectedRow({ table: tbl.name, ...r })}
                        className={`flex w-full items-center justify-between px-5 py-2.5 text-left text-xs transition-colors hover:bg-[#FFFBEB]/85 ${
                          selectedRow?.row_key === r.row_key
                            ? 'bg-[#FEF9C3]/75 font-semibold ring-1 ring-inset ring-[#FACC15]/70'
                            : ''
                        }`}
                      >
                        <span className="font-mono text-[#1F2937]">{r.row_key}</span>
                        <span className="text-[11px] text-[#6B7280]">
                          {Object.keys(r.columns).length} cells
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-gray-200/90 bg-white/95 p-5 shadow-lg backdrop-blur-md lg:col-span-5">
            <h3 className="mb-1 font-serif text-lg font-semibold text-[#1F2937]">Selected Row Cell Inspector</h3>
            <p className="mb-4 text-xs text-[#6B7280]">
              Click any sample row key on the left to inspect its HBase column family qualifiers
            </p>
            {selectedRow ? (
              <div className="space-y-3 text-xs">
                <div className="rounded-lg bg-[#FEF9C3]/70 p-3">
                  <p className="text-[11px] font-semibold text-[#6B7280]">Row Key ({selectedRow.table})</p>
                  <p className="mt-0.5 break-all font-mono font-bold text-[#1F2937]">
                    {selectedRow.row_key}
                  </p>
                </div>
                <div className="max-h-80 space-y-2 overflow-y-auto">
                  {Object.entries(selectedRow.columns || {}).map(([col, val]) => (
                    <div
                      key={col}
                      className="flex items-center justify-between rounded-lg border border-gray-100 bg-gray-50 px-3 py-2"
                    >
                      <span className="font-mono text-[11px] font-semibold text-amber-800">{col}</span>
                      <span className="font-medium text-[#1F2937]">{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#6B7280]">No row selected.</p>
            )}
          </div>
        </div>
      )}

      {/* HBase Schema Architecture Specification */}
      <div className="rounded-xl border border-gray-200/90 bg-white/90 p-6 shadow-sm backdrop-blur-sm">
        <div className="mb-4 flex items-center gap-2">
          <Layers className="h-5 w-5 text-amber-500" />
          <div>
            <h2 className="text-base font-bold text-[#1F2937]">
              HBase Column-Family & Row-Key Schema Design
            </h2>
            <p className="text-xs text-[#6B7280]">
              Big Data table blueprint used by HappyBase Thrift operations
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {Object.entries(tablesData?.schema_design || {}).map(([tableName, spec]) => (
            <div key={tableName} className="rounded-xl border border-gray-200 bg-gray-50/70 p-4 text-xs">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-sm font-bold text-[#1F2937]">{tableName}</span>
                <span className="rounded-full bg-[#FEF9C3] px-2.5 py-0.5 text-[10px] font-bold text-[#1F2937]">
                  HBase Table
                </span>
              </div>
              <p className="mb-3 text-[#6B7280]">{spec.purpose}</p>
              <div className="mb-3 rounded-lg border border-yellow-200 bg-white px-3 py-2">
                <span className="text-[11px] font-semibold text-[#6B7280]">Row Key Pattern: </span>
                <code className="font-mono font-bold text-amber-800">{spec.row_key_pattern}</code>
              </div>
              <div className="space-y-2">
                {Object.entries(spec.column_families).map(([cf, cols]) => (
                  <div key={cf} className="rounded-lg bg-white p-2.5 ring-1 ring-gray-200">
                    <span className="font-mono font-bold text-[#1F2937]">cf: {cf}</span>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {cols.map((col) => (
                        <span
                          key={col}
                          className="rounded-md bg-gray-100 px-2 py-0.5 font-mono text-[11px] text-[#1F2937]"
                        >
                          {cf}:{col}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
        </div>
      </PageBackdropTexture>
    </div>
  );
}
