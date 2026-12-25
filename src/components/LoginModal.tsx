'use client';

import React, { useState } from 'react';
import { Lock, Mail, Eye, EyeOff, X, ShieldCheck } from 'lucide-react';

interface LoginModalProps {
  show: boolean;
  onClose: () => void;
  email: string;
  onEmailChange: (val: string) => void;
  password: string;
  onPasswordChange: (val: string) => void;
  authError: string;
  onSubmit: (e: React.FormEvent) => void;
}

export function LoginModal({
  show,
  onClose,
  email,
  onEmailChange,
  password,
  onPasswordChange,
  authError,
  onSubmit,
}: LoginModalProps) {
  const [showPass, setShowPass] = useState(false);

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-sm p-6 rounded-[34px] bg-gradient-to-b from-[#252D42] via-[#191F30] to-[#111522] border-2 border-[#FDE047]/80 border-b-[5px] border-b-black shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),0_25px_60px_rgba(0,0,0,0.95)] space-y-5">
        <div className="flex items-center justify-between border-b border-slate-600/50 pb-3.5">
          <h3 className="font-black text-base text-white flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-gradient-to-b from-[#FEF08A] to-[#EAB308] text-black flex items-center justify-center shadow">
              <ShieldCheck className="w-4 h-4" />
            </span>
            Login Admin JSS
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#2E3752] hover:bg-rose-500 text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-[#FDE047] mb-1.5">
              Email Admin
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-300 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                placeholder="admin@jss-mabar.id"
                value={email}
                onChange={(e) => onEmailChange(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#2E3752] border-2 border-slate-400/60 shadow-[inset_0_2px_6px_rgba(0,0,0,0.4)] text-sm font-extrabold text-white placeholder:text-slate-300 focus:outline-none focus:border-[#FDE047] focus:bg-[#364161]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-200 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-300 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPass ? 'text' : 'password'}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => onPasswordChange(e.target.value)}
                className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-[#2E3752] border-2 border-slate-400/60 shadow-[inset_0_2px_6px_rgba(0,0,0,0.4)] text-sm font-extrabold text-white placeholder:text-slate-300 focus:outline-none focus:border-[#FDE047] focus:bg-[#364161]"
              />
              <button
                type="button"
                onClick={() => setShowPass((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 hover:text-white cursor-pointer"
              >
                {showPass ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {authError && (
            <p className="text-xs font-black text-rose-200 bg-rose-500/25 border border-rose-400/60 px-3.5 py-2.5 rounded-2xl">
              {authError}
            </p>
          )}

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-full bg-gradient-to-b from-[#343F5C] to-[#20273B] hover:from-[#3F4D70] border border-slate-400/50 border-b-[3px] border-b-black text-white font-black text-xs cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="flex-1 py-3 rounded-full bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#EAB308] hover:brightness-105 text-black font-black text-xs border border-yellow-200 border-b-4 border-b-[#92400E] active:border-b-0 active:translate-y-[2px] cursor-pointer shadow-[inset_0_1px_1px_rgba(255,255,255,0.8),0_8px_20px_rgba(245,184,46,0.35)]"
            >
              Masuk Admin
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
