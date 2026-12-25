'use client';

import Image from 'next/image';
import { ShieldCheck, LogIn, LogOut } from 'lucide-react';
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
    <header className="sticky top-0 z-40 bg-gradient-to-b from-[#1E2538]/95 via-[#131826]/95 to-[#0B0E17]/95 backdrop-blur-md border-b-2 border-slate-500/45 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2),0_14px_35px_rgba(0,0,0,0.88)]">
      <div className="max-w-6xl mx-auto px-3 sm:px-4 py-3 flex items-center justify-between gap-3">
        {/* Kiri: Logo 3D & Nama Klub */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-b from-[#2E3752] to-[#171C2B] border-2 border-[#FDE047]/80 border-b-[3px] border-b-black shadow-[inset_0_1px_1px_rgba(255,255,255,0.3),0_6px_16px_rgba(245,184,46,0.3)] flex items-center justify-center overflow-hidden shrink-0">
            {!logoError ? (
              <Image
                src="/logo-jss.png"
                alt="Logo JSS"
                width={44}
                height={44}
                unoptimized
                onError={onLogoError}
                className="w-full h-full object-cover"
              />
            ) : (
              <Shuttlecock3D className="w-7 h-7" />
            )}
          </div>

          <div className="min-w-0">
            <h1 className="font-black text-sm sm:text-base tracking-wide text-white truncate drop-shadow">
              JOMBANG SHUTTLE SQUAD
            </h1>
            <p className="text-[11px] font-bold text-[#FDE047] truncate">
              Mabar &amp; Court Rotation System
            </p>
          </div>
        </div>

        {/* Kanan: Status & Tombol Login/Logout 3D */}
        <div className="flex items-center gap-2 shrink-0">
          {isAdmin ? (
            <>
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-b from-emerald-400/30 to-emerald-600/20 border border-emerald-300/60 text-emerald-100 text-xs font-black shadow-[inset_0_1px_1px_rgba(255,255,255,0.25)]">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                Admin Aktif
              </span>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-b from-rose-500 to-rose-700 hover:brightness-110 text-white text-xs font-black border border-rose-300 border-b-[3px] border-b-rose-950 active:translate-y-[1px] transition cursor-pointer shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_6px_16px_rgba(244,63,94,0.35)]"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#EAB308] hover:brightness-105 text-black text-xs font-black border border-yellow-200 border-b-4 border-b-[#92400E] active:border-b-0 active:translate-y-[2px] transition cursor-pointer shadow-[inset_0_1px_1px_rgba(255,255,255,0.8),0_6px_18px_rgba(245,184,46,0.4)]"
            >
              <LogIn className="w-3.5 h-3.5" />
              Login Admin
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
