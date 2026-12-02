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
      className="fixed top-3 right-4 left-4 sm:left-auto z-50 flex flex-col gap-2 sm:max-w-sm sm:w-full pointer-events-none"
      aria-live="polite"
    >
      {visibleToasts.map((toast) => {
        const tone =
          toast.type === 'error'
            ? 'bg-white border-rose-300 text-rose-950 shadow-rose-900/10'
            : toast.type === 'warning'
              ? 'bg-amber-50 border-amber-300 text-amber-950 shadow-amber-900/10'
              : toast.type === 'info'
                ? 'bg-emerald-950 border-emerald-700 text-white shadow-emerald-950/20'
                : 'bg-white border-emerald-300 text-emerald-950 shadow-emerald-900/10';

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
            ? 'text-rose-600'
            : toast.type === 'warning'
              ? 'text-amber-600'
              : toast.type === 'info'
                ? 'text-emerald-300'
                : 'text-emerald-600';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl border shadow-xl transition-all duration-200 animate-in fade-in slide-in-from-top-2 ${tone}`}
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconColor}`} aria-hidden="true" />
            <p className="text-sm font-medium flex-1 leading-snug">{toast.text}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className={`p-0.5 rounded-md transition-colors ${
                toast.type === 'info'
                  ? 'text-emerald-300 hover:text-white'
                  : 'text-slate-400 hover:text-slate-700'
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
