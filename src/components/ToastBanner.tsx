import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastNotice {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  detail?: string;
}

export function ToastBanner({
  toast,
  onDismiss,
}: {
  toast: ToastNotice | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;

  const styles =
    toast.type === 'success'
      ? 'bg-emerald-950/95 text-emerald-50 border-emerald-500/35'
      : toast.type === 'error'
      ? 'bg-rose-950/95 text-rose-50 border-rose-500/40'
      : 'bg-slate-900/95 text-slate-50 border-indigo-400/35';

  const Icon =
    toast.type === 'success'
      ? CheckCircle2
      : toast.type === 'error'
      ? AlertTriangle
      : Info;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-50 max-w-md w-[calc(100vw-2.5rem)] sm:w-auto rounded-2xl border px-4 py-3.5 shadow-2xl backdrop-blur-md flex items-start gap-3 transition-all duration-200 ${styles}`}
    >
      <Icon className="w-5 h-5 shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium leading-snug">{toast.title}</p>
        {toast.detail && (
          <p className="text-xs opacity-85 mt-1 leading-relaxed">{toast.detail}</p>
        )}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="p-1 rounded-lg hover:bg-white/10 transition-colors shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
