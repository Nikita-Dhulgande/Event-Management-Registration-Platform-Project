export default function Spinner({ label = 'Loading your workspace' }) {
  return (
    <div className="flex min-h-[45vh] flex-col items-center justify-center gap-3 px-4" role="status" aria-live="polite">
      <span className="relative grid h-12 w-12 place-items-center rounded-2xl bg-indigo-50">
        <span className="h-6 w-6 animate-spin rounded-full border-[2.5px] border-indigo-100 border-t-indigo-600"/>
      </span>
      <span className="text-xs font-medium text-slate-500">{label}</span>
    </div>
  )
}
