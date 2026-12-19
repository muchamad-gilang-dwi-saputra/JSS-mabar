'use client';

import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { Shuttlecock3D } from './Shuttlecock3D';

interface SplashScreenProps {
  showIntro: boolean;
  onFinish: () => void;
  logoError: boolean;
  onLogoError: () => void;
}

export function SplashScreen({
  showIntro,
  onFinish,
  logoError,
  onLogoError,
}: SplashScreenProps) {
  return (
    <AnimatePresence>
      {showIntro && (
        <motion.div
          key="jss-intro-screen"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.06, filter: 'blur(8px)' }}
          transition={{ duration: 0.55, ease: 'easeInOut' }}
          style={{ perspective: 1200 }}
          className="fixed inset-0 z-[100] bg-[#000000] flex flex-col items-center justify-center px-6 overflow-hidden"
        >
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 50% 45%, rgba(245, 184, 46, 0.22) 0%, rgba(0, 0, 0, 0.96) 65%, #000000 100%)',
            }}
          />

          <motion.div
            initial={{ x: 140, y: -110, rotate: -55, scale: 0.4, opacity: 0 }}
            animate={{ x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }}
            transition={{ duration: 0.75, type: 'spring', stiffness: 130, damping: 14 }}
            className="relative z-10 mb-3"
          >
            <Shuttlecock3D className="w-14 h-14 sm:w-16 sm:h-16" spinning />
          </motion.div>

          <div className="relative z-10 flex items-center justify-center w-44 h-44 sm:w-52 sm:h-52">
            <svg
              className="absolute inset-0 w-full h-full -rotate-90 z-20 pointer-events-none"
              viewBox="0 0 120 120"
            >
              <circle cx="60" cy="60" r="56" fill="none" stroke="#27272A" strokeWidth="3.5" />
              <motion.circle
                cx="60"
                cy="60"
                r="56"
                fill="none"
                stroke="#F5B82E"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={351.86}
                initial={{ strokeDashoffset: 351.86 }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: 2.1, ease: 'easeInOut' }}
              />
            </svg>

            <motion.div
              initial={{ rotateY: -180, scale: 0.5, opacity: 0 }}
              animate={{ rotateY: 0, scale: 1, opacity: 1 }}
              transition={{ delay: 0.25, duration: 0.85, type: 'spring', stiffness: 110 }}
              style={{ transformStyle: 'preserve-3d' }}
              className="relative w-[88%] h-[88%] rounded-full bg-[#050505] overflow-hidden shadow-[0_0_45px_rgba(245,184,46,0.45)] flex items-center justify-center"
            >
              {!logoError ? (
                <Image
                  src="/logo-jss.png"
                  alt="Logo Jombang Shuttle Squad"
                  width={200}
                  height={200}
                  priority
                  onError={onLogoError}
                  className="w-full h-full object-cover rounded-full scale-115"
                />
              ) : (
                <Shuttlecock3D className="w-24 h-24" />
              )}
            </motion.div>
          </div>

          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.55, duration: 0.5 }}
            className="relative z-10 text-center mt-6 space-y-1.5"
          >
            <h2 className="font-black text-2xl sm:text-4xl tracking-tight text-white uppercase italic">
              JOMBANG <span className="text-[#F5B82E]">SHUTTLE</span> SQUAD
            </h2>
            <p className="text-xs sm:text-sm font-bold tracking-[0.22em] text-zinc-300 uppercase">
              Court Rotation &amp; Live Queue
            </p>
          </motion.div>

          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            onClick={onFinish}
            className="relative z-10 mt-8 px-5 py-2 rounded-full bg-zinc-950/90 hover:bg-zinc-900 border border-zinc-700 text-xs font-extrabold text-zinc-200 hover:text-[#F5B82E] transition cursor-pointer"
          >
            Masuk Langsung →
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
