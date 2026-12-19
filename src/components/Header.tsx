'use client';

import Image from 'next/image';
import { motion } from 'framer-motion';
import { LogOut, Lock } from 'lucide-react';
import { Shuttlecock3D } from './Shuttlecock3D';

interface HeaderProps {
  isAdmin: boolean;
  logoError: boolean;
  onLogoError: () => void;
  onOpenLogin: () => void;
  onLogout: () => void;
}

export function Header({
  isAdmin,
  logoError,
  onLogoError,
  onOpenLogin,
  onLogout,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#000000]/95 backdrop-blur-xl border-b border-zinc-800 shadow-[0_10px_30px_rgba(0,0,0,0.9)]">
      <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <motion.div
            whileHover={{ rotateY: 18, rotateX: -10, scale: 1.05 }}
            transition={{ type: 'spring', stiffness: 260 }}
            style={{ perspective: 800 }}
            className="relative w-14 h-14 rounded-full bg-[#050505] border-2 border-[#F5B82E] flex items-center justify-center overflow-hidden shadow-[0_0_25px_rgba(245,184,46,0.35)] shrink-0"
          >
            {!logoError ? (
              <Image
                src="/logo-jss.png"
                alt="Logo Jombang Shuttle Squad"
                width={56}
                height={56}
                priority
                onError={onLogoError}
                className="w-full h-full object-cover rounded-full scale-125"
              />
            ) : (
              <Shuttlecock3D className="w-10 h-10" />
            )}
          </motion.div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-black text-lg sm:text-2xl tracking-tight text-white uppercase italic">
                JOMBANG <span className="text-[#F5B82E]">SHUTTLE</span> SQUAD
              </h1>
            </div>
            <p className="text-xs text-zinc-200 flex items-center gap-2 font-medium mt-0.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F5B82E] animate-ping" />
              {isAdmin ? 'Mode Panitia (Full Akses)' : 'Mode Member (Live View)'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isAdmin ? (
            <button
              onClick={onLogout}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-900 border border-zinc-700 text-white text-xs font-extrabold transition cursor-pointer shadow-md"
            >
              <LogOut className="w-4 h-4 text-[#F5B82E]" />
              <span className="hidden sm:inline">Keluar Admin</span>
            </button>
          ) : (
            <button
              onClick={onOpenLogin}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F5B82E] hover:bg-[#FACC15] text-black text-xs font-black transition cursor-pointer shadow-[0_0_20px_rgba(245,184,46,0.3)]"
            >
              <Lock className="w-4 h-4 text-black" />
              Login Panitia
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
