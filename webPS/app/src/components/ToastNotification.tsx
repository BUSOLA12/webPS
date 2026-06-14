import { useAppStore } from '@/stores/useAppStore';
import { COLORS } from '@/utils/constants';
import { CheckCircle, AlertCircle, Info } from 'lucide-react';

export default function ToastNotification() {
  const { toasts } = useAppStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-8 left-4 z-[9999] flex flex-col gap-2">
      {toasts.map((toast, idx) => (
        <div
          key={toast.id}
          className="flex items-center gap-2 px-3 py-2"
          style={{
            backgroundColor: COLORS.graphite,
            border: `1px solid ${COLORS.iron}`,
            borderRadius: 4,
            boxShadow: '0 4px 16px rgba(0,0,0,0.5)',
            minWidth: 200,
            animation: `toastIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)`,
            animationDelay: `${idx * 0.05}s`,
            animationFillMode: 'backwards',
          }}
        >
          {toast.type === 'success' && <CheckCircle size={14} color={COLORS.successGreen} />}
          {toast.type === 'error' && <AlertCircle size={14} color={COLORS.errorRed} />}
          {toast.type === 'info' && <Info size={14} color={COLORS.selectionBlue} />}
          <span
            className="text-xs"
            style={{ color: COLORS.mutedSilver, fontFamily: 'Inter, sans-serif' }}
          >
            {toast.message}
          </span>
        </div>
      ))}

      <style>{`
        @keyframes toastIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
