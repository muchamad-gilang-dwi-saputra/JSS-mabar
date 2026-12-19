'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  CalendarPlus,
  X,
  Calendar,
  Clock,
  Trash2,
  Plus,
  Pencil,
  ChevronDown,
  Check,
} from 'lucide-react';
import { Session } from '@/types/mabar';

interface ParsedScheduleItem {
  play_date: string;
  title: string;
}

interface SlotInput {
  startTime: string;
  endTime: string;
  court: number;
}

interface ScheduleModalProps {
  show: boolean;
  onClose: () => void;
  sessions: Session[];
  onSaveBulkSchedules: (items: ParsedScheduleItem[]) => Promise<void>;
  onDeleteSession: (sessionId: string) => Promise<void>;
}

const COURT_OPTIONS = [1, 2, 3] as const;
const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = ['00', '15', '30', '45'] as const;

const TIME_PRESETS = [
  { label: '18.00 – 21.00', start: '18:00', end: '21:00' },
  { label: '19.00 – 21.00', start: '19:00', end: '21:00' },
  { label: '20.30 – 22.30', start: '20:30', end: '22:30' },
] as const;

function getIndonesianDayName(dateStr: string): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('id-ID', { weekday: 'long' });
}

function getDurationLabel(startTime: string, endTime: string): string {
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return '';

  let diffMins = eh * 60 + em - (sh * 60 + sm);
  if (diffMins <= 0) diffMins += 24 * 60;

  const hrs = Math.floor(diffMins / 60);
  const mins = diffMins % 60;
  if (hrs > 0 && mins > 0) return `${hrs} Jam ${mins} Mnt`;
  if (hrs > 0) return `${hrs} Jam`;
  return `${mins} Menit`;
}

function parseTitleToSlots(title: string | null): SlotInput[] {
  if (!title) return [{ startTime: '19:00', endTime: '21:00', court: 1 }];

  const parts = title
    .split('•')
    .map((p) => p.trim())
    .filter(Boolean);

  const parsed: SlotInput[] = [];
  for (const part of parts) {
    const match = part.match(
      /^(?:jam\s*)?(\d{1,2})[.:](\d{2})\s*[-–]\s*(\d{1,2})[.:](\d{2})\s*\((?:lap\.?\s*)?([123])\)$/i
    );
    if (match) {
      const startTime = `${match[1].padStart(2, '0')}:${match[2]}`;
      const endTime = `${match[3].padStart(2, '0')}:${match[4]}`;
      const court = Number(match[5]);
      parsed.push({ startTime, endTime, court });
    }
  }

  return parsed.length > 0 ? parsed : [{ startTime: '19:00', endTime: '21:00', court: 1 }];
}

function ModernTimePicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const activeHourRef = useRef<HTMLButtonElement>(null);

  const [selectedHour = '19', selectedMinute = '00'] = value.split(':');

  useEffect(() => {
    if (!open) return;
    activeHourRef.current?.scrollIntoView({ block: 'center', behavior: 'instant' });

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  return (
    <div ref={containerRef} className="relative flex-1">
      <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">
        {label}
      </span>

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full px-3 py-2 rounded-xl bg-zinc-950 border transition flex items-center justify-between gap-2 cursor-pointer ${
          open
            ? 'border-[#F5B82E] shadow-[0_0_15px_rgba(245,184,46,0.25)]'
            : 'border-zinc-700 hover:border-zinc-500'
        }`}
      >
        <div className="flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 text-[#F5B82E] shrink-0" />
          <div className="flex items-center gap-1 font-mono text-sm font-black tracking-tight">
            <span className="px-1.5 py-0.5 rounded-md bg-zinc-900 text-white border border-zinc-800">
              {selectedHour}
            </span>
            <span className="text-[#F5B82E] animate-pulse">:</span>
            <span className="px-1.5 py-0.5 rounded-md bg-zinc-900 text-[#F5B82E] border border-zinc-800">
              {selectedMinute}
            </span>
          </div>
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 text-zinc-400 transition-transform ${
            open ? 'rotate-180 text-[#F5B82E]' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 mt-2 z-50 w-56 p-3 rounded-2xl bg-[#0D0D11] border-2 border-[#F5B82E]/70 shadow-[0_18px_45px_rgba(0,0,0,0.95)] space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            {/* KOLOM JAM */}
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-zinc-400 text-center pb-1.5 border-b border-zinc-800">
                Jam
              </p>
              <div className="mt-1.5 max-h-40 overflow-y-auto space-y-1 pr-1">
                {HOURS.map((hr) => {
                  const isActive = hr === selectedHour;
                  return (
                    <button
                      key={hr}
                      ref={isActive ? activeHourRef : undefined}
                      type="button"
                      onClick={() => onChange(`${hr}:${selectedMinute}`)}
                      className={`w-full py-1.5 rounded-lg font-mono text-xs font-black transition cursor-pointer ${
                        isActive
                          ? 'bg-[#F5B82E] text-black shadow'
                          : 'text-zinc-300 hover:bg-zinc-900 hover:text-white'
                      }`}
                    >
                      {hr}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* KOLOM MENIT */}
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-zinc-400 text-center pb-1.5 border-b border-zinc-800">
                Menit
              </p>
              <div className="mt-1.5 space-y-1">
                {MINUTES.map((min) => {
                  const isActive = min === selectedMinute;
                  return (
                    <button
                      key={min}
                      type="button"
                      onClick={() => {
                        onChange(`${selectedHour}:${min}`);
                        setOpen(false);
                      }}
                      className={`w-full py-2 rounded-lg font-mono text-xs font-black transition cursor-pointer ${
                        isActive
                          ? 'bg-white text-black shadow'
                          : 'text-zinc-300 hover:bg-zinc-900 hover:text-white'
                      }`}
                    >
                      :{min}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-full py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-black text-[#F5B82E] flex items-center justify-center gap-1 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            Pilih {selectedHour}.{selectedMinute}
          </button>
        </div>
      )}
    </div>
  );
}

export function ScheduleModal({
  show,
  onClose,
  sessions,
  onSaveBulkSchedules,
  onDeleteSession,
}: ScheduleModalProps) {
  const todayStr = new Date().toLocaleDateString('en-CA');
  const [manualDate, setManualDate] = useState<string>(todayStr);
  const [slots, setSlots] = useState<SlotInput[]>([
    { startTime: '19:00', endTime: '21:00', court: 1 },
  ]);
  const [saving, setSaving] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string>('');

  if (!show) return null;

  const autoDayName = getIndonesianDayName(manualDate);

  const handleSlotChange = <K extends keyof SlotInput>(
    index: number,
    field: K,
    value: SlotInput[K]
  ) => {
    setSlots((prev) =>
      prev.map((slot, idx) => (idx === index ? { ...slot, [field]: value } : slot))
    );
  };

  const applyPresetToSlot = (index: number, start: string, end: string) => {
    setSlots((prev) =>
      prev.map((slot, idx) =>
        idx === index ? { ...slot, startTime: start, endTime: end } : slot
      )
    );
  };

  const handleAddSlot = () => {
    const nextCourtNum = Math.min(slots.length + 1, 3);
    setSlots((prev) => [
      ...prev,
      { startTime: '20:30', endTime: '22:30', court: nextCourtNum },
    ]);
  };

  const handleRemoveSlot = (index: number) => {
    if (slots.length <= 1) return;
    setSlots((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleEditSession = (session: Session) => {
    setFeedback('');
    setManualDate(session.play_date);
    setSlots(parseTitleToSlots(session.title));
  };

  const handleSaveManual = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    if (!manualDate) return;

    const validSlots = slots.filter((s) => s.startTime && s.endTime);
    const formattedTitle =
      validSlots.length > 0
        ? validSlots
            .map((s) => {
              const startDot = s.startTime.replace(':', '.');
              const endDot = s.endTime.replace(':', '.');
              return `Jam ${startDot} - ${endDot} (Lap ${s.court})`;
            })
            .join(' • ')
        : `Mabar JSS ${manualDate}`;

    setSaving(true);
    await onSaveBulkSchedules([
      {
        play_date: manualDate,
        title: formattedTitle,
      },
    ]);
    setSaving(false);
    setFeedback(`Jadwal hari ${autoDayName}, ${manualDate} berhasil disimpan!`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-xl p-6 rounded-3xl bg-[#08080A] border-2 border-[#F5B82E]/70 shadow-[0_0_45px_rgba(245,184,46,0.25)] space-y-5 my-auto">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div>
            <h3 className="font-black text-base sm:text-lg text-white flex items-center gap-2">
              <CalendarPlus className="w-5 h-5 text-[#F5B82E]" />
              Atur Jadwal Mabar JSS
            </h3>
            <p className="text-[11px] text-zinc-300 mt-0.5">
              Pilih tanggal (hari otomatis), atur jam mulai–selesai, dan pilih lapangan
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-zinc-900 text-zinc-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSaveManual} className="space-y-4">
          {/* TANGGAL & HARI OTOMATIS */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-7">
              <label className="block text-[11px] font-bold text-zinc-300 mb-1.5">
                Tanggal Main
              </label>
              <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#000000] border border-zinc-700 focus-within:border-[#F5B82E]">
                <Calendar className="w-4 h-4 text-[#F5B82E] shrink-0" />
                <input
                  type="date"
                  required
                  value={manualDate}
                  onChange={(e) => setManualDate(e.target.value)}
                  className="w-full bg-transparent text-base sm:text-sm font-bold text-white focus:outline-none [color-scheme:dark]"
                />
              </div>
            </div>

            <div className="sm:col-span-5">
              <label className="block text-[11px] font-bold text-zinc-300 mb-1.5">
                Hari (Otomatis)
              </label>
              <div className="px-3.5 py-2.5 rounded-xl bg-[#F5B82E]/10 border border-[#F5B82E]/50 flex items-center justify-between">
                <span className="text-sm font-black text-[#F5B82E] capitalize">
                  {autoDayName}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-black/70 text-zinc-300">
                  Auto
                </span>
              </div>
            </div>
          </div>

          {/* JAM MULAI, JAM SELESAI & PILIHAN LAPANGAN 1, 2, 3 */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-zinc-300">
                Jam Mulai – Selesai &amp; Pilihan Lapangan
              </label>
              <button
                type="button"
                onClick={handleAddSlot}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-[#F5B82E]/50 text-[#F5B82E] text-[11px] font-black cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Sesi
              </button>
            </div>

            {slots.map((slot, idx) => {
              const duration = getDurationLabel(slot.startTime, slot.endTime);
              return (
                <div
                  key={idx}
                  className="p-3.5 rounded-2xl bg-[#000000] border border-zinc-800 space-y-3"
                >
                  {/* Header Kecil: Preset Cepat + Badge Durasi + Hapus Sesi */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {TIME_PRESETS.map((preset) => {
                        const isPresetActive =
                          slot.startTime === preset.start && slot.endTime === preset.end;
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => applyPresetToSlot(idx, preset.start, preset.end)}
                            className={`px-2 py-1 rounded-lg text-[10px] font-extrabold border transition cursor-pointer ${
                              isPresetActive
                                ? 'bg-[#F5B82E]/20 text-[#F5B82E] border-[#F5B82E]'
                                : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-white'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {duration && (
                        <span className="px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-700 text-[10px] font-black text-zinc-200">
                          {duration}
                        </span>
                      )}
                      {slots.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSlot(idx)}
                          title="Hapus sesi ini"
                          className="p-1 rounded-lg bg-zinc-900 hover:bg-rose-500/20 border border-zinc-700 text-zinc-400 hover:text-rose-400 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Pemilih Jam Mulai & Jam Selesai Modern + Lapangan 1, 2, 3 */}
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                    <div className="flex items-center gap-2 flex-1">
                      <ModernTimePicker
                        label="Jam Mulai"
                        value={slot.startTime}
                        onChange={(val) => handleSlotChange(idx, 'startTime', val)}
                      />
                      <span className="text-zinc-500 font-black pt-4">—</span>
                      <ModernTimePicker
                        label="Jam Selesai"
                        value={slot.endTime}
                        onChange={(val) => handleSlotChange(idx, 'endTime', val)}
                      />
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-1.5 pt-1 sm:pt-0">
                      <span className="text-[11px] font-bold text-zinc-400 mr-1">Lap:</span>
                      {COURT_OPTIONS.map((num) => {
                        const active = slot.court === num;
                        return (
                          <button
                            key={num}
                            type="button"
                            onClick={() => handleSlotChange(idx, 'court', num)}
                            className={`w-9 h-9 rounded-xl text-xs font-black border transition cursor-pointer ${
                              active
                                ? 'bg-[#F5B82E] text-black border-[#FDE047] shadow-[0_0_12px_rgba(245,184,46,0.35)]'
                                : 'bg-zinc-950 text-zinc-300 border-zinc-700 hover:border-zinc-500'
                            }`}
                          >
                            {num}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 rounded-2xl bg-[#F5B82E] hover:bg-[#FACC15] text-black font-black text-xs transition cursor-pointer shadow-lg"
          >
            {saving ? 'Menyimpan Jadwal...' : 'Simpan Jadwal'}
          </button>
        </form>

        {feedback && (
          <p className="text-xs font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/40 px-3.5 py-2.5 rounded-xl">
            {feedback}
          </p>
        )}

        {/* DAFTAR JADWAL TERSIMPAN */}
        <div className="border-t border-zinc-800 pt-4 space-y-3">
          <span className="block text-xs font-black text-white">
            Jadwal Tersimpan ({sessions.length})
          </span>

          {sessions.length === 0 ? (
            <p className="text-xs text-zinc-400">Belum ada jadwal yang tersimpan.</p>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {[...sessions]
                .sort((a, b) => a.play_date.localeCompare(b.play_date))
                .map((s) => (
                  <div
                    key={s.id}
                    className="p-3 rounded-2xl bg-[#000000] border border-zinc-800 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-black text-white">
                        {new Date(s.play_date + 'T00:00:00').toLocaleDateString('id-ID', {
                          weekday: 'long',
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </p>
                      <p className="text-[11px] font-semibold text-[#F5B82E] flex items-center gap-1.5 mt-0.5 truncate">
                        <Clock className="w-3 h-3 shrink-0" />
                        {s.title || 'Jadwal Mabar JSS'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEditSession(s)}
                        title="Edit jadwal tanggal ini"
                        className="p-2 rounded-xl bg-zinc-900 hover:bg-[#F5B82E] border border-zinc-700 text-zinc-200 hover:text-black transition cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSession(s.id)}
                        title="Hapus jadwal tanggal ini"
                        className="p-2 rounded-xl bg-zinc-900 hover:bg-rose-500/20 border border-zinc-700 text-zinc-400 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
