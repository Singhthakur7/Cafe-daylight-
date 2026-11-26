import { CheckCircle2, Info, AlertTriangle, XCircle } from 'lucide-react';
import { ToastMessage } from '../types';

interface ToastContainerProps {
  toasts: ToastMessage[];
}

export function ToastContainer({ toasts }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-24 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[398px] z-[70] flex flex-col gap-2 pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const iconMap = {
          success: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />,
          info: <Info className="w-4 h-4 text-sky-400 shrink-0" />,
          warning: <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />,
          error: <XCircle className="w-4 h-4 text-rose-400 shrink-0" />,
        };
        const icon = iconMap[toast.tone ?? 'success'];

        return (
          <div
            key={toast.id}
            className="bg-slate-900/95 text-white text-xs font-medium px-3.5 py-2.5 rounded-xl shadow-xl border border-white/10 flex items-center gap-2.5 backdrop-blur-md transition-all"
          >
            {icon}
            <span className="leading-snug">{toast.text}</span>
          </div>
        );
      })}
    </div>
  );
}
