import React from 'react';
import { AlertTriangle, CheckCircle2, Info, Loader2 } from 'lucide-react';

export function PageHeader({ title, subtitle, actions, badge }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="font-serif text-2xl font-semibold tracking-tight text-[#1F2937] sm:text-3xl">{title}</h1>
          {badge}
        </div>
        {subtitle && <p className="mt-1 text-sm text-[#6B7280]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function KpiCard({ title, value, subtitle, icon: Icon, trend }) {
  return (
    <div className="rounded-2xl border border-gray-200/85 bg-white/95 p-5 shadow-md backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FACC15] hover:bg-white hover:shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">{title}</p>
          <p className="mt-2 font-serif text-3xl font-bold leading-none text-[#1F2937]">{value}</p>
          {subtitle && <p className="mt-2 text-xs text-[#6B7280]">{subtitle}</p>}
        </div>
        {Icon && (
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#FEF9C3] to-[#FACC15]/35 text-[#1F2937] ring-1 ring-[#FACC15]/50">
            <Icon className="h-5 w-5 text-amber-700" />
          </div>
        )}
      </div>
      {trend && (
        <div className="mt-3 border-t border-gray-100 pt-2.5 text-xs font-medium text-[#6B7280]">
          {trend}
        </div>
      )}
    </div>
  );
}

export function StatusBadge({ status }) {
  const styles = {
    'Critically Endangered': 'bg-orange-100/90 text-orange-900 border-orange-200',
    Endangered: 'bg-amber-100/90 text-amber-900 border-amber-300',
    Vulnerable: 'bg-[#FEF9C3] text-yellow-900 border-yellow-300',
    'Near Threatened': 'bg-yellow-50 text-yellow-800 border-yellow-200',
    'Least Concern': 'bg-emerald-50/90 text-emerald-800 border-emerald-200',
  };
  const cls = styles[status] || 'bg-gray-100 text-gray-700 border-gray-200';
  return (
    <span className={`inline-flex whitespace-nowrap items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cls}`}>
      {status}
    </span>
  );
}

export function LoadingState({ message = 'Loading analytics from backend...' }) {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-8 pt-24 sm:px-6 lg:px-8">
      <div className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
        <Loader2 className="h-8 w-8 animate-spin text-[#FACC15]" />
        <p className="mt-3 text-sm font-medium text-[#6B7280]">{message}</p>
      </div>
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  return (
    <div className="mb-5 flex flex-col gap-3 rounded-xl border border-orange-200 bg-orange-50 p-4 text-orange-900 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-orange-600" />
        <div>
          <p className="text-sm font-semibold">Data Source Notice</p>
          <p className="text-xs text-orange-800">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="shrink-0 rounded-lg bg-[#FACC15] px-3.5 py-1.5 text-xs font-semibold text-[#1F2937] shadow-sm hover:bg-[#EAB308]"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function DemoDisclaimer({ text }) {
  return (
    <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-yellow-200/90 bg-[#FFFBEB]/90 px-4 py-3 text-xs text-[#1F2937] shadow-sm backdrop-blur-sm">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
      <span>{text}</span>
    </div>
  );
}

export function SuccessBanner({ message }) {
  if (!message) return null;
  return (
    <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
      <span>{message}</span>
    </div>
  );
}
