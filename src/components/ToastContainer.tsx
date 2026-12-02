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
      className="fixed bottom-20 md:bottom-5 right-4 left-4 sm:left-auto z-50 flex flex-col gap-2 sm:max-w-sm sm:w-full pointer-events-none"
      aria-live="polite"
    >
      {visibleToasts.map((toast) => {
        const tone =
          toast.type === 'error'
            ? 'bg-white dark:bg-slate-900 border-rose-300 dark:border-rose-700 text-rose-950 dark:text-rose-100 shadow-rose-900/10'
            : toast.type === 'warning'
              ? 'bg-amber-50 dark:bg-slate-900 border-amber-300 dark:border-amber-600 text-amber-950 dark:text-amber-100 shadow-amber-900/10'
              : toast.type === 'info'
                ? 'bg-emerald-950 border-emerald-700 text-white shadow-emerald-950/20'
                : 'bg-white dark:bg-slate-900 border-emerald-300 dark:border-emerald-700 text-emerald-950 dark:text-emerald-100 shadow-emerald-900/10';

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
                ? 'text-emerald-300'
                : 'text-emerald-600 dark:text-emerald-400';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl border shadow-xl transition-all duration-200 ${tone}`}
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconColor}`} aria-hidden="true" />
            <p className="text-sm font-medium flex-1 leading-snug">{toast.text}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className={`p-0.5 rounded-md transition-colors ${
                toast.type === 'info'
                  ? 'text-emerald-300 hover:text-white'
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
