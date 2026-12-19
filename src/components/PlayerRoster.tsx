'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  UserPlus,
  PlayCircle,
  PauseCircle,
  Trash2,
  Pencil,
  OctagonX,
  RotateCcw,
  X,
  Plus,
  Minus,
} from 'lucide-react';
import { Player, getMatchBadge } from '@/types/mabar';

export interface EditablePlayerPayload {
  id: string;
  name: string;
  gender: 'L' | 'P';
  match_count: number;
  arrival_order: number;
  status: 'STANDBY' | 'PLAYING' | 'REST' | 'OUT';
  is_paid: boolean;
}

interface PlayerRosterProps {
  totalPlayers: number;
  sortedDisplayPlayers: Player[];
  queuedPlayerMap: Map<string, number>;
  latestMatchNum: number;
  isAdmin: boolean;
  newName: string;
  onNewNameChange: (val: string) => void;
  newGender: 'L' | 'P';
  onNewGenderChange: (val: 'L' | 'P') => void;
  onAddPlayer: (e: React.FormEvent) => void;
  onToggleRest: (player: Player) => void;
  onToggleHome: (player: Player) => void;
  onUpdatePlayer: (payload: EditablePlayerPayload) => Promise<void>;
  onDeletePlayer: (id: string) => void;
}

