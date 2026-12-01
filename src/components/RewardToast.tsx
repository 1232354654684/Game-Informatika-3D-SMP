import { AnimatePresence, motion } from 'motion/react';
import { Award, Sparkles } from 'lucide-react';

export interface RewardNotification {
  id: number;
  title: string;
  subtitle: string;
  isLevelUp?: boolean;
}

interface RewardToastProps {
  notification: RewardNotification | null;
}

export function RewardToast({ notification }: RewardToastProps) {
  return (
    <div className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-4">
      <AnimatePresence>
        {notification && (
          <motion.div
            key={notification.id}
            initial={{ opacity: 0, y: -14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className={`rounded-2xl border-2 px-4 py-3 shadow-lg flex items-center gap-3 ${
              notification.isLevelUp
                ? 'bg-amber-400 border-amber-600 text-slate-950'
                : 'bg-emerald-600 border-emerald-700 text-white'
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-white/25 flex items-center justify-center shrink-0">
              {notification.isLevelUp ? (
                <Award className="w-6 h-6" />
              ) : (
                <Sparkles className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="text-sm font-extrabold">{notification.title}</div>
              <div className="text-xs font-medium opacity-90">
                {notification.subtitle}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
