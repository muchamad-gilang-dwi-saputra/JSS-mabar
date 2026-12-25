'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  CalendarPlus,
  Plus,
  Trash2,
  X,
  Calendar,
  Clock,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Check,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Session } from '@/types/mabar';

type ExtendedSession = Session & { is_hidden?: boolean };

interface TimeSlotItem {
  startTime: string;
  endTime: string;
  court: string;
}

interface ScheduleRowItem {
  play_date: string;
  slots: TimeSlotItem[];
}

interface ScheduleModalProps {
  show: boolean;
  onClose: () => void;
  sessions: Session[];
  hiddenSessionIds?: string[];
  onToggleHideSession?: (session: Session) => Promise<void> | void;
  onSaveBulkSchedules: (
    items: { play_date: string; title: string }[],
  ) => Promise<void> | void;
  onDeleteSession: (sessionId: string) => Promise<void> | void;
}

const HARI_INDONESIA = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

const HARI_SINGKAT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

const BULAN_INDONESIA = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const BULAN_SINGKAT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const COURT_OPTIONS = ['Lap 1', 'Lap 2', 'Lap 3'];

const TIME_PRESETS = [
  { label: '19.00 – 21.00', start: '19:00', end: '21:00' },
  { label: '19.00 – 22.00', start: '19:00', end: '22:00' },
  { label: '20.00 – 22.00', start: '20:00', end: '22:00' },
  { label: '20.00 – 23.00', start: '20:00', end: '23:00' },
];

const HOURS_LIST = Array.from({ length: 24 }, (_, i) =>
  String(i).padStart(2, '0'),
);

const MINUTES_LIST = Array.from({ length: 12 }, (_, i) =>
  String(i * 5).padStart(2, '0'),
);