export function PlayerRoster({
  totalPlayers,
  sortedDisplayPlayers,
  queuedPlayerMap,
  latestMatchNum,
  isAdmin,
  newName,
  onNewNameChange,
  newGender,
  onNewGenderChange,
  onAddPlayer,
  onToggleRest,
  onToggleHome,
  onUpdatePlayer,
  onDeletePlayer,
}: PlayerRosterProps) {
  const [editingPlayer, setEditingPlayer] = useState<EditablePlayerPayload | null>(null);
  const [saving, setSaving] = useState(false);

  const openEditModal = (player: Player) => {
    setEditingPlayer({
      id: player.id,
      name: player.name,
      gender: player.gender,
      match_count: player.match_count,
      arrival_order: player.arrival_order,
      status: player.status,
      is_paid: Boolean(player.is_paid),
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlayer || !editingPlayer.name.trim()) return;
    setSaving(true);
    await onUpdatePlayer({
      ...editingPlayer,
      name: editingPlayer.name.trim(),
      match_count: Math.max(0, Number(editingPlayer.match_count) || 0),
      arrival_order: Math.max(1, Number(editingPlayer.arrival_order) || 1),
    });
    setSaving(false);
    setEditingPlayer(null);
  };

  return (
    <div className="lg:col-span-5 p-6 rounded-3xl bg-[#08080A] border border-zinc-800 space-y-4 shadow-[0_15px_35px_rgba(0,0,0,0.85)]">
      <div className="flex items-center justify-between">
        <h2 className="font-black text-base flex items-center gap-2 text-white">
          <Users className="w-5 h-5 text-[#F5B82E]" />
          Daftar Member ({totalPlayers})
        </h2>
      </div>

      <div className="flex flex-wrap gap-1.5 text-[11px]">
        <span className="px-2 py-0.5 rounded-md bg-white text-black font-black">0x Belum</span>
        <span className="px-2 py-0.5 rounded-md bg-[#FACC15]/20 text-[#FDE047] border border-[#FACC15] font-bold">
          1x Main
        </span>
        <span className="px-2 py-0.5 rounded-md bg-sky-400/20 text-sky-300 border border-sky-400 font-bold">
          2x Main
        </span>
        <span className="px-2 py-0.5 rounded-md bg-purple-400/20 text-purple-300 border border-purple-400 font-bold">
          3x Main
        </span>
        <span className="px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300 border border-rose-400 font-bold">
          4x+ Main
        </span>
      </div>

      {isAdmin && (
        <form onSubmit={onAddPlayer} className="flex gap-2">
          <input
            type="text"
            placeholder="Ketik nama member..."
            value={newName}
            onChange={(e) => onNewNameChange(e.target.value)}
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#000000] border border-zinc-700 text-base sm:text-sm font-semibold text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F5B82E]"
          />
          <select
            value={newGender}
            onChange={(e) => onNewGenderChange(e.target.value as 'L' | 'P')}
            className="px-3 py-2.5 rounded-xl bg-[#000000] border border-zinc-700 text-base sm:text-sm font-black text-white"
          >
            <option value="L">L</option>
            <option value="P">P</option>
          </select>
          <button
            type="submit"
            className="px-3.5 py-2.5 rounded-xl bg-[#F5B82E] hover:bg-[#FACC15] text-black font-black transition cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
          </button>
        </form>
      )}

      <div className="space-y-2.5 lg:max-h-[680px] lg:overflow-y-auto pr-1">
        <AnimatePresence>
          {sortedDisplayPlayers.map((player) => {
            const badge = getMatchBadge(player.match_count);
            const isPaid = Boolean(player.is_paid);
            const isOut = player.status === 'OUT';
            const queuedMatchNum = queuedPlayerMap.get(player.id);
            const isCooldown =
              player.status === 'STANDBY' &&
              !queuedMatchNum &&
              latestMatchNum > 0 &&
              player.last_played_match === latestMatchNum;

            return (
              <motion.div
                layout
                key={player.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={`p-3.5 rounded-2xl border flex items-center justify-between gap-2 transition ${
                  player.status === 'PLAYING'
                    ? 'bg-[#F5B82E]/15 border-[#F5B82E]'
                    : isOut
                    ? 'bg-zinc-950/60 border-rose-900/50 opacity-50'
                    : queuedMatchNum
                    ? 'bg-white/5 border-white/50'
                    : player.status === 'REST'
                    ? 'bg-[#030304] border-zinc-800/70 opacity-65'
                    : 'bg-[#000000] border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-700 text-xs font-black flex items-center justify-center shrink-0 text-white">
                    #{player.arrival_order}
                  </span>
                  <div className="truncate">
                    <p
                      className={`font-extrabold text-sm truncate ${
                        isOut ? 'line-through text-zinc-400' : 'text-white'
                      }`}
                    >
                      {player.name}{' '}
                      <span
                        className={`text-[11px] font-black px-1.5 py-0.5 rounded ${
                          player.gender === 'L' ? 'text-[#F5B82E]' : 'text-white'
                        }`}
                      >
                        ({player.gender})
                      </span>
                    </p>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      <span
                        className={`text-[11px] font-semibold ${
                          isOut
                            ? 'text-rose-400 font-bold'
                            : queuedMatchNum
                            ? 'text-[#F5B82E]'
                            : 'text-zinc-300'
                        }`}
                      >
                        {player.status === 'PLAYING'
                          ? 'Sedang main'
                          : isOut
                          ? 'Sudah Pulang (Stop Spin)'
                          : queuedMatchNum
                          ? `Di Antrean #${queuedMatchNum}`
                          : player.status === 'REST'
                          ? 'Istirahat'
                          : isCooldown
                          ? 'Jeda istirahat'
                          : 'Siap main'}
                      </span>
                      <span
                        className={`text-[10px] font-black px-1.5 py-0.2 rounded ${
                          isPaid
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {isPaid ? 'Lunas' : 'Belum'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <span className={`px-2 py-1 rounded-lg border text-[11px] ${badge.style}`}>
                    {badge.label}
                  </span>

                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEditModal(player)}
                        title="Edit data & jumlah main member"
                        className="p-1.5 rounded-lg bg-zinc-900 hover:bg-[#F5B82E] border border-zinc-700 text-zinc-200 hover:text-black transition cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      {!isOut && (
                        <button
                          onClick={() => onToggleRest(player)}
                          title={
                            player.status === 'REST'
                              ? 'Aktifkan kembali dari istirahat'
                              : 'Istirahat sementara'
                          }
                          className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white cursor-pointer"
                        >
                          {player.status === 'REST' ? (
                            <PlayCircle className="w-3.5 h-3.5 text-[#F5B82E]" />
                          ) : (
                            <PauseCircle className="w-3.5 h-3.5 text-zinc-300" />
                          )}
                        </button>
                      )}

                      <button
                        onClick={() => onToggleHome(player)}
                        title={
                          isOut
                            ? 'Batal pulang (ikutkan spin lagi)'
                            : 'Stop / Sudah Pulang (keluarkan dari spin)'
                        }
                        className={`p-1.5 rounded-lg border transition cursor-pointer ${
                          isOut
                            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 hover:bg-emerald-500 hover:text-black'
                            : 'bg-zinc-900 border-zinc-700 text-rose-400 hover:bg-rose-500 hover:text-white'
                        }`}
                      >
                        {isOut ? (
                          <RotateCcw className="w-3.5 h-3.5" />
                        ) : (
                          <OctagonX className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        onClick={() => onDeletePlayer(player.id)}
                        title="Hapus member dari sesi"
                        className="p-1.5 rounded-lg bg-zinc-900 hover:bg-rose-500/20 border border-zinc-700 text-zinc-400 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {editingPlayer && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md p-6 rounded-3xl bg-[#08080A] border-2 border-[#F5B82E]/70 shadow-[0_0_40px_rgba(245,184,46,0.25)] space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="font-black text-base text-white flex items-center gap-2">
                <Pencil className="w-4 h-4 text-[#F5B82E]" />
                Edit Data Member
              </h3>
              <button
                onClick={() => setEditingPlayer(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-[11px] font-bold text-zinc-300 mb-1">
                    Nama Member
                  </label>
                  <input
                    type="text"
                    required
                    value={editingPlayer.name}
                    onChange={(e) =>
                      setEditingPlayer({ ...editingPlayer, name: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#000000] border border-zinc-700 text-base sm:text-sm font-bold text-white focus:outline-none focus:border-[#F5B82E]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-zinc-300 mb-1">Gender</label>
                  <select
                    value={editingPlayer.gender}
                    onChange={(e) =>
                      setEditingPlayer({
                        ...editingPlayer,
                        gender: e.target.value as 'L' | 'P',
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#000000] border border-zinc-700 text-base sm:text-sm font-black text-white focus:outline-none focus:border-[#F5B82E]"
                  >
                    <option value="L">L (Cowok)</option>
                    <option value="P">P (Cewek)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-zinc-300 mb-1">
                    Jumlah Main (Koreksi)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setEditingPlayer({
                          ...editingPlayer,
                          match_count: Math.max(0, editingPlayer.match_count - 1),
                        })
                      }
                      className="p-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <input
                      type="number"
                      min={0}
                      value={editingPlayer.match_count}
                      onChange={(e) =>
                        setEditingPlayer({
                          ...editingPlayer,
                          match_count: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full text-center px-2 py-2 rounded-xl bg-[#000000] border border-zinc-700 text-base sm:text-sm font-black text-[#F5B82E]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditingPlayer({
                          ...editingPlayer,
                          match_count: editingPlayer.match_count + 1,
                        })
                      }
                      className="p-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-zinc-300 mb-1">
                    Urutan Datang (#)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={editingPlayer.arrival_order}
                    onChange={(e) =>
                      setEditingPlayer({
                        ...editingPlayer,
                        arrival_order: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-[#000000] border border-zinc-700 text-base sm:text-sm font-black text-white focus:outline-none focus:border-[#F5B82E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-zinc-300 mb-1">
                    Status Bermain
                  </label>
                  <select
                    value={editingPlayer.status}
                    onChange={(e) =>
                      setEditingPlayer({
                        ...editingPlayer,
                        status: e.target.value as EditablePlayerPayload['status'],
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#000000] border border-zinc-700 text-base sm:text-xs font-extrabold text-white focus:outline-none focus:border-[#F5B82E]"
                  >
                    <option value="STANDBY">Siap Main (Ikut Spin)</option>
                    <option value="REST">Istirahat Sementara</option>
                    <option value="OUT">Sudah Pulang (Stop)</option>
                    <option value="PLAYING">Sedang Main</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-zinc-300 mb-1">
                    Status Iuran
                  </label>
                  <select
                    value={editingPlayer.is_paid ? 'PAID' : 'UNPAID'}
                    onChange={(e) =>
                      setEditingPlayer({
                        ...editingPlayer,
                        is_paid: e.target.value === 'PAID',
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#000000] border border-zinc-700 text-base sm:text-xs font-extrabold text-white focus:outline-none focus:border-[#F5B82E]"
                  >
                    <option value="UNPAID">Belum Bayar</option>
                    <option value="PAID">Sudah Lunas</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPlayer(null)}
                  className="flex-1 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-bold text-xs cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-3 rounded-xl bg-[#F5B82E] hover:bg-[#FACC15] text-black font-black text-xs cursor-pointer shadow-lg"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
