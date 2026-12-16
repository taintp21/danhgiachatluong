import type { ReactNode } from 'react';
import type { RouteId } from '../types/emulation';

interface SkeletonBlockProps {
  className?: string;
}

export function SkeletonBlock({ className = '' }: SkeletonBlockProps) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-lg bg-surface-container skeleton-shimmer ${className}`}
    />
  );
}

function Panel({ children, className = 'p-4 sm:p-5' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`min-w-0 bg-surface-container-lowest border border-outline-variant rounded-xl ${className}`}>
      {children}
    </div>
  );
}

function MetricCard({ compact = false }: { compact?: boolean }) {
  return (
    <Panel className={compact ? 'p-4 flex flex-col gap-3' : 'p-5 flex flex-col justify-between gap-3'}>
      <div className="flex items-center justify-between gap-3">
        <SkeletonBlock className="h-3.5 w-28 max-w-[65%]" />
        <SkeletonBlock className="h-9 w-9 rounded-lg shrink-0" />
      </div>
      <SkeletonBlock className={compact ? 'h-7 w-20' : 'h-9 w-24'} />
      <SkeletonBlock className="h-3.5 w-36 max-w-full" />
    </Panel>
  );
}

function MetricGrid({ count = 4, className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4' }: { count?: number; className?: string }) {
  return <div className={className}>{Array.from({ length: count }, (_, i) => <MetricCard key={i} />)}</div>;
}

function Toolbar({ fields = 3, action = true }: { fields?: number; action?: boolean }) {
  return (
    <Panel>
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-end justify-between gap-3.5">
        <div className="flex flex-1 flex-col sm:flex-row sm:flex-wrap gap-3 min-w-0">
          {Array.from({ length: fields }, (_, i) => (
            <div key={i} className={fields === 1 ? 'w-full sm:w-64' : 'flex-1 min-w-[140px] max-w-full'}>
              <SkeletonBlock className="h-3.5 w-20 mb-2" />
              <SkeletonBlock className="h-10 w-full" />
            </div>
          ))}
        </div>
        {action && <SkeletonBlock className="h-10 w-32 shrink-0" />}
      </div>
    </Panel>
  );
}

function DataTable({ rows = 6, columns = 6, toolbar = false }: { rows?: number; columns?: number; toolbar?: boolean }) {
  return (
    <Panel className="p-0 overflow-hidden">
      {toolbar && (
        <div className="p-4 sm:p-5 border-b border-outline-variant flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-3">
            <SkeletonBlock className="h-9 w-48" />
            <SkeletonBlock className="h-9 w-32" />
          </div>
          <SkeletonBlock className="h-9 w-28" />
        </div>
      )}
      <div className="overflow-hidden">
        <div className="grid gap-4 px-4 sm:px-5 py-3 bg-surface-container-low/60 border-b border-outline-variant" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {Array.from({ length: columns }, (_, i) => <SkeletonBlock key={i} className="h-4 w-full max-w-28" />)}
        </div>
        <div className="divide-y divide-outline-variant">
          {Array.from({ length: rows }, (_, row) => (
            <div key={row} className="grid gap-4 items-center px-4 sm:px-5 py-4" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
              {Array.from({ length: columns }, (_, col) => (
                <SkeletonBlock key={col} className={col === 0 ? 'h-4 w-4/5' : col === columns - 1 ? 'h-4 w-2/3 ml-auto' : 'h-4 w-full max-w-32'} />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="px-4 sm:px-5 py-3 border-t border-outline-variant flex justify-between items-center">
        <SkeletonBlock className="h-3.5 w-32" />
        <div className="flex gap-2"><SkeletonBlock className="h-8 w-8" /><SkeletonBlock className="h-8 w-8" /><SkeletonBlock className="h-8 w-8" /></div>
      </div>
    </Panel>
  );
}

function FormFields({ count = 6, columns = 2 }: { count?: number; columns?: number }) {
  return (
    <div className={`grid grid-cols-1 ${columns === 3 ? 'sm:grid-cols-2 xl:grid-cols-3' : 'sm:grid-cols-2'} gap-4`}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={i === count - 1 && count % columns !== 0 ? 'sm:col-span-2' : ''}>
          <SkeletonBlock className="h-3.5 w-28 mb-2" />
          <SkeletonBlock className="h-10 w-full" />
        </div>
      ))}
    </div>
  );
}

function FormPanel({ count = 6, columns = 2 }: { count?: number; columns?: number }) {
  return (
    <Panel className="p-5 sm:p-6 flex flex-col gap-5">
      <FormFields count={count} columns={columns} />
      <div>
        <SkeletonBlock className="h-3.5 w-32 mb-2" />
        <SkeletonBlock className="h-24 w-full" />
      </div>
      <div className="flex justify-end gap-3 pt-2 border-t border-outline-variant">
        <SkeletonBlock className="h-10 w-24" />
        <SkeletonBlock className="h-10 w-32" />
      </div>
    </Panel>
  );
}

function IdentityPanel() {
  return (
    <Panel className="p-5 sm:p-6 flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <SkeletonBlock className="h-14 w-14 rounded-2xl shrink-0" />
        <div className="flex-1 space-y-2"><SkeletonBlock className="h-5 w-56 max-w-full" /><SkeletonBlock className="h-4 w-72 max-w-full" /></div>
        <SkeletonBlock className="h-10 w-36" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-outline-variant">
        <SkeletonBlock className="h-12 w-full" /><SkeletonBlock className="h-12 w-full" /><SkeletonBlock className="h-12 w-full" />
      </div>
    </Panel>
  );
}

function DetailLayout() {
  return (
    <div className="flex flex-col gap-6">
      <IdentityPanel />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7"><DataTable rows={5} columns={5} /></div>
        <div className="lg:col-span-5"><Panel className="p-5 flex flex-col gap-4"><SkeletonBlock className="h-5 w-48" />{Array.from({ length: 4 }, (_, i) => <div key={i} className="flex justify-between gap-4 py-2 border-b border-outline-variant"><SkeletonBlock className="h-4 w-2/3" /><SkeletonBlock className="h-4 w-16" /></div>)}</Panel></div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6"><Panel className="p-5 space-y-4"><SkeletonBlock className="h-5 w-48" /><SkeletonBlock className="h-24 w-full" /></Panel><Panel className="p-5 space-y-4"><SkeletonBlock className="h-5 w-48" /><SkeletonBlock className="h-24 w-full" /></Panel></div>
    </div>
  );
}

function ProfileLayout() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <Panel className="lg:col-span-4 p-5 sm:p-6 flex flex-col items-center gap-4">
        <SkeletonBlock className="h-28 w-28 rounded-2xl" /><SkeletonBlock className="h-5 w-40" /><SkeletonBlock className="h-4 w-28" /><SkeletonBlock className="h-9 w-36" />
        <div className="w-full space-y-3 pt-4 border-t border-outline-variant"><SkeletonBlock className="h-4 w-full" /><SkeletonBlock className="h-4 w-4/5" /></div>
      </Panel>
      <div className="lg:col-span-8"><FormPanel count={7} /></div>
    </div>
  );
}

function ScoringLayout() {
  return (
    <>
      <Panel className="p-4 sm:p-5 flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3"><div><SkeletonBlock className="h-3.5 w-24 mb-2" /><SkeletonBlock className="h-10 w-full" /></div><div className="sm:col-span-2"><SkeletonBlock className="h-3.5 w-28 mb-2" /><SkeletonBlock className="h-10 w-full" /></div></div>
        <div className="flex flex-wrap gap-3"><SkeletonBlock className="h-9 w-32" /><SkeletonBlock className="h-9 w-28" /><SkeletonBlock className="h-9 w-36" /></div>
      </Panel>
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 flex flex-col gap-6">
          <Panel className="p-0 overflow-hidden"><div className="p-5 border-b border-outline-variant"><SkeletonBlock className="h-5 w-56" /><SkeletonBlock className="h-4 w-72 max-w-full mt-2" /></div>{Array.from({ length: 7 }, (_, i) => <div key={i} className="px-5 py-4 border-b border-outline-variant flex items-center justify-between gap-4"><div className="flex-1 space-y-2"><SkeletonBlock className="h-4 w-3/4" /><SkeletonBlock className="h-3 w-1/2" /></div><SkeletonBlock className="h-10 w-24 shrink-0" /></div>)}</Panel>
          <Panel className="p-5 space-y-4"><SkeletonBlock className="h-5 w-52" /><div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{Array.from({ length: 6 }, (_, i) => <SkeletonBlock key={i} className="h-12 w-full" />)}</div></Panel>
          <Panel className="p-5 space-y-4"><SkeletonBlock className="h-5 w-48" /><SkeletonBlock className="h-24 w-full" /></Panel>
        </div>
        <div className="xl:col-span-5"><Panel className="p-5 flex flex-col gap-5"><SkeletonBlock className="h-5 w-48" /><SkeletonBlock className="h-28 w-full" /><div className="space-y-3">{Array.from({ length: 5 }, (_, i) => <div key={i} className="flex justify-between"><SkeletonBlock className="h-4 w-2/3" /><SkeletonBlock className="h-4 w-12" /></div>)}</div><SkeletonBlock className="h-11 w-full" /></Panel></div>
      </div>
    </>
  );
}

export function PageSkeleton({ route }: { route: RouteId }) {
  let content: React.ReactNode;

  switch (route) {
    case 'dashboard':
      content = <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 items-stretch">{Array.from({ length: 5 }, (_, i) => <Panel key={i} className="p-4 sm:p-5 min-h-[190px] flex flex-col justify-between"><div className="flex justify-between"><SkeletonBlock className="h-9 w-9" /><SkeletonBlock className="h-4 w-4" /></div><div className="space-y-2"><SkeletonBlock className="h-4 w-40 max-w-full" /><SkeletonBlock className="h-3.5 w-full" /><SkeletonBlock className="h-3.5 w-4/5" /></div><SkeletonBlock className="h-3.5 w-36 max-w-full" /></Panel>)}</div>;
      break;
    case 'personnel':
      content = <><MetricGrid count={3} className="grid grid-cols-1 sm:grid-cols-3 gap-4" /><Toolbar fields={3} /><DataTable rows={7} columns={8} /></>;
      break;
    case 'subjects':
      content = <><Toolbar fields={4} /><DataTable rows={7} columns={7} /></>;
      break;
    case 'scoring':
      content = <ScoringLayout />;
      break;
    case 'classification':
      content = <><Toolbar fields={3} /><MetricGrid count={6} className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3.5" /><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">{Array.from({ length: 4 }, (_, i) => <MetricCard key={i} compact />)}</div><DataTable rows={7} columns={8} /></>;
      break;
    case 'criteria':
      content = <><MetricGrid count={4} /><Toolbar fields={3} /><DataTable rows={7} columns={6} /><Panel className="p-5 space-y-4"><SkeletonBlock className="h-5 w-56" /><SkeletonBlock className="h-28 w-full" /></Panel></>;
      break;
    case 'users':
      content = <><Toolbar fields={2} /><DataTable rows={6} columns={6} /></>;
      break;
    case 'history':
    case 'system-log':
      content = <><Toolbar fields={4} action={false} /><DataTable rows={8} columns={route === 'history' ? 7 : 6} /></>;
      break;
    case 'report':
      content = <><Panel className="px-5 py-3.5 flex flex-wrap justify-between gap-3"><SkeletonBlock className="h-5 w-56" /><SkeletonBlock className="h-9 w-36" /></Panel><div className="grid grid-cols-1 lg:grid-cols-2 gap-6"><Panel className="p-5 space-y-4"><SkeletonBlock className="h-5 w-48" /><SkeletonBlock className="h-56 w-full" /></Panel><Panel className="p-0 overflow-hidden"><SkeletonBlock className="h-5 w-48 m-5" /><DataTable rows={4} columns={3} /></Panel></div><DataTable rows={7} columns={6} /></>;
      break;
    case 'personnel-detail':
    case 'subject-detail':
      content = <DetailLayout />;
      break;
    case 'profile':
      content = <ProfileLayout />;
      break;
    case 'personnel-form':
      content = <FormPanel count={10} columns={2} />;
      break;
    case 'user-form':
      content = <FormPanel count={8} columns={2} />;
      break;
    case 'criterion-form':
      content = <FormPanel count={7} columns={3} />;
      break;
    case 'settings':
    case 'thresholds':
      content = <div className="max-w-4xl mx-auto w-full flex flex-col gap-6"><Panel className="p-5 space-y-4"><SkeletonBlock className="h-5 w-56" /><div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><SkeletonBlock className="h-10 w-full" /><SkeletonBlock className="h-10 w-full" /><SkeletonBlock className="h-10 w-full" /><SkeletonBlock className="h-10 w-full" /></div></Panel><FormPanel count={6} /></div>;
      break;
    default:
      content = <DataTable rows={6} columns={6} />;
  }

  return <div className="w-full flex flex-col gap-6" aria-busy="true" aria-label="Đang tải dữ liệu">{content}</div>;
}