function parseLocalDate(dateStr: string): Date {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return new Date();
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function toYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getIndonesianDayName(dateStr: string): string {
  if (!dateStr) return '-';
  const dateObj = parseLocalDate(dateStr);
  return HARI_INDONESIA[dateObj.getDay()] ?? '-';
}

function formatPrettyDate(dateStr: string): string {
  if (!dateStr) return 'Pilih Tanggal';
  const d = parseLocalDate(dateStr);
  return `${d.getDate()} ${BULAN_SINGKAT[d.getMonth()]} ${d.getFullYear()}`;
}

function formatTimeWithDot(time24: string): string {
  return (time24 || '19:00').replace(':', '.');
}

function readHiddenSessionsFromStorage(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem('jss_hidden_sessions');
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

/* ============================================================================
 * 1. MODERN CUSTOM CALENDAR PICKER
 * ========================================================================== */
function ModernDatePicker({
  value,
  onChange,
  isOpen,
  onToggle,
}: {
  value: string;
  onChange: (newYmd: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const selectedDate = parseLocalDate(value);
  const [viewYear, setViewYear] = useState(selectedDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(selectedDate.getMonth());

  const todayYmd = toYMD(new Date());

  const getQuickDates = () => {
    const base = new Date();
    const items: { label: string; ymd: string }[] = [];
    for (let i = 0; i < 4; i++) {
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
      const label =
        i === 0
          ? 'Hari Ini'
          : i === 1
          ? 'Besok'
          : `${HARI_SINGKAT[d.getDay()]}, ${d.getDate()}`;
      items.push({ label, ymd: toYMD(d) });
    }
    return items;
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const calendarCells: (number | null)[] = [
    ...Array.from({ length: firstDayOfMonth }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const handleSelectDay = (dayNum: number) => {
    const chosen = new Date(viewYear, viewMonth, dayNum);
    onChange(toYMD(chosen));
    onToggle();
  };

  return (
    <div className="space-y-2.5">
      <button
        type="button"
        onClick={onToggle}
        className={`w-full px-4 py-3.5 rounded-2xl border-2 transition flex items-center justify-between gap-3 cursor-pointer ${
          isOpen
            ? 'bg-[#364161] border-[#FDE047] shadow-[0_0_18px_rgba(245,184,46,0.32)]'
            : 'bg-[#2E3752] hover:bg-[#35405E] border-slate-400/60 shadow-[inset_0_2px_6px_rgba(0,0,0,0.35)]'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-2xl bg-gradient-to-b from-[#FEF08A] to-[#EAB308] text-black flex items-center justify-center shrink-0 shadow">
            <Calendar className="w-5 h-5" />
          </span>
          <div className="text-left min-w-0">
            <p className="text-base font-black text-white truncate">
              {formatPrettyDate(value)}
            </p>
            <p className="text-xs sm:text-sm font-bold text-[#FDE047]">
              Hari {getIndonesianDayName(value)}
            </p>
          </div>
        </div>

        <ChevronDown
          className={`w-5 h-5 text-slate-200 transition-transform shrink-0 ${
            isOpen ? 'rotate-180 text-[#FDE047]' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="p-4 sm:p-5 rounded-[26px] bg-gradient-to-b from-[#1A2133] to-[#111624] border-2 border-[#FDE047]/65 shadow-[0_18px_40px_rgba(0,0,0,0.9)] space-y-3.5">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {getQuickDates().map((q) => {
              const active = value === q.ymd;
              return (
                <button
                  key={q.ymd}
                  type="button"
                  onClick={() => {
                    const parsed = parseLocalDate(q.ymd);
                    setViewYear(parsed.getFullYear());
                    setViewMonth(parsed.getMonth());
                    onChange(q.ymd);
                    onToggle();
                  }}
                  className={`px-3.5 py-2 rounded-full text-xs font-black border whitespace-nowrap transition cursor-pointer ${
                    active
                      ? 'bg-gradient-to-b from-[#FEF08A] to-[#EAB308] text-black border-yellow-200'
                      : 'bg-[#283149] text-slate-100 border-slate-500/50 hover:border-[#FDE047]'
                  }`}
                >
                  {q.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between px-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="w-9 h-9 rounded-full bg-[#2B344D] hover:bg-[#3A4666] text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <span className="text-sm sm:text-base font-black tracking-wide text-white">
              {BULAN_INDONESIA[viewMonth]} {viewYear}
            </span>

            <button
              type="button"
              onClick={handleNextMonth}
              className="w-9 h-9 rounded-full bg-[#2B344D] hover:bg-[#3A4666] text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center">
            {HARI_SINGKAT.map((h, i) => (
              <span
                key={h}
                className={`text-xs font-black ${
                  i === 0 ? 'text-rose-300' : 'text-slate-300'
                }`}
              >
                {h}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((dayNum, idx) => {
              if (!dayNum) {
                return <div key={`empty-${idx}`} className="h-11" />;
              }
              const cellYmd = toYMD(new Date(viewYear, viewMonth, dayNum));
              const isSelected = cellYmd === value;
              const isToday = cellYmd === todayYmd;

              return (
                <button
                  key={cellYmd}
                  type="button"
                  onClick={() => handleSelectDay(dayNum)}
                  className={`h-11 rounded-2xl text-sm font-black transition cursor-pointer flex items-center justify-center ${
                    isSelected
                      ? 'bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#EAB308] text-black border border-yellow-200 shadow-[0_3px_10px_rgba(245,184,46,0.45)]'
                      : isToday
                      ? 'bg-[#2E3752] text-[#FDE047] border border-[#FDE047]/70'
                      : 'bg-[#22293D]/80 hover:bg-[#333D59] text-white'
                  }`}
                >
                  {dayNum}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 2. MODERN SCROLL WHEEL TIME PICKER (DRUM JAM & MENIT)
 * ========================================================================== */
function ScrollWheelColumn({
  label,
  items,
  selectedValue,
  onSelect,
}: {
  label: string;
  items: string[];
  selectedValue: string;
  onSelect: (val: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isProgrammaticScroll = useRef(false);
  const scrollTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ITEM_HEIGHT = 44;

  useEffect(() => {
    const idx = items.indexOf(selectedValue);
    if (idx >= 0 && containerRef.current) {
      isProgrammaticScroll.current = true;
      containerRef.current.scrollTop = idx * ITEM_HEIGHT;
      const timer = setTimeout(() => {
        isProgrammaticScroll.current = false;
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [selectedValue, items]);

  const handleScroll = () => {
    if (isProgrammaticScroll.current || !containerRef.current) return;
    if (scrollTimeout.current) clearTimeout(scrollTimeout.current);
    scrollTimeout.current = setTimeout(() => {
      if (!containerRef.current) return;
      const rawIndex = Math.round(containerRef.current.scrollTop / ITEM_HEIGHT);
      const clampedIndex = Math.max(0, Math.min(items.length - 1, rawIndex));
      const nextVal = items[clampedIndex];
      if (nextVal && nextVal !== selectedValue) {
        onSelect(nextVal);
      }
    }, 60);
  };

  const handleItemClick = (val: string, idx: number) => {
    onSelect(val);
    if (containerRef.current) {
      isProgrammaticScroll.current = true;
      containerRef.current.scrollTo({
        top: idx * ITEM_HEIGHT,
        behavior: 'smooth',
      });
      setTimeout(() => {
        isProgrammaticScroll.current = false;
      }, 250);
    }
  };

  return (
    <div className="flex flex-col items-center">
      <span className="text-[11px] font-black uppercase tracking-wider text-slate-300 mb-1.5">
        {label}
      </span>

      <div className="relative w-full h-[176px] rounded-2xl bg-[#0D111C] border border-slate-500/50 overflow-hidden shadow-[inset_0_4px_14px_rgba(0,0,0,0.85)]">
        <div className="pointer-events-none absolute inset-x-1.5 top-[66px] h-[44px] rounded-xl bg-gradient-to-b from-[#FEF08A]/25 to-[#EAB308]/20 border-2 border-[#FDE047]/80 shadow-[0_0_15px_rgba(245,184,46,0.28)] z-10" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-11 bg-gradient-to-b from-[#0D111C] to-transparent z-10" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-11 bg-gradient-to-t from-[#0D111C] to-transparent z-10" />

        <div
          ref={containerRef}
          onScroll={handleScroll}
          className="h-full overflow-y-auto snap-y snap-mandatory pt-[66px] pb-[66px] scroll-smooth [scrollbar-width:thin]"
        >
          {items.map((item, idx) => {
            const isSelected = item === selectedValue;
            return (
              <button
                key={item}
                type="button"
                onClick={() => handleItemClick(item, idx)}
                className={`w-full h-[44px] snap-center flex items-center justify-center transition cursor-pointer ${
                  isSelected
                    ? 'text-lg font-black text-[#FDE047] scale-110'
                    : 'text-sm font-bold text-slate-400 hover:text-white'
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ModernTimeButton({
  label,
  value,
  isOpen,
  onToggle,
  onChange,
}: {
  label: string;
  value: string;
  isOpen: boolean;
  onToggle: () => void;
  onChange: (newTime: string) => void;
}) {
  const [hour = '19', minute = '00'] = (value || '19:00').split(':');

  return (
    <div className="relative">
      <span className="block text-xs font-black uppercase tracking-wider text-slate-200 mb-1.5">
        {label}
      </span>
      <button
        type="button"
        onClick={onToggle}
        className={`w-full px-4 py-3 rounded-2xl border-2 transition flex items-center justify-between gap-2 cursor-pointer ${
          isOpen
            ? 'bg-[#364161] border-[#FDE047] text-[#FDE047] shadow-[0_0_15px_rgba(245,184,46,0.28)]'
            : 'bg-[#2E3752] hover:bg-[#35405E] border-slate-400/60 text-white'
        }`}
      >
        <span className="flex items-center gap-2 text-sm sm:text-base font-black">
          <Clock className="w-4 h-4 text-[#FDE047]" />
          {formatTimeWithDot(value)} WIB
        </span>
        <ChevronDown
          className={`w-4 h-4 transition-transform ${
            isOpen ? 'rotate-180 text-[#FDE047]' : 'text-slate-300'
          }`}
        />
      </button>

      {isOpen && (
        <div className="mt-2.5 p-3.5 rounded-2xl bg-gradient-to-b from-[#1A2133] to-[#111624] border-2 border-[#FDE047]/65 shadow-[0_14px_32px_rgba(0,0,0,0.92)] space-y-3">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <ScrollWheelColumn
              label="Jam"
              items={HOURS_LIST}
              selectedValue={hour}
              onSelect={(newH) => onChange(`${newH}:${minute}`)}
            />

            <span className="text-xl font-black text-[#FDE047] pt-5">:</span>

            <ScrollWheelColumn
              label="Menit"
              items={MINUTES_LIST}
              selectedValue={minute}
              onSelect={(newM) => onChange(`${hour}:${newM}`)}
            />
          </div>

          <button
            type="button"
            onClick={onToggle}
            className="w-full py-2 rounded-full bg-gradient-to-b from-[#FEF08A] to-[#EAB308] text-black text-xs font-black border border-yellow-200 cursor-pointer shadow"
          >
            Selesai ({hour}.{minute} WIB)
          </button>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 3. MAIN SCHEDULE MODAL
 * ========================================================================== */
export function ScheduleModal({
  show,
  onClose,
  sessions,
  hiddenSessionIds,
  onToggleHideSession,
  onSaveBulkSchedules,
  onDeleteSession,
}: ScheduleModalProps) {
  const [rows, setRows] = useState<ScheduleRowItem[]>([
    {
      play_date: toYMD(new Date()),
      slots: [{ startTime: '19:00', endTime: '22:00', court: 'Lap 1' }],
    },
  ]);
  const [saving, setSaving] = useState(false);
  const [activePicker, setActivePicker] = useState<string | null>(null);
  const [scheduleTab, setScheduleTab] = useState<'ACTIVE' | 'ARCHIVED' | 'ALL'>(
    'ACTIVE',
  );
  const [localHiddenIds, setLocalHiddenIds] = useState<string[]>(
    readHiddenSessionsFromStorage,
  );

  useEffect(() => {
    const syncFromStorage = () => {
      setLocalHiddenIds(readHiddenSessionsFromStorage());
    };

    window.addEventListener('storage', syncFromStorage);
    window.addEventListener('jss-hidden-sessions-updated', syncFromStorage);
    return () => {
      window.removeEventListener('storage', syncFromStorage);
      window.removeEventListener(
        'jss-hidden-sessions-updated',
        syncFromStorage,
      );
    };
  }, []);

  if (!show) return null;

  const todayYmd = toYMD(new Date());

  const isSessionHidden = (s: ExtendedSession): boolean => {
    if (hiddenSessionIds) return hiddenSessionIds.includes(s.id);
    if (typeof s.is_hidden === 'boolean') return s.is_hidden;
    return localHiddenIds.includes(s.id);
  };

  const handleToggleHide = async (s: ExtendedSession) => {
    if (onToggleHideSession) {
      await onToggleHideSession(s);
      return;
    }
    const next = localHiddenIds.includes(s.id)
      ? localHiddenIds.filter((id) => id !== s.id)
      : [...localHiddenIds, s.id];
    setLocalHiddenIds(next);
    try {
      localStorage.setItem('jss_hidden_sessions', JSON.stringify(next));
      window.dispatchEvent(new Event('jss-hidden-sessions-updated'));
    } catch {
      // ignore storage error
    }
  };

  const togglePicker = (key: string) => {
    setActivePicker((prev) => (prev === key ? null : key));
  };

  const handleAddRow = () => {
    setRows((prev) => [
      ...prev,
      {
        play_date: toYMD(new Date()),
        slots: [{ startTime: '19:00', endTime: '22:00', court: 'Lap 1' }],
      },
    ]);
    setActivePicker(null);
  };

  const handleRemoveRow = (rowIndex: number) => {
    setRows((prev) => prev.filter((_, i) => i !== rowIndex));
    setActivePicker(null);
  };

  const handleDateChange = (rowIndex: number, newDate: string) => {
    setRows((prev) =>
      prev.map((row, i) =>
        i === rowIndex ? { ...row, play_date: newDate } : row,
      ),
    );
  };

  const handleAddSlot = (rowIndex: number) => {
    setRows((prev) =>
      prev.map((row, i) => {
        if (i !== rowIndex) return row;
        const nextCourtNum = Math.min(row.slots.length + 1, 3);
        return {
          ...row,
          slots: [
            ...row.slots,
            {
              startTime: '19:00',
              endTime: '22:00',
              court: `Lap ${nextCourtNum}`,
            },
          ],
        };
      }),
    );
  };

  const handleRemoveSlot = (rowIndex: number, slotIndex: number) => {
    setRows((prev) =>
      prev.map((row, i) => {
        if (i !== rowIndex) return row;
        return {
          ...row,
          slots: row.slots.filter((_, sIdx) => sIdx !== slotIndex),
        };
      }),
    );
  };

  const handleSlotChange = (
    rowIndex: number,
    slotIndex: number,
    field: keyof TimeSlotItem,
    value: string,
  ) => {
    setRows((prev) =>
      prev.map((row, i) => {
        if (i !== rowIndex) return row;
        return {
          ...row,
          slots: row.slots.map((slot, sIdx) =>
            sIdx === slotIndex ? { ...slot, [field]: value } : slot,
          ),
        };
      }),
    );
  };

  const applyTimePreset = (
    rowIndex: number,
    slotIndex: number,
    start: string,
    end: string,
  ) => {
    setRows((prev) =>
      prev.map((row, i) => {
        if (i !== rowIndex) return row;
        return {
          ...row,
          slots: row.slots.map((slot, sIdx) =>
            sIdx === slotIndex
              ? { ...slot, startTime: start, endTime: end }
              : slot,
          ),
        };
      }),
    );
    setActivePicker(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const valid = rows.filter((r) => r.play_date.trim() && r.slots.length > 0);
    if (valid.length === 0) return;

    setSaving(true);
    await onSaveBulkSchedules(
      valid.map((v) => ({
        play_date: v.play_date,
        title: v.slots
          .map(
            (s) =>
              `Jam ${formatTimeWithDot(s.startTime)} - ${formatTimeWithDot(s.endTime)} (${s.court})`,
          )
          .join(' • '),
      })),
    );
    setSaving(false);
  };

  const sortedExisting = [...(sessions as ExtendedSession[])].sort((a, b) =>
    a.play_date.localeCompare(b.play_date),
  );

  const activeSessions = sortedExisting.filter(
    (s) => !isSessionHidden(s) && s.play_date >= todayYmd,
  );
  const archivedSessions = sortedExisting.filter(
    (s) => isSessionHidden(s) || s.play_date < todayYmd,
  );

  const displayedSessions =
    scheduleTab === 'ACTIVE'
      ? activeSessions
      : scheduleTab === 'ARCHIVED'
      ? archivedSessions
      : sortedExisting;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-2xl my-auto p-5 sm:p-7 rounded-[36px] bg-gradient-to-b from-[#252D42] via-[#191F30] to-[#111522] border-2 border-[#FDE047]/80 border-b-[6px] border-b-black shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),0_25px_60px_rgba(0,0,0,0.95)] space-y-5">
        {/* Header Modal */}
        <div className="flex items-center justify-between border-b border-slate-600/50 pb-4">
          <h3 className="font-black text-lg sm:text-xl text-white flex items-center gap-3">
            <span className="w-11 h-11 rounded-full bg-gradient-to-b from-[#FEF08A] to-[#EAB308] text-black flex items-center justify-center shadow">
              <CalendarPlus className="w-5 h-5" />
            </span>
            Kelola &amp; Input Jadwal Mabar
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-[#2E3752] hover:bg-rose-500 text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Input Jadwal Modern */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-4 max-h-[55vh] overflow-y-auto pr-1">
            {rows.map((row, idx) => {
              const autoDayName = getIndonesianDayName(row.play_date);
              return (
                <div
                  key={idx}
                  className="p-4 sm:p-5 rounded-[28px] bg-gradient-to-b from-[#22293F] to-[#181E2E] border border-slate-400/50 space-y-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.18)]"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="px-3.5 py-1 rounded-full bg-gradient-to-b from-[#FEF08A] to-[#EAB308] text-black text-xs font-black uppercase tracking-wider">
                        Jadwal #{idx + 1}
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/50 text-xs font-black text-emerald-200">
                        <Sparkles className="w-3.5 h-3.5" />
                        {autoDayName}
                      </span>
                    </div>

                    {rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(idx)}
                        className="text-xs sm:text-sm font-bold text-rose-300 hover:text-rose-200 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                        Hapus
                      </button>
                    )}
                  </div>

                  {/* 1. Modern Date Picker */}
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-slate-200 mb-2">
                      Tanggal Main
                    </label>
                    <ModernDatePicker
                      value={row.play_date}
                      onChange={(newDate) => handleDateChange(idx, newDate)}
                      isOpen={activePicker === `date-${idx}`}
                      onToggle={() => togglePicker(`date-${idx}`)}
                    />
                  </div>

                  {/* 2. Modern Time & Court Slots */}
                  <div className="space-y-3 pt-1">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-xs font-black uppercase tracking-wider text-slate-200">
                        Sesi Jam &amp; Lapangan
                      </label>
                      <button
                        type="button"
                        onClick={() => handleAddSlot(idx)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-b from-[#343F5C] to-[#232B40] hover:from-[#3F4D70] border border-slate-400/50 text-xs font-black text-[#FDE047] cursor-pointer shadow"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Tambah Lapangan
                      </button>
                    </div>

                    {row.slots.map((slot, sIdx) => (
                      <div
                        key={sIdx}
                        className="p-3.5 sm:p-4 rounded-[24px] bg-[#141927] border border-slate-500/45 space-y-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 overflow-x-auto pb-1">
                            {TIME_PRESETS.map((preset) => {
                              const isPresetActive =
                                slot.startTime === preset.start &&
                                slot.endTime === preset.end;
                              return (
                                <button
                                  key={preset.label}
                                  type="button"
                                  onClick={() =>
                                    applyTimePreset(
                                      idx,
                                      sIdx,
                                      preset.start,
                                      preset.end,
                                    )
                                  }
                                  className={`px-3.5 py-2 rounded-full text-xs font-black border whitespace-nowrap transition cursor-pointer ${
                                    isPresetActive
                                      ? 'bg-gradient-to-b from-[#FEF08A] to-[#EAB308] text-black border-yellow-200'
                                      : 'bg-[#262F47] text-slate-200 border-slate-500/50 hover:border-[#FDE047]'
                                  }`}
                                >
                                  {preset.label}
                                </button>
                              );
                            })}
                          </div>

                          {row.slots.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveSlot(idx, sIdx)}
                              title="Hapus sesi ini"
                              className="w-8 h-8 rounded-full bg-[#2A334D] hover:bg-rose-500 text-rose-200 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <ModernTimeButton
                            label="Jam Mulai"
                            value={slot.startTime}
                            isOpen={activePicker === `start-${idx}-${sIdx}`}
                            onToggle={() =>
                              togglePicker(`start-${idx}-${sIdx}`)
                            }
                            onChange={(val) =>
                              handleSlotChange(idx, sIdx, 'startTime', val)
                            }
                          />

                          <ModernTimeButton
                            label="Jam Selesai"
                            value={slot.endTime}
                            isOpen={activePicker === `end-${idx}-${sIdx}`}
                            onToggle={() => togglePicker(`end-${idx}-${sIdx}`)}
                            onChange={(val) =>
                              handleSlotChange(idx, sIdx, 'endTime', val)
                            }
                          />
                        </div>

                        <div>
                          <span className="block text-xs font-black uppercase tracking-wider text-slate-200 mb-2">
                            Pilih Lapangan
                          </span>
                          <div className="grid grid-cols-3 gap-2.5">
                            {COURT_OPTIONS.map((courtName) => {
                              const activeCourt = slot.court === courtName;
                              return (
                                <button
                                  key={courtName}
                                  type="button"
                                  onClick={() =>
                                    handleSlotChange(
                                      idx,
                                      sIdx,
                                      'court',
                                      courtName,
                                    )
                                  }
                                  className={`py-3 px-3 rounded-2xl text-sm font-black border border-b-[3px] transition flex items-center justify-center gap-1.5 cursor-pointer ${
                                    activeCourt
                                      ? 'bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#EAB308] text-black border-yellow-200 border-b-[#92400E] shadow-[0_4px_12px_rgba(245,184,46,0.35)]'
                                      : 'bg-[#262F47] hover:bg-[#313D5C] text-slate-100 border-slate-500/50 border-b-black'
                                  }`}
                                >
                                  {activeCourt && (
                                    <Check className="w-4 h-4 shrink-0" />
                                  )}
                                  <span>{courtName}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handleAddRow}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-gradient-to-b from-[#343F5C] to-[#20273B] hover:from-[#3F4D70] border border-slate-400/50 border-b-[3px] border-b-black text-sm font-black text-white cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#FDE047]" />
              Tambah Tanggal
            </button>

            <button
              type="submit"
              disabled={saving}
              className="px-7 py-3 rounded-full bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#EAB308] hover:brightness-105 text-black font-black text-sm border border-yellow-200 border-b-4 border-b-[#92400E] active:border-b-0 active:translate-y-[2px] cursor-pointer shadow-[inset_0_1px_1px_rgba(255,255,255,0.8),0_8px_20px_rgba(245,184,46,0.35)]"
            >
              {saving ? 'Menyimpan...' : 'Simpan Jadwal'}
            </button>
          </div>
        </form>

        {/* Daftar Jadwal Terdaftar dengan Tab Filter Aktif vs Selesai/Hide */}
        {sortedExisting.length > 0 && (
          <div className="pt-4 border-t border-slate-600/50 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-black uppercase tracking-wider text-slate-200">
                Jadwal Terdaftar ({displayedSessions.length})
              </p>

              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: 'ACTIVE', label: `Tampil (${activeSessions.length})` },
                    {
                      id: 'ARCHIVED',
                      label: `Selesai / Hide (${archivedSessions.length})`,
                    },
                    { id: 'ALL', label: `Semua (${sortedExisting.length})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setScheduleTab(tab.id)}
                    className={`px-3 py-1 rounded-full text-[11px] font-black border transition cursor-pointer ${
                      scheduleTab === tab.id
                        ? 'bg-gradient-to-b from-[#FEF08A] to-[#EAB308] text-black border-yellow-200'
                        : 'bg-[#283149] text-slate-200 border-slate-500/50 hover:border-[#FDE047]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {displayedSessions.length === 0 ? (
              <p className="text-xs font-semibold text-slate-300 text-center py-4 bg-[#192030] rounded-2xl border border-slate-600/40">
                Tidak ada jadwal pada kategori ini.
              </p>
            ) : (
              <div className="max-h-[240px] overflow-y-auto space-y-2.5 pr-1">
                {displayedSessions.map((s) => {
                  const isPast = s.play_date < todayYmd;
                  const hidden = isSessionHidden(s);

                  return (
                    <div
                      key={s.id}
                      className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition ${
                        hidden || isPast
                          ? 'bg-[#151A28]/80 border-slate-600/40 opacity-85'
                          : 'bg-[#1E2538] border-slate-500/45'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-black text-white flex flex-wrap items-center gap-1.5">
                          <Calendar className="w-4 h-4 text-[#FDE047] shrink-0" />
                          <span>{s.play_date}</span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#2E3752] text-xs font-black text-[#FDE047]">
                            {getIndonesianDayName(s.play_date)}
                          </span>
                          {isPast && (
                            <span className="px-2 py-0.5 rounded-full bg-slate-600/60 text-[10px] font-black text-slate-200">
                              Selesai
                            </span>
                          )}
                          {hidden && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-500/25 border border-amber-400/50 text-[10px] font-black text-amber-200">
                              Disembunyikan
                            </span>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm font-semibold text-slate-200 truncate flex items-center gap-1.5 mt-1">
                          <Clock className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                          {s.title || 'Mabar JSS'}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleHide(s)}
                          title={
                            hidden
                              ? 'Tampilkan kembali ke member'
                              : 'Sembunyikan dari member (data tetap aman)'
                          }
                          className={`px-3 h-10 rounded-full border text-xs font-black flex items-center gap-1.5 transition cursor-pointer ${
                            hidden
                              ? 'bg-emerald-500/20 hover:bg-emerald-500/35 border-emerald-400/60 text-emerald-200'
                              : 'bg-[#2E3752] hover:bg-amber-500/30 border-slate-400/50 text-amber-200'
                          }`}
                        >
                          {hidden ? (
                            <>
                              <Eye className="w-4 h-4" />
                              <span className="hidden sm:inline">Tampilkan</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-4 h-4" />
                              <span className="hidden sm:inline">Hide</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteSession(s.id)}
                          title="Hapus jadwal permanen"
                          className="w-10 h-10 rounded-full bg-[#2E3752] hover:bg-rose-500 border border-slate-400/50 text-rose-200 hover:text-white flex items-center justify-center transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
