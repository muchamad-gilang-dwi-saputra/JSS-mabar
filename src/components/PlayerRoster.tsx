'use client';

import React, { useState } from 'react';
import {
  Users,
  UserPlus,
  Pencil,
  Pause,
  Play,
  LogOut,
  Trash2,
  X,
  ArrowLeftRight,
  Sparkles,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { formatSkillLabel, type SkillLevel } from '@/lib/rolling';
import { Player, getMatchBadge } from '@/types/mabar';

export interface EditablePlayerPayload {
  id: string;
  name: string;
  gender: 'L' | 'P';
  skill_level: SkillLevel;
  match_count: number;
  arrival_order: number;
  status: Player['status'];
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
  newSkillLevel: SkillLevel;
  onNewSkillLevelChange: (val: SkillLevel) => void;
  onAddPlayer: (e: React.FormEvent) => void;
  onToggleRest: (player: Player) => void;
  onToggleHome: (player: Player) => void;
  onUpdatePlayer: (payload: EditablePlayerPayload) => Promise<void>;
  onDeletePlayer: (id: string) => void;
}

type RosterFilter = 'ALL' | 'PLAYED' | 0 | 1 | 2 | 3 | 4;
type GenderFilter = 'ALL' | 'L' | 'P';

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
  newSkillLevel,
  onNewSkillLevelChange,
  onAddPlayer,
  onToggleRest,
  onToggleHome,
  onUpdatePlayer,
  onDeletePlayer,
}: PlayerRosterProps) {
  const [filterCount, setFilterCount] = useState<RosterFilter>('ALL');
  const [genderFilter, setGenderFilter] = useState<GenderFilter>('ALL');
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [editName, setEditName] = useState('');
  const [editGender, setEditGender] = useState<'L' | 'P'>('L');
  const [editSkill, setEditSkill] = useState<SkillLevel>('INTERMEDIATE');
  const [editMatchCount, setEditMatchCount] = useState(0);
  const [editArrival, setEditArrival] = useState(1);
  const [editStatus, setEditStatus] = useState<Player['status']>('STANDBY');
  const [editPaid, setEditPaid] = useState(false);
  const [saving, setSaving] = useState(false);

  const openEditModal = (p: Player) => {
    setEditingPlayer(p);
    setEditName(p.name);
    setEditGender(p.gender);
    setEditSkill((p.skill_level as SkillLevel) ?? 'INTERMEDIATE');
    setEditMatchCount(p.match_count);
    setEditArrival(p.arrival_order);
    setEditStatus(p.status);
    setEditPaid(Boolean(p.is_paid));
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlayer || !editName.trim()) return;
    setSaving(true);
    await onUpdatePlayer({
      id: editingPlayer.id,
      name: editName.trim(),
      gender: editGender,
      skill_level: editSkill,
      match_count: Math.max(0, Number(editMatchCount) || 0),
      arrival_order: Math.max(1, Number(editArrival) || 1),
      status: editStatus,
      is_paid: editPaid,
    });
    setSaving(false);
    setEditingPlayer(null);
  };

  // Hitung total Laki-laki & Perempuan (aktif di sesi) serta yang sedang bermain
  const activeSessionPlayers = sortedDisplayPlayers.filter(
    (p) => p.status !== 'OUT',
  );
  const maleTotalCount = activeSessionPlayers.filter(
    (p) => p.gender === 'L',
  ).length;
  const malePlayingCount = activeSessionPlayers.filter(
    (p) => p.gender === 'L' && p.status === 'PLAYING',
  ).length;

  const femaleTotalCount = activeSessionPlayers.filter(
    (p) => p.gender === 'P',
  ).length;
  const femalePlayingCount = activeSessionPlayers.filter(
    (p) => p.gender === 'P' && p.status === 'PLAYING',
  ).length;

  // Hitung peringkat prioritas giliran berikutnya untuk pemain STANDBY yang belum masuk antrean
  const turnOrderMap = new Map<string, number>();
  let nextTurnRank = 1;
  for (const p of sortedDisplayPlayers) {
    if (p.status === 'STANDBY' && !queuedPlayerMap.has(p.id)) {
      turnOrderMap.set(p.id, nextTurnRank);
      nextTurnRank += 1;
    }
  }

  const genderScopedPlayers =
    genderFilter === 'ALL'
      ? sortedDisplayPlayers
      : sortedDisplayPlayers.filter((p) => p.gender === genderFilter);

  // Kelompokkan pemain untuk tampilan "Semua" agar jelas mana yang belum & mana yang sudah
  const notPlayedStandby = genderScopedPlayers.filter(
    (p) => p.status === 'STANDBY' && p.match_count === 0,
  );
  const playedStandby = genderScopedPlayers.filter(
    (p) => p.status === 'STANDBY' && p.match_count > 0,
  );
  const playingOrRest = genderScopedPlayers.filter(
    (p) => p.status === 'PLAYING' || p.status === 'REST',
  );
  const outPlayers = genderScopedPlayers.filter((p) => p.status === 'OUT');

  const filteredPlayers = genderScopedPlayers.filter((p) => {
    if (filterCount === 'ALL') return true;
    if (filterCount === 'PLAYED') return p.match_count >= 1;
    if (filterCount === 4) return p.match_count >= 4;
    return p.match_count === filterCount;
  });

  const getSkillBubbleStyle = (skill?: SkillLevel | null) => {
    if (skill === 'EXPERT') {
      return 'bg-gradient-to-b from-rose-500/30 to-rose-700/20 text-rose-200 border-rose-400/50';
    }
    if (skill === 'BEGINNER') {
      return 'bg-gradient-to-b from-emerald-500/25 to-emerald-700/15 text-emerald-200 border-emerald-400/45';
    }
    return 'bg-gradient-to-b from-amber-500/25 to-amber-700/15 text-amber-200 border-amber-400/45';
  };

  const renderPlayerCard = (p: Player) => {
    const badge = getMatchBadge(p.match_count);
    const queuedMatchNum = queuedPlayerMap.get(p.id);
    const turnRank = turnOrderMap.get(p.id);
    const isUnplayed = p.match_count === 0 && p.status !== 'OUT';
    const justPlayed =
      latestMatchNum > 0 &&
      p.last_played_match === latestMatchNum &&
      p.status === 'STANDBY';

    let statusText = isUnplayed ? 'Belum main · Siap turun' : 'Siap main';
    let statusColor = isUnplayed
      ? 'text-[#FDE047] font-extrabold'
      : 'text-zinc-300';

    if (p.status === 'PLAYING') {
      statusText = 'Sedang di Lapangan';
      statusColor = 'text-emerald-300 font-extrabold';
    } else if (queuedMatchNum) {
      statusText = `Di Antrean #${queuedMatchNum}`;
      statusColor = 'text-[#FDE047] font-extrabold';
    } else if (p.status === 'REST') {
      statusText = 'Istirahat';
      statusColor = 'text-sky-300 font-bold';
    } else if (p.status === 'OUT') {
      statusText = 'Pulang';
      statusColor = 'text-rose-400 font-bold';
    } else if (justPlayed) {
      statusText = 'Baru selesai main';
      statusColor = 'text-amber-300 font-bold';
    }

    return (
      <div
        key={p.id}
        className={`w-full p-3.5 rounded-[24px] border transition flex items-center justify-between gap-3 ${
          p.status === 'OUT'
            ? 'bg-zinc-950/60 border-zinc-800/70 opacity-60'
            : p.status === 'PLAYING'
              ? 'bg-gradient-to-r from-emerald-950/55 via-[#0E1816] to-[#0A0C10] border-emerald-400/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_8px_20px_rgba(16,185,129,0.12)]'
              : isUnplayed
                ? 'bg-gradient-to-r from-[#241F12] via-[#17161B] to-[#0B0C10] border-[#F5B82E]/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.15),0_8px_20px_rgba(245,184,46,0.1)]'
                : 'bg-gradient-to-b from-[#171923] to-[#0B0C10] border-zinc-700/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_8px_20px_rgba(0,0,0,0.75)]'
        }`}
      >
        {/* Kiri: Nomor Datang (Khusus Admin) + Nama & Status */}
        <div
          className={`flex items-center gap-3 ${
            isAdmin ? 'shrink-0' : 'min-w-0 flex-1'
          }`}
        >
          {isAdmin && (
            <div
              title={`Urutan datang #${p.arrival_order}`}
              className={`w-10 h-10 rounded-2xl border shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_4px_10px_rgba(0,0,0,0.8)] flex items-center justify-center text-xs font-black shrink-0 ${
                isUnplayed
                  ? 'bg-gradient-to-b from-[#FDE047] to-[#CA8A04] text-black border-yellow-200'
                  : 'bg-gradient-to-b from-zinc-800 to-black text-white border-zinc-600/80'
              }`}
            >
              #{p.arrival_order}
            </div>
          )}

          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className={`font-black text-sm text-white ${
                  isAdmin ? 'whitespace-nowrap' : 'truncate'
                }`}
              >
                {p.name}
              </span>
              <span
                className={`text-xs font-black shrink-0 ${
                  p.gender === 'P' ? 'text-pink-400' : 'text-[#F5B82E]'
                }`}
              >
                ({p.gender})
              </span>
            </div>

            <p className={`text-[11px] truncate ${statusColor}`}>{statusText}</p>

            {(turnRank !== undefined || isAdmin) && (
              <div className="flex items-center gap-1.5 flex-wrap">
                {turnRank !== undefined && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                      isUnplayed
                        ? 'bg-[#FDE047]/20 text-[#FEF08A] border-[#FDE047]/60'
                        : 'bg-zinc-800/90 text-zinc-200 border-zinc-600/70'
                    }`}
                  >
                    Giliran #{turnRank}
                  </span>
                )}

                {isAdmin && (
                  <>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border shadow-inner ${getSkillBubbleStyle(
                        p.skill_level,
                      )}`}
                    >
                      {formatSkillLabel(p.skill_level)}
                    </span>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                        p.is_paid
                          ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
                          : 'bg-rose-500/20 text-rose-200 border-rose-400/50'
                      }`}
                    >
                      {p.is_paid ? 'Lunas' : 'Belum'}
                    </span>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Kanan: Badge Main + Tombol Aksi 3D (Admin) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`px-3 py-1 rounded-full text-[11px] border whitespace-nowrap ${badge.style}`}
          >
            {badge.label}
          </span>

          {isAdmin && (
            <div className="flex items-center gap-1 ml-1">
              <button
                type="button"
                onClick={() => openEditModal(p)}
                title="Edit member"
                className="w-8 h-8 rounded-full bg-gradient-to-b from-zinc-800 to-zinc-950 hover:from-[#FDE047] hover:to-[#EAB308] border border-zinc-600/80 text-zinc-200 hover:text-black flex items-center justify-center transition cursor-pointer shadow"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => onToggleRest(p)}
                disabled={p.status === 'PLAYING' || p.status === 'OUT'}
                title={
                  p.status === 'REST' ? 'Aktifkan kembali' : 'Istirahat'
                }
                className={`w-8 h-8 rounded-full border flex items-center justify-center transition cursor-pointer disabled:opacity-30 shadow ${
                  p.status === 'REST'
                    ? 'bg-sky-400 text-black border-sky-200'
                    : 'bg-gradient-to-b from-zinc-800 to-zinc-950 border-zinc-600/80 text-zinc-200 hover:border-sky-400'
                }`}
              >
                {p.status === 'REST' ? (
                  <Play className="w-3.5 h-3.5" />
                ) : (
                  <Pause className="w-3.5 h-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onToggleHome(p)}
                title={p.status === 'OUT' ? 'Kembali main' : 'Tandai pulang'}
                className={`w-8 h-8 rounded-full border flex items-center justify-center transition cursor-pointer shadow ${
                  p.status === 'OUT'
                    ? 'bg-rose-500 text-white border-rose-300'
                    : 'bg-gradient-to-b from-zinc-800 to-zinc-950 border-zinc-600/80 text-rose-300 hover:border-rose-400'
                }`}
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => onDeletePlayer(p.id)}
                title="Hapus member"
                className="w-8 h-8 rounded-full bg-gradient-to-b from-zinc-800 to-zinc-950 hover:bg-rose-500/30 border border-zinc-600/80 text-zinc-300 hover:text-rose-300 flex items-center justify-center transition cursor-pointer shadow"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <aside className="lg:col-span-5 min-w-0 w-full p-4 sm:p-6 rounded-[32px] bg-gradient-to-b from-[#13151E] via-[#0B0C11] to-[#060608] border border-zinc-700/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_22px_50px_rgba(0,0,0,0.92)] space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-black text-base flex items-center gap-2.5 text-white">
          <span className="w-8 h-8 rounded-full bg-gradient-to-b from-[#FDE047] to-[#D99B16] text-black flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_4px_12px_rgba(245,184,46,0.35)]">
            <Users className="w-4 h-4" />
          </span>
          <span>Daftar Member ({totalPlayers})</span>
        </h2>

        {isAdmin && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-zinc-900/90 border border-zinc-700/80 text-[10px] font-extrabold text-zinc-300 shrink-0">
            <ArrowLeftRight className="w-3 h-3 text-[#F5B82E]" />
            Geser ↔ / ↕
          </span>
        )}
      </div>

      {/* Ringkasan Cepat: Jumlah Laki-laki & Perempuan + Sedang Bermain */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() =>
            setGenderFilter(genderFilter === 'L' ? 'ALL' : 'L')
          }
          className={`px-3 py-2.5 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between gap-1 ${
            genderFilter === 'L'
              ? 'bg-gradient-to-b from-[#FDE047] to-[#EAB308] text-black border-yellow-100 shadow-[0_6px_16px_rgba(245,184,46,0.35)]'
              : 'bg-gradient-to-b from-[#231F14] to-[#111218] text-white border-[#F5B82E]/45 hover:border-[#FDE047]'
          }`}
        >
          <div className="flex items-center justify-between gap-1.5 w-full">
            <span className="text-[11px] font-black">Laki-laki (L)</span>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-black ${
                genderFilter === 'L'
                  ? 'bg-black/20 text-black'
                  : 'bg-[#FDE047]/20 text-[#FEF08A]'
              }`}
            >
              {maleTotalCount}
            </span>
          </div>
          <span
            className={`text-[10px] font-extrabold ${
              genderFilter === 'L' ? 'text-black/80' : 'text-emerald-300'
            }`}
          >
            Sedang main: {malePlayingCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            setGenderFilter(genderFilter === 'P' ? 'ALL' : 'P')
          }
          className={`px-3 py-2.5 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between gap-1 ${
            genderFilter === 'P'
              ? 'bg-gradient-to-b from-pink-300 to-pink-500 text-black border-pink-100 shadow-[0_6px_16px_rgba(236,72,153,0.35)]'
              : 'bg-gradient-to-b from-[#261421] to-[#121018] text-white border-pink-400/45 hover:border-pink-300'
          }`}
        >
          <div className="flex items-center justify-between gap-1.5 w-full">
            <span className="text-[11px] font-black">Perempuan (P)</span>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-black ${
                genderFilter === 'P'
                  ? 'bg-black/20 text-black'
                  : 'bg-pink-500/20 text-pink-200'
              }`}
            >
              {femaleTotalCount}
            </span>
          </div>
          <span
            className={`text-[10px] font-extrabold ${
              genderFilter === 'P' ? 'text-black/80' : 'text-emerald-300'
            }`}
          >
            Sedang main: {femalePlayingCount}
          </span>
        </button>
      </div>

      {/* Filter Bubble Pills (Scroll Samping) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5">
        {(
          [
            {
              id: 'ALL',
              label: `Semua (${genderScopedPlayers.length})`,
              activeStyle: 'bg-white text-black border-white',
            },
            {
              id: 0,
              label: '0x Belum',
              activeStyle: 'bg-[#FDE047] text-black border-yellow-100',
            },
            {
              id: 'PLAYED',
              label: '1x+ Sudah',
              activeStyle: 'bg-emerald-400 text-black border-emerald-200',
            },
            {
              id: 1,
              label: '1x Main',
              activeStyle: 'bg-[#FACC15] text-black border-[#FDE047]',
            },
            {
              id: 2,
              label: '2x Main',
              activeStyle: 'bg-sky-400 text-black border-sky-200',
            },
            {
              id: 3,
              label: '3x Main',
              activeStyle: 'bg-purple-400 text-black border-purple-200',
            },
            {
              id: 4,
              label: '4x+ Main',
              activeStyle: 'bg-rose-500 text-white border-rose-300',
            },
          ] as const
        ).map((pill) => {
          const isSelected = filterCount === pill.id;
          return (
            <button
              key={String(pill.id)}
              type="button"
              onClick={() => setFilterCount(pill.id)}
              className={`px-3 py-1 rounded-full text-[11px] font-black border whitespace-nowrap transition cursor-pointer shrink-0 shadow-sm ${
                isSelected
                  ? `${pill.activeStyle} shadow-[0_4px_12px_rgba(255,255,255,0.18)]`
                  : 'bg-zinc-900/90 text-zinc-300 border-zinc-700/80 hover:border-zinc-500'
              }`}
            >
              {pill.label}
            </button>
          );
        })}
      </div>

      {/* Form Tambah Member (Admin) */}
      {isAdmin && (
        <form
          onSubmit={onAddPlayer}
          className="flex items-center gap-2 overflow-x-auto pb-1"
        >
          <input
            type="text"
            placeholder="Ketik nama member..."
            value={newName}
            onChange={(e) => onNewNameChange(e.target.value)}
            className="min-w-[135px] flex-1 px-3.5 py-2.5 rounded-2xl bg-black/90 border border-zinc-700 shadow-inner text-base sm:text-xs font-bold text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F5B82E]"
          />
          <select
            value={newGender}
            onChange={(e) => onNewGenderChange(e.target.value as 'L' | 'P')}
            className="px-2.5 py-2.5 rounded-2xl bg-black/90 border border-zinc-700 text-base sm:text-xs font-black text-white focus:outline-none focus:border-[#F5B82E] shrink-0"
          >
            <option value="L">L</option>
            <option value="P">P</option>
          </select>
          <select
            value={newSkillLevel}
            onChange={(e) =>
              onNewSkillLevelChange(e.target.value as SkillLevel)
            }
            className="px-2.5 py-2.5 rounded-2xl bg-black/90 border border-zinc-700 text-base sm:text-xs font-black text-[#FDE047] focus:outline-none focus:border-[#F5B82E] shrink-0"
          >
            <option value="BEGINNER">Beg</option>
            <option value="INTERMEDIATE">Int</option>
            <option value="EXPERT">Exp</option>
          </select>
          <button
            type="submit"
            aria-label="Tambah member"
            className="p-2.5 rounded-2xl bg-gradient-to-b from-[#FDE047] to-[#EAB308] hover:brightness-105 text-black font-black border-b-4 border-[#A16207] active:border-b-0 active:translate-y-[2px] transition cursor-pointer shrink-0 shadow-[0_6px_16px_rgba(245,184,46,0.3)]"
          >
            <UserPlus className="w-4 h-4" />
          </button>
        </form>
      )}

      {/* Kotak Daftar Member */}
      {filteredPlayers.length === 0 ? (
        <p className="text-xs text-zinc-400 text-center py-8">
          Tidak ada member pada kategori ini.
        </p>
      ) : (
        <div
          className={`w-full max-h-[540px] overflow-y-auto rounded-2xl border border-zinc-800/90 bg-black/50 p-2 ${
            isAdmin ? 'overflow-x-scroll' : 'overflow-x-hidden'
          }`}
        >
          <div className={`${isAdmin ? 'min-w-full w-max' : 'w-full'} space-y-3`}>
            {filterCount === 'ALL' ? (
              <>
                {/* Grup 1: Belum Main (0x) - Prioritas Teratas */}
                {notPlayedStandby.length > 0 && (
                  <div className="space-y-2">
                    <div className="sticky top-0 z-10 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#2D2510] via-[#1C1914] to-[#121318] border border-[#F5B82E]/50 flex items-center gap-2 text-[11px] font-black text-[#FEF08A] whitespace-nowrap shadow">
                      <Sparkles className="w-3.5 h-3.5 text-[#FDE047] shrink-0" />
                      <span>
                        PRIORITAS · BELUM MAIN ({notPlayedStandby.length})
                      </span>
                    </div>
                    <div className="space-y-2">
                      {notPlayedStandby.map(renderPlayerCard)}
                    </div>
                  </div>
                )}

                {/* Grup 2: Sudah Main (1x+) - Urutan Giliran Berikutnya */}
                {playedStandby.length > 0 && (
                  <div className="space-y-2">
                    <div className="sticky top-0 z-10 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#11241E] via-[#13191D] to-[#121318] border border-emerald-400/40 flex items-center gap-2 text-[11px] font-black text-emerald-200 whitespace-nowrap shadow">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                      <span className="truncate">
                        SUDAH MAIN · URUTAN GILIRAN BERIKUTNYA (
                        {playedStandby.length})
                      </span>
                    </div>
                    <div className="space-y-2">
                      {playedStandby.map(renderPlayerCard)}
                    </div>
                  </div>
                )}

                {/* Grup 3: Sedang di Lapangan / Istirahat */}
                {playingOrRest.length > 0 && (
                  <div className="space-y-2">
                    <div className="sticky top-0 z-10 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#122236] via-[#131722] to-[#121318] border border-sky-400/35 flex items-center gap-2 text-[11px] font-black text-sky-200 whitespace-nowrap shadow">
                      <Clock className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                      <span>
                        SEDANG MAIN / ISTIRAHAT ({playingOrRest.length})
                      </span>
                    </div>
                    <div className="space-y-2">
                      {playingOrRest.map(renderPlayerCard)}
                    </div>
                  </div>
                )}

                {/* Grup 4: Sudah Pulang */}
                {outPlayers.length > 0 && (
                  <div className="space-y-2">
                    <div className="sticky top-0 z-10 px-3 py-1.5 rounded-xl bg-zinc-900/95 border border-zinc-700/70 flex items-center gap-2 text-[11px] font-black text-zinc-400 whitespace-nowrap">
                      <LogOut className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span>SUDAH PULANG ({outPlayers.length})</span>
                    </div>
                    <div className="space-y-2">
                      {outPlayers.map(renderPlayerCard)}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-2">
                {filteredPlayers.map(renderPlayerCard)}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Edit Member */}
      {editingPlayer && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md p-6 rounded-[32px] bg-gradient-to-b from-[#151722] to-[#08080C] border-2 border-[#F5B82E]/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_20px_50px_rgba(245,184,46,0.28)] space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="font-black text-base text-white flex items-center gap-2">
                <Pencil className="w-4 h-4 text-[#F5B82E]" />
                Edit Member
              </h3>
              <button
                type="button"
                onClick={() => setEditingPlayer(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-zinc-300 mb-1">
                  Nama Member
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-black border border-zinc-700 text-sm font-bold text-white focus:outline-none focus:border-[#F5B82E]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-zinc-300 mb-1">
                    Gender
                  </label>
                  <select
                    value={editGender}
                    onChange={(e) => setEditGender(e.target.value as 'L' | 'P')}
                    className="w-full px-3 py-2.5 rounded-2xl bg-black border border-zinc-700 text-sm font-bold text-white"
                  >
                    <option value="L">Laki-laki (L)</option>
                    <option value="P">Perempuan (P)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-zinc-300 mb-1">
                    Level Skill
                  </label>
                  <select
                    value={editSkill}
                    onChange={(e) =>
                      setEditSkill(e.target.value as SkillLevel)
                    }
                    className="w-full px-3 py-2.5 rounded-2xl bg-black border border-zinc-700 text-sm font-bold text-[#FDE047]"
                  >
                    <option value="BEGINNER">Beginner</option>
                    <option value="INTERMEDIATE">Intermediate</option>
                    <option value="EXPERT">Expert</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-zinc-300 mb-1">
                    Urutan Datang (#)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={editArrival}
                    onChange={(e) => setEditArrival(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-2xl bg-black border border-zinc-700 text-sm font-black text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-zinc-300 mb-1">
                    Jumlah Main
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editMatchCount}
                    onChange={(e) => setEditMatchCount(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-2xl bg-black border border-zinc-700 text-sm font-black text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-zinc-300 mb-1">
                    Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) =>
                      setEditStatus(e.target.value as Player['status'])
                    }
                    className="w-full px-3 py-2.5 rounded-2xl bg-black border border-zinc-700 text-sm font-bold text-white"
                  >
                    <option value="STANDBY">Siap Main</option>
                    <option value="PLAYING">Sedang Main</option>
                    <option value="REST">Istirahat</option>
                    <option value="OUT">Pulang</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-zinc-300 mb-1">
                    Pembayaran
                  </label>
                  <select
                    value={editPaid ? 'PAID' : 'UNPAID'}
                    onChange={(e) => setEditPaid(e.target.value === 'PAID')}
                    className="w-full px-3 py-2.5 rounded-2xl bg-black border border-zinc-700 text-sm font-bold text-white"
                  >
                    <option value="UNPAID">Belum Lunas</option>
                    <option value="PAID">Lunas</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPlayer(null)}
                  className="flex-1 py-3 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-bold text-xs cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-3 rounded-full bg-gradient-to-b from-[#FDE047] to-[#EAB308] text-black font-black text-xs border-b-4 border-[#A16207] cursor-pointer shadow-lg"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </aside>
  );
}
