import React from 'react';
import { motion } from 'framer-motion';

export type BadgeType = 'Recorded' | 'Reconstructed' | 'Estimated' | 'Unavailable';

export const ProvenanceBadge: React.FC<{ type: BadgeType; note?: string }> = ({ type, note }) => {
  const styles: Record<BadgeType, string> = {
    Recorded: 'bg-[#00E5FF]/12 text-[#00E5FF] border-[#00E5FF]/30',
    Reconstructed: 'bg-[#8B5CF6]/15 text-[#c4b5fd] border-[#8B5CF6]/35',
    Estimated: 'bg-[#C6FF00]/12 text-[#C6FF00] border-[#C6FF00]/30',
    Unavailable: 'bg-white/10 text-white/60 border-white/20',
  };
  return (
    <span
      title={note}
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium tracking-wide uppercase border ${styles[type]}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          type === 'Recorded'
            ? 'bg-[#00E5FF]'
            : type === 'Reconstructed'
            ? 'bg-[#8B5CF6]'
            : type === 'Estimated'
            ? 'bg-[#C6FF00]'
            : 'bg-white/40'
        }`}
      />
      {type}
    </span>
  );
};

interface SceneShellProps {
  gradient: string;
  accentA: string;
  accentB: string;
  children: React.ReactNode;
  className?: string;
}

export const SceneShell: React.FC<SceneShellProps> = ({
  gradient,
  accentA,
  accentB,
  children,
  className = '',
}) => {
  return (
    <motion.section
      initial={{ opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.015 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={`relative w-full h-full flex flex-col items-center justify-center overflow-hidden px-6 md:px-14 lg:px-20 py-16 ${className}`}
      style={{ background: gradient }}
    >
      {/* Fluid ambient lighting orbs */}
      <motion.div
        aria-hidden
        animate={{ x: [0, 28, -18, 0], y: [0, -24, 16, 0], scale: [1, 1.08, 0.96, 1] }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-32 -left-24 w-[42vw] h-[42vw] max-w-[620px] max-h-[620px] rounded-full blur-[120px] opacity-35"
        style={{ background: accentA }}
      />
      <motion.div
        aria-hidden
        animate={{ x: [0, -26, 20, 0], y: [0, 22, -14, 0], scale: [1, 0.94, 1.06, 1] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -bottom-32 -right-24 w-[44vw] h-[44vw] max-w-[660px] max-h-[660px] rounded-full blur-[130px] opacity-30"
        style={{ background: accentB }}
      />
      {/* Subtle grain texture */}
      <div aria-hidden className="grain-overlay absolute inset-0 opacity-60" />

      <div className="relative z-10 w-full max-w-6xl mx-auto flex flex-col items-center justify-center">
        {children}
      </div>
    </motion.section>
  );
};
