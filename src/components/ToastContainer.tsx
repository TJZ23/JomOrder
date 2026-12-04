import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import type { ToastMessage } from '../types/jomorder';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  const visibleToasts = toasts.slice(-3);

  return (
    <div
      className="fixed top-4 right-4 z-[60] flex flex-col gap-2 w-72 sm:w-80 pointer-events-none"
      aria-live="polite"
    >
      {visibleToasts.map((toast) => {
        const tone =
          toast.type === 'error'
            ? 'bg-rose-50/70 dark:bg-rose-950/70 backdrop-blur-md border-rose-300/80 dark:border-rose-700/80 text-rose-950 dark:text-rose-100'
            : toast.type === 'warning'
              ? 'bg-amber-50/70 dark:bg-amber-950/70 backdrop-blur-md border-amber-300/80 dark:border-amber-600/80 text-amber-950 dark:text-amber-100'
              : toast.type === 'info'
                ? 'bg-emerald-50/70 dark:bg-emerald-950/70 backdrop-blur-md border-emerald-300/80 dark:border-emerald-700/80 text-emerald-950 dark:text-emerald-100'
                : 'bg-white/70 dark:bg-slate-900/70 backdrop-blur-md border-emerald-300/80 dark:border-emerald-700/80 text-emerald-950 dark:text-emerald-100';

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
          <button
            key={toast.id}
            type="button"
            onClick={() => onDismiss(toast.id)}
            className={`pointer-events-auto w-full text-left flex items-start gap-3 px-4 py-3 rounded-2xl border shadow-xl transition-all duration-300 ease-out cursor-pointer ${
              toast.exiting
                ? 'opacity-0 translate-x-4 scale-95'
                : 'opacity-100 translate-x-0 scale-100 slide-left-enter'
            } ${tone}`}
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconColor}`} aria-hidden="true" />
            <span className="text-sm font-medium flex-1 leading-snug">{toast.text}</span>
          </button>
        );
      })}
    </div>
  );
}
