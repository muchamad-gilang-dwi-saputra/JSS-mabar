'use client';

import React from 'react';
import { Unlock, X } from 'lucide-react';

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
  if (!show) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-sm p-6 rounded-3xl bg-[#08080A] border-2 border-[#F5B82E]/70 shadow-[0_0_40px_rgba(245,184,46,0.25)] space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-black text-base flex items-center gap-2 text-white">
            <Unlock className="w-4 h-4 text-[#F5B82E]" />
            Login Panitia JSS
          </h3>
          <button onClick={onClose} className="text-zinc-300 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-3">
          <input
            type="email"
            required
            placeholder="Email panitia..."
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#000000] border border-zinc-700 text-base sm:text-sm font-semibold text-white focus:outline-none focus:border-[#F5B82E]"
          />
          <input
            type="password"
            required
            placeholder="Password..."
            value={password}
            onChange={(e) => onPasswordChange(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#000000] border border-zinc-700 text-base sm:text-sm font-semibold text-white focus:outline-none focus:border-[#F5B82E]"
          />
          {authError && <p className="text-xs font-bold text-[#F5B82E]">{authError}</p>}
          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-[#F5B82E] hover:bg-[#FACC15] text-black font-black text-sm transition cursor-pointer shadow-lg"
          >
            Masuk sebagai Admin
          </button>
        </form>
      </div>
    </div>
  );
}
