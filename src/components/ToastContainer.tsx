import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastMessage } from '../types/jomorder';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  const visibleToasts = toasts.slice(-2);

  return (
    <div
      className="fixed top-4 left-4 right-4 sm:right-auto z-[60] flex flex-col gap-2 sm:max-w-sm sm:w-full pointer-events-none"
      aria-live="polite"
    >
      {visibleToasts.map((toast) => {
        const tone =
          toast.type === 'error'
            ? 'bg-white/50 dark:bg-slate-900/50 backdrop-blur-md border-rose-300/80 dark:border-rose-700/80 text-rose-950 dark:text-rose-100 shadow-rose-900/10'
            : toast.type === 'warning'
              ? 'bg-amber-50/50 dark:bg-slate-900/50 backdrop-blur-md border-amber-300/80 dark:border-amber-600/80 text-amber-950 dark:text-amber-100 shadow-amber-900/10'
              : toast.type === 'info'
                ? 'bg-emerald-50/50 dark:bg-emerald-950/50 backdrop-blur-md border-emerald-300/80 dark:border-emerald-700/80 text-emerald-950 dark:text-emerald-100 shadow-emerald-950/15'
                : 'bg-white/50 dark:bg-slate-900/50 backdrop-blur-md border-emerald-300/80 dark:border-emerald-700/80 text-emerald-950 dark:text-emerald-100 shadow-emerald-900/10';

        const Icon =
          toast.type === 'error'
            ? AlertCircle
            : toast.type === 'warning'
              ? AlertTriangle
              : toast.type === 'info'
                ? Info
                : CheckCircle2;

        const iconColor =
          toast.type === 'error'
            ? 'text-rose-600 dark:text-rose-400'
            : toast.type === 'warning'
              ? 'text-amber-600 dark:text-amber-400'
              : toast.type === 'info'
                ? 'text-emerald-600 dark:text-emerald-300'
                : 'text-emerald-600 dark:text-emerald-400';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl border shadow-xl transition-all duration-300 ease-out ${
              toast.exiting
                ? 'opacity-0 -translate-y-2 scale-95'
                : 'opacity-100 translate-y-0 scale-100'
            } ${tone}`}
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconColor}`} aria-hidden="true" />
            <p className="text-sm font-medium flex-1 leading-snug">{toast.text}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className={`p-0.5 rounded-md transition-colors ${
                toast.type === 'info'
                  ? 'text-slate-500 hover:text-slate-800 dark:text-emerald-300 dark:hover:text-white'
                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-white'
              }`}
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
