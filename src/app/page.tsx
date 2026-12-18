"use client";

import React, {
  useState,
  useEffect,
  useCallback,
  useSyncExternalStore,
} from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  Lock,
  Unlock,
  Shuffle,
  Play,
  CheckCircle2,
  UserPlus,
  PauseCircle,
  PlayCircle,
  Trash2,
  Copy,
  Trophy,
  Users,
  Sparkles,
  LogOut,
  X,
  Swords,
  Wallet,
  BadgeCheck,
  Clock,
  ListOrdered,
  RotateCcw,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  Player,
  MatchCategory,
  StoredCategory,
  sortByPriority,
  generateSpinMatch,
  formatCategoryLabel,
  detectCategoryFromTeams,
} from "@/lib/rolling";

interface Session {
  id: string;
  play_date: string;
  title: string | null;
}

interface Match {
  id: string;
  session_id: string;
  match_number: number;
  category: StoredCategory;
  team_a: Player[];
  team_b: Player[];
  is_finished: boolean;
  status?: "QUEUED" | "PLAYING" | "FINISHED";
  court_number?: number | null;
}

const COURTS = [1, 2, 3] as const;
const emptySubscribe = () => () => {};

function Shuttlecock3D({
  className = "w-10 h-10",
  spinning = false,
}: {
  className?: string;
  spinning?: boolean;
}) {
  return (
    <motion.svg
      viewBox="0 0 100 100"
      className={className}
      animate={
        spinning
          ? { rotate: [0, 360, 720], scale: [1, 1.18, 1] }
          : { y: [0, -4, 0], rotate: [-6, -2, -6] }
      }
      transition={
        spinning
          ? { duration: 0.7, ease: "easeInOut" }
          : { duration: 3.2, repeat: Infinity, ease: "easeInOut" }
      }
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient
          id="featherGrad"
          x1="20"
          y1="10"
          x2="85"
          y2="75"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#E4E4E7" />
          <stop offset="100%" stopColor="#A1A1AA" />
        </linearGradient>
        <linearGradient
          id="goldBand"
          x1="20"
          y1="55"
          x2="55"
          y2="85"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="50%" stopColor="#F5B82E" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <radialGradient id="corkGrad" cx="35%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#D4D4D8" />
          <stop offset="100%" stopColor="#71717A" />
        </radialGradient>
      </defs>
      <path
        d="M8 72L28 60"
        stroke="#F5B82E"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M12 83L33 69"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.8"
      />
      <path
        d="M18 91L38 76"
        stroke="#F5B82E"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M44 50L56 12L67 16L52 54Z"
        fill="url(#featherGrad)"
        stroke="#000000"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M50 53L69 17L80 24L57 58Z"
        fill="url(#featherGrad)"
        stroke="#000000"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M55 57L81 27L90 36L61 63Z"
        fill="url(#featherGrad)"
        stroke="#000000"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M59 62L89 40L94 51L63 68Z"
        fill="url(#featherGrad)"
        stroke="#000000"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M40 53C47 51 58 61 62 70L55 76C50 67 41 59 34 59L40 53Z"
        fill="url(#goldBand)"
        stroke="#000000"
        strokeWidth="2.5"
      />
      <path
        d="M34 59C25 63 23 75 30 82C37 89 49 87 54 77L34 59Z"
        fill="url(#corkGrad)"
        stroke="#000000"
        strokeWidth="2.5"
      />
    </motion.svg>
  );
}

export default function JSSMabarApp() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const [selectedDate, setSelectedDate] = useState<string>("");
  const [sessions, setSessions] = useState<Session[]>([]);
  const [currentSession, setCurrentSession] = useState<Session | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);

  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [showLoginModal, setShowLoginModal] = useState<boolean>(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [logoError, setLogoError] = useState(false);
  const [showIntro, setShowIntro] = useState<boolean>(true);

  const [mainTab, setMainTab] = useState<"ARENA" | "PAYMENT">("ARENA");
  const [feePerPlayer, setFeePerPlayer] = useState<number>(15000);

  const [newName, setNewName] = useState("");
  const [newGender, setNewGender] = useState<"L" | "P">("L");
  const [arenaMode, setArenaMode] = useState<"SPIN" | "REQUEST">("SPIN");
  const [category, setCategory] = useState<MatchCategory>("AUTO");
  const [selectedCourt, setSelectedCourt] = useState<number | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinResult, setSpinResult] = useState<{
    teamA: Player[];
    teamB: Player[];
    resolvedCategory: StoredCategory;
    isRequest?: boolean;
  } | null>(null);
  const [spinCount, setSpinCount] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");

  const [reqA1, setReqA1] = useState("");
  const [reqA2, setReqA2] = useState("");
  const [reqB1, setReqB1] = useState("");
  const [reqB2, setReqB2] = useState("");

  useEffect(() => {
    queueMicrotask(() => {
      setSelectedDate(new Date().toLocaleDateString("en-CA"));
    });
  }, []);

  useEffect(() => {
    const introTimer = setTimeout(() => {
      setShowIntro(false);
    }, 2400);
    return () => clearTimeout(introTimer);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setIsAdmin(Boolean(data.session));
    });
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setIsAdmin(Boolean(session));
      },
    );
    return () => listener.subscription.unsubscribe();
  }, []);

  const fetchSessions = useCallback(async () => {
    const { data } = await supabase
      .from("sessions")
      .select("*")
      .order("play_date", { ascending: false })
      .limit(10);
    if (data) setSessions(data);
  }, []);

  const fetchSessionData = useCallback(async (date: string) => {
    if (!date) return;

    const { data: sessionData } = await supabase
      .from("sessions")
      .select("*")
      .eq("play_date", date)
      .maybeSingle();

    setCurrentSession(sessionData);
    setSpinResult(null);

    if (!sessionData) {
      setPlayers([]);
      setMatches([]);
      return;
    }

    const [{ data: playerData }, { data: matchData }] = await Promise.all([
      supabase
        .from("players")
        .select("*")
        .eq("session_id", sessionData.id)
        .order("arrival_order", { ascending: true }),
      supabase
        .from("matches")
        .select("*")
        .eq("session_id", sessionData.id)
        .order("match_number", { ascending: false }),
    ]);

    if (playerData) setPlayers(playerData as Player[]);
    if (matchData) setMatches(matchData as Match[]);
  }, []);

  useEffect(() => {
    let ignore = false;
    async function loadInitialSessions() {
      const { data } = await supabase
        .from("sessions")
        .select("*")
        .order("play_date", { ascending: false })
        .limit(10);
      if (!ignore && data) {
        setSessions(data);
      }
    }
    loadInitialSessions();
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedDate) return;

    let ignore = false;
    async function loadSessionByDate() {
      const { data: sessionData } = await supabase
        .from("sessions")
        .select("*")
        .eq("play_date", selectedDate)
        .maybeSingle();

      if (ignore) return;
      setCurrentSession(sessionData);
      setSpinResult(null);
      setSelectedCourt(null);
      setReqA1("");
      setReqA2("");
      setReqB1("");
      setReqB2("");

      if (!sessionData) {
        setPlayers([]);
        setMatches([]);
        return;
      }

      const [{ data: playerData }, { data: matchData }] = await Promise.all([
        supabase
          .from("players")
          .select("*")
          .eq("session_id", sessionData.id)
          .order("arrival_order", { ascending: true }),
        supabase
          .from("matches")
          .select("*")
          .eq("session_id", sessionData.id)
          .order("match_number", { ascending: false }),
      ]);

      if (ignore) return;
      if (playerData) setPlayers(playerData as Player[]);
      if (matchData) setMatches(matchData as Match[]);
    }
    loadSessionByDate();
    return () => {
      ignore = true;
    };
  }, [selectedDate]);

  useEffect(() => {
    if (!selectedDate) return;

    const channel = supabase
      .channel("jss-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "sessions" },
        () => {
          fetchSessions();
          fetchSessionData(selectedDate);
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "players" },
        () => {
          fetchSessionData(selectedDate);
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "matches" },
        () => {
          fetchSessionData(selectedDate);
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedDate, fetchSessions, fetchSessionData]);

  // Klasifikasi pertandingan: Sedang Main, Antrean Partai, dan Selesai
  const activeMatches = matches
    .filter((m) => !m.is_finished && m.status !== "QUEUED")
    .sort((a, b) => (a.court_number ?? 99) - (b.court_number ?? 99));

  const queuedMatches = matches
    .filter((m) => !m.is_finished && m.status === "QUEUED")
    .sort((a, b) => a.match_number - b.match_number);

  const nonQueuedMatches = matches.filter((m) => m.status !== "QUEUED");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      setAuthError("Email atau password Admin salah.");
    } else {
      setShowLoginModal(false);
      setEmail("");
      setPassword("");
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const createSession = async (copyFromLatest = false) => {
    if (!selectedDate) return;

    const { data: created, error } = await supabase
      .from("sessions")
      .insert({ play_date: selectedDate, title: `Mabar JSS ${selectedDate}` })
      .select()
      .single();

    if (error) return;
    if (!created) return;

    if (copyFromLatest && sessions.length > 0) {
      const latestSession = sessions[0];
      const { data: prevPlayers } = await supabase
        .from("players")
        .select("*")
        .eq("session_id", latestSession.id)
        .order("arrival_order", { ascending: true });

      if (prevPlayers && prevPlayers.length > 0) {
        const cloned = prevPlayers.map((p, idx) => ({
          session_id: created.id,
          arrival_order: idx + 1,
          name: p.name,
          gender: p.gender,
          match_count: 0,
          last_played_match: 0,
          status: "STANDBY",
          is_paid: false,
        }));
        await supabase.from("players").insert(cloned);
      }
    }

    fetchSessions();
    fetchSessionData(selectedDate);
  };

  const handleAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSession) return;
    if (!newName.trim()) return;

    const nextOrder =
      players.length > 0
        ? Math.max(...players.map((p) => p.arrival_order)) + 1
        : 1;

    await supabase.from("players").insert({
      session_id: currentSession.id,
      arrival_order: nextOrder,
      name: newName.trim(),
      gender: newGender,
      match_count: 0,
      last_played_match: 0,
      status: "STANDBY",
      is_paid: false,
    });

    setNewName("");
    fetchSessionData(selectedDate);
  };

  const togglePaid = async (player: Player) => {
    if (!isAdmin) return;
    const nextPaid = !Boolean(player.is_paid);
    setPlayers((prev) =>
      prev.map((p) => (p.id === player.id ? { ...p, is_paid: nextPaid } : p)),
    );
    const { error } = await supabase
      .from("players")
      .update({ is_paid: nextPaid })
      .eq("id", player.id);

    if (error) {
      setErrorMsg(
        "Pastikan kolom is_paid sudah ditambahkan di Supabase SQL Editor.",
      );
      fetchSessionData(selectedDate);
    }
  };

  const toggleRest = async (player: Player) => {
    if (player.status === "PLAYING") return;
    const nextStatus = player.status === "REST" ? "STANDBY" : "REST";
    await supabase
      .from("players")
      .update({ status: nextStatus })
      .eq("id", player.id);
    fetchSessionData(selectedDate);
  };

  const deletePlayer = async (id: string) => {
    await supabase.from("players").delete().eq("id", id);
    fetchSessionData(selectedDate);
  };

  const handleSpin = () => {
    setErrorMsg("");
    try {
      const result = generateSpinMatch(
        players,
        category,
        nonQueuedMatches,
        queuedMatches,
      );
      setIsSpinning(true);
      setSpinCount((prev) => prev + 1);
      setTimeout(() => {
        setSpinResult({ ...result, isRequest: false });
        setIsSpinning(false);
      }, 650);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal melakukan spin.");
    }
  };

  const handleApplyRequest = () => {
    setErrorMsg("");
    const chosenIds = [reqA1, reqA2, reqB1, reqB2];
    if (chosenIds.some((id) => !id)) {
      setErrorMsg("Pilih lengkap 4 pemain (2 untuk Tim A dan 2 untuk Tim B).");
      return;
    }
    if (new Set(chosenIds).size < 4) {
      setErrorMsg("Nama pemain tidak boleh ganda dalam satu pertandingan.");
      return;
    }

    const pA1 = players.find((p) => p.id === reqA1);
    const pA2 = players.find((p) => p.id === reqA2);
    const pB1 = players.find((p) => p.id === reqB1);
    const pB2 = players.find((p) => p.id === reqB2);

    if (!pA1) {
      setErrorMsg("Pemain A1 tidak ditemukan atau sedang bermain.");
      return;
    }
    if (!pA2) {
      setErrorMsg("Pemain A2 tidak ditemukan atau sedang bermain.");
      return;
    }
    if (!pB1) {
      setErrorMsg("Pemain B1 tidak ditemukan atau sedang bermain.");
      return;
    }
    if (!pB2) {
      setErrorMsg("Pemain B2 tidak ditemukan atau sedang bermain.");
      return;
    }

    const teamA = [pA1, pA2];
    const teamB = [pB1, pB2];
    const detected = detectCategoryFromTeams(teamA, teamB);

    setIsSpinning(true);
    setSpinCount((prev) => prev + 1);
    setTimeout(() => {
      setSpinResult({
        teamA,
        teamB,
        resolvedCategory: detected,
        isRequest: true,
      });
      setIsSpinning(false);
    }, 450);
  };

  // Langsung mulai bermain di Lapangan 1, 2, atau 3 pilihan manual admin
  const startMatch = async () => {
    if (!currentSession) return;
    if (!spinResult) return;
    if (selectedCourt === null) {
      setErrorMsg("Pilih nomor lapangan (Lap. 1, 2, atau 3) terlebih dahulu.");
      return;
    }
    setErrorMsg("");

    const isCourtBusy = activeMatches.some(
      (m) => m.court_number === selectedCourt,
    );
    if (isCourtBusy) {
      setErrorMsg(
        `Lapangan ${selectedCourt} masih dipakai. Pilih lapangan lain atau klik "+ Masuk Antrean".`,
      );
      return;
    }

    const nextMatchNum =
      matches.length > 0
        ? Math.max(...matches.map((m) => m.match_number)) + 1
        : 1;

    const { error } = await supabase.from("matches").insert({
      session_id: currentSession.id,
      match_number: nextMatchNum,
      category: spinResult.resolvedCategory,
      team_a: spinResult.teamA,
      team_b: spinResult.teamB,
      is_finished: false,
      status: "PLAYING",
      court_number: selectedCourt,
    });

    if (error) {
      setErrorMsg(
        "Pastikan kolom status & court_number sudah ditambahkan di Supabase SQL Editor.",
      );
      return;
    }

    const selectedIds = [...spinResult.teamA, ...spinResult.teamB].map(
      (p) => p.id,
    );
    await supabase
      .from("players")
      .update({ status: "PLAYING" })
      .in("id", selectedIds);

    setSpinResult(null);
    setSelectedCourt(null);
    setReqA1("");
    setReqA2("");
    setReqB1("");
    setReqB2("");
    fetchSessionData(selectedDate);
  };

  // Masukkan hasil spin ke Antrean Partai tanpa menunggu lapangan kosong
  const queueMatch = async () => {
    if (!currentSession) return;
    if (!spinResult) return;
    setErrorMsg("");

    const nextMatchNum =
      matches.length > 0
        ? Math.max(...matches.map((m) => m.match_number)) + 1
        : 1;

    const { error } = await supabase.from("matches").insert({
      session_id: currentSession.id,
      match_number: nextMatchNum,
      category: spinResult.resolvedCategory,
      team_a: spinResult.teamA,
      team_b: spinResult.teamB,
      is_finished: false,
      status: "QUEUED",
      court_number: null,
    });

    if (error) {
      setErrorMsg(
        "Pastikan kolom status & court_number sudah ditambahkan di Supabase SQL Editor.",
      );
      return;
    }

    setSpinResult(null);
    setSelectedCourt(null);
    setReqA1("");
    setReqA2("");
    setReqB1("");
    setReqB2("");
    fetchSessionData(selectedDate);
  };

  // Naikkan partai dari Antrean ke Lapangan 1, 2, atau 3 pilihan manual admin
  const promoteQueuedMatch = async (match: Match, targetCourt: number) => {
    setErrorMsg("");
    const isCourtBusy = activeMatches.some(
      (m) => m.court_number === targetCourt,
    );
    if (isCourtBusy) {
      setErrorMsg(
        `Lapangan ${targetCourt} masih dipakai. Selesaikan dulu pertandingan di Lapangan ${targetCourt}.`,
      );
      return;
    }

    const matchPlayerIds = [...match.team_a, ...match.team_b].map((p) => p.id);
    const alreadyPlaying = players.find(
      (p) => matchPlayerIds.includes(p.id) && p.status === "PLAYING",
    );
    if (alreadyPlaying) {
      setErrorMsg(`${alreadyPlaying.name} sedang bertanding di lapangan lain.`);
      return;
    }

    await supabase
      .from("matches")
      .update({ status: "PLAYING", court_number: targetCourt })
      .eq("id", match.id);

    await supabase
      .from("players")
      .update({ status: "PLAYING" })
      .in("id", matchPlayerIds);

    fetchSessionData(selectedDate);
  };

  // Hapus partai dari antrean jika batal
  const cancelQueuedMatch = async (matchId: string) => {
    await supabase.from("matches").delete().eq("id", matchId);
    fetchSessionData(selectedDate);
  };

  // Batalkan match aktif jika salah klik (tanpa menambah hitungan main)
  const cancelActiveMatch = async (match: Match) => {
    await supabase.from("matches").delete().eq("id", match.id);
    const matchIds = [...match.team_a, ...match.team_b].map((p) => p.id);
    await supabase
      .from("players")
      .update({ status: "STANDBY" })
      .in("id", matchIds);
    fetchSessionData(selectedDate);
  };

  const finishMatch = async (match: Match) => {
    await supabase
      .from("matches")
      .update({ is_finished: true, status: "FINISHED" })
      .eq("id", match.id);

    const matchPlayers = [...match.team_a, ...match.team_b];
    for (const mp of matchPlayers) {
      const current = players.find((p) => p.id === mp.id);
      if (current) {
        await supabase
          .from("players")
          .update({
            status: "STANDBY",
            match_count: current.match_count + 1,
            last_played_match: match.match_number,
          })
          .eq("id", mp.id);
      }
    }

    fetchSessionData(selectedDate);
  };

  const getMatchBadge = (count: number) => {
    if (count === 0) {
      return {
        label: "0x Belum",
        style:
          "bg-white text-black border-white font-black shadow-[0_0_12px_rgba(255,255,255,0.3)]",
      };
    }
    if (count === 1) {
      return {
        label: "1x Main",
        style:
          "bg-[#FACC15]/20 text-[#FDE047] border-[#FACC15] font-extrabold shadow-[0_0_10px_rgba(250,204,21,0.2)]",
      };
    }
    if (count === 2) {
      return {
        label: "2x Main",
        style:
          "bg-sky-400/20 text-sky-300 border-sky-400 font-extrabold shadow-[0_0_10px_rgba(56,189,248,0.2)]",
      };
    }
    if (count === 3) {
      return {
        label: "3x Main",
        style:
          "bg-purple-400/20 text-purple-300 border-purple-400 font-extrabold shadow-[0_0_10px_rgba(192,132,252,0.2)]",
      };
    }
    return {
      label: `${count}x Main`,
      style:
        "bg-rose-500/20 text-rose-300 border-rose-400 font-extrabold shadow-[0_0_10px_rgba(251,113,133,0.25)]",
    };
  };

  if (!isClient) {
    return <main className="min-h-screen bg-[#000000]" />;
  }
  if (!selectedDate) {
    return <main className="min-h-screen bg-[#000000]" />;
  }

  // Peta pemain yang sudah masuk daftar antrean partai
  const queuedPlayerMap = new Map<string, number>();
  for (const qm of queuedMatches) {
    for (const p of [...qm.team_a, ...qm.team_b]) {
      queuedPlayerMap.set(p.id, qm.match_number);
    }
  }

  const occupiedCourts = new Set(
    activeMatches
      .map((m) => m.court_number)
      .filter((n): n is number => typeof n === "number"),
  );

  const latestMatchNum =
    nonQueuedMatches.length > 0
      ? Math.max(...nonQueuedMatches.map((m) => m.match_number))
      : 0;
  const standbyPlayers = players.filter((p) => p.status === "STANDBY");
  const sortedDisplayPlayers = [
    ...sortByPriority(players, latestMatchNum),
    ...players.filter((p) => p.status !== "STANDBY"),
  ];
  const isFirstMatch = matches.length === 0;

  const paidPlayers = players.filter((p) => Boolean(p.is_paid));
  const unpaidPlayers = players.filter((p) => !p.is_paid);

  return (
    <div className="min-h-screen bg-[#000000] text-white pb-20 selection:bg-[#F5B82E] selection:text-black">
      {/* 3D SPLASH SCREEN SEBELUM MASUK WEB */}
      <AnimatePresence>
        {showIntro && (
          <motion.div
            key="jss-intro-screen"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.06, filter: "blur(8px)" }}
            transition={{ duration: 0.55, ease: "easeInOut" }}
            style={{ perspective: 1200 }}
            className="fixed inset-0 z-[100] bg-[#000000] flex flex-col items-center justify-center px-6 overflow-hidden"
          >
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  "radial-gradient(circle at 50% 45%, rgba(245, 184, 46, 0.22) 0%, rgba(0, 0, 0, 0.96) 65%, #000000 100%)",
              }}
            />
            <div className="absolute inset-6 sm:inset-12 border border-[#F5B82E]/15 rounded-3xl pointer-events-none" />

            <motion.div
              initial={{ x: 160, y: -130, rotate: -55, scale: 0.4, opacity: 0 }}
              animate={{ x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }}
              transition={{
                duration: 0.75,
                type: "spring",
                stiffness: 130,
                damping: 14,
              }}
              className="relative z-10 mb-3"
            >
              <Shuttlecock3D className="w-16 h-16 sm:w-20 sm:h-20" spinning />
            </motion.div>

            <motion.div
              initial={{ rotateY: -180, scale: 0.5, opacity: 0 }}
              animate={{ rotateY: 0, scale: 1, opacity: 1 }}
              transition={{
                delay: 0.25,
                duration: 0.85,
                type: "spring",
                stiffness: 110,
              }}
              style={{ transformStyle: "preserve-3d" }}
              className="relative z-10 w-28 h-28 sm:w-36 sm:h-36 rounded-3xl bg-[#050505] border-2 border-[#F5B82E] p-1.5 shadow-[0_0_50px_rgba(245,184,46,0.45)] flex items-center justify-center"
            >
              {!logoError ? (
                <Image
                  src="/logo-jss.png"
                  alt="Logo Jombang Shuttle Squad"
                  width={144}
                  height={144}
                  priority
                  onError={() => setLogoError(true)}
                  className="w-full h-full object-contain"
                />
              ) : (
                <Shuttlecock3D className="w-20 h-20" />
              )}
            </motion.div>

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
                Court Rotation & Live Queue
              </p>
            </motion.div>

            <div className="relative z-10 w-56 sm:w-64 h-1.5 bg-zinc-900 rounded-full overflow-hidden mt-7 border border-zinc-800">
              <motion.div
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{ duration: 2.1, ease: "easeInOut" }}
                className="h-full bg-gradient-to-r from-[#F5B82E] via-[#FDE047] to-white"
              />
            </div>

            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              onClick={() => setShowIntro(false)}
              className="relative z-10 mt-8 px-4 py-2 rounded-full bg-zinc-950/90 hover:bg-zinc-900 border border-zinc-700 text-xs font-extrabold text-zinc-200 hover:text-[#F5B82E] transition cursor-pointer"
            >
              Masuk Langsung →
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HEADER 3D HITAM PEKAT + LOGO RESMI JSS */}
      <header className="sticky top-0 z-30 bg-[#000000]/95 backdrop-blur-xl border-b border-zinc-800 shadow-[0_10px_30px_rgba(0,0,0,0.9)]">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <motion.div
              whileHover={{ rotateY: 18, rotateX: -10, scale: 1.05 }}
              transition={{ type: "spring", stiffness: 260 }}
              style={{ perspective: 800 }}
              className="relative w-14 h-14 rounded-2xl bg-[#050505] border-2 border-[#F5B82E] flex items-center justify-center overflow-hidden shadow-[0_0_25px_rgba(245,184,46,0.35)] shrink-0"
            >
              {!logoError ? (
                <Image
                  src="/logo-jss.png"
                  alt="Logo Jombang Shuttle Squad"
                  width={56}
                  height={56}
                  priority
                  onError={() => setLogoError(true)}
                  className="w-full h-full object-contain p-0.5"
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
                {isAdmin
                  ? "Mode Admin (Full Akses)"
                  : "Mode Member (Live View)"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAdmin ? (
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-900 border border-zinc-700 text-white text-xs font-extrabold transition cursor-pointer shadow-md"
              >
                <LogOut className="w-4 h-4 text-[#F5B82E]" />
                <span className="hidden sm:inline">Keluar Admin</span>
              </button>
            ) : (
              <button
                onClick={() => setShowLoginModal(true)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F5B82E] hover:bg-[#FACC15] text-black text-xs font-black transition cursor-pointer shadow-[0_0_20px_rgba(245,184,46,0.3)]"
              >
                <Lock className="w-4 h-4 text-black" />
                Login Admin
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 pt-6 space-y-6">
        {/* BAR TANGGAL SESI & NAVIGASI TAB */}
        <section className="p-4 rounded-3xl bg-[#08080A] border border-zinc-800 shadow-[0_12px_30px_rgba(0,0,0,0.85)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1 lg:pb-0">
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#000000] border border-[#F5B82E]/60">
              <Calendar className="w-4 h-4 text-[#F5B82E]" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent text-base sm:text-sm font-bold text-white focus:outline-none [color-scheme:dark]"
              />
            </div>

            {sessions.slice(0, 4).map((s) => (
              <button
                key={s.id}
                onClick={() => setSelectedDate(s.play_date)}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-extrabold whitespace-nowrap border transition cursor-pointer ${
                  selectedDate === s.play_date
                    ? "bg-[#F5B82E] text-black border-[#FDE047] shadow-[0_0_15px_rgba(245,184,46,0.35)]"
                    : "bg-[#000000] text-zinc-200 border-zinc-800 hover:border-zinc-600"
                }`}
              >
                {new Date(s.play_date + "T00:00:00").toLocaleDateString(
                  "id-ID",
                  {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                  },
                )}
              </button>
            ))}
          </div>

          {currentSession ? (
            <div className="flex items-center gap-2 bg-[#000000] p-1.5 rounded-2xl border border-zinc-800 self-start lg:self-auto">
              <button
                onClick={() => setMainTab("ARENA")}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                  mainTab === "ARENA"
                    ? "bg-[#F5B82E] text-black shadow-[0_0_15px_rgba(245,184,46,0.3)]"
                    : "text-zinc-300 hover:text-white"
                }`}
              >
                <Trophy className="w-4 h-4" />
                Arena & Antrean
              </button>
              <button
                onClick={() => setMainTab("PAYMENT")}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                  mainTab === "PAYMENT"
                    ? "bg-white text-black shadow-[0_0_15px_rgba(255,255,255,0.25)]"
                    : "text-zinc-300 hover:text-white"
                }`}
              >
                <Wallet className="w-4 h-4" />
                Menu Pembayaran
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                    unpaidPlayers.length === 0
                      ? "bg-emerald-500 text-black"
                      : "bg-rose-500 text-white"
                  }`}
                >
                  {paidPlayers.length}/{players.length}
                </span>
              </button>
            </div>
          ) : (
            isAdmin && (
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => createSession(false)}
                  className="px-4 py-2.5 rounded-xl bg-[#F5B82E] hover:bg-[#FACC15] text-black font-black text-xs transition cursor-pointer shadow-lg"
                >
                  + Buka Sesi Baru
                </button>
                {sessions.length > 0 && (
                  <button
                    onClick={() => createSession(true)}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white font-bold text-xs transition cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 text-[#F5B82E]" />
                    Salin Member Sesi Lalu
                  </button>
                )}
              </div>
            )
          )}
        </section>

        {!currentSession ? (
          <div className="text-center py-20 px-4 rounded-3xl bg-[#070709] border border-zinc-800 flex flex-col items-center gap-4">
            <Shuttlecock3D className="w-16 h-16" />
            <p className="text-zinc-200 text-sm font-medium">
              Belum ada jadwal mabar aktif pada tanggal{" "}
              <span className="text-[#F5B82E] font-extrabold">
                {selectedDate}
              </span>
              .
            </p>
          </div>
        ) : mainTab === "PAYMENT" ? (
          /* ================= MENU PEMBAYARAN SESUAI TANGGAL ================= */
          <section className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-5 rounded-3xl bg-[#08080A] border border-zinc-800 shadow-[0_10px_25px_rgba(0,0,0,0.8)]">
                <p className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Total Member Hadir
                </p>
                <p className="text-3xl font-black text-white mt-1">
                  {players.length} Orang
                </p>
                <p className="text-xs text-zinc-400 mt-1">
                  Tanggal: {selectedDate}
                </p>
              </div>

              <div className="p-5 rounded-3xl bg-[#08080A] border border-emerald-500/50 shadow-[0_10px_25px_rgba(16,185,129,0.1)]">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Sudah Lunas
                </p>
                <p className="text-3xl font-black text-emerald-400 mt-1">
                  {paidPlayers.length} Orang
                </p>
                <p className="text-xs text-emerald-200/80 mt-1 font-semibold">
                  Terkumpul: Rp{" "}
                  {(paidPlayers.length * feePerPlayer).toLocaleString("id-ID")}
                </p>
              </div>

              <div className="p-5 rounded-3xl bg-[#08080A] border border-rose-500/50 shadow-[0_10px_25px_rgba(244,63,94,0.1)]">
                <p className="text-xs font-bold uppercase tracking-wider text-rose-300">
                  Belum Bayar
                </p>
                <p className="text-3xl font-black text-rose-400 mt-1">
                  {unpaidPlayers.length} Orang
                </p>
                <p className="text-xs text-rose-200/80 mt-1 font-semibold">
                  Kurang: Rp{" "}
                  {(unpaidPlayers.length * feePerPlayer).toLocaleString(
                    "id-ID",
                  )}
                </p>
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-[#08080A] border border-zinc-800 space-y-5 shadow-[0_15px_35px_rgba(0,0,0,0.9)]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
                <div>
                  <h2 className="font-black text-lg text-white flex items-center gap-2">
                    <Wallet className="w-5 h-5 text-[#F5B82E]" />
                    Checklist Pembayaran Mabar ({selectedDate})
                  </h2>
                  <p className="text-xs text-zinc-300 mt-0.5">
                    {isAdmin
                      ? "Ketuk tombol status di kanan nama member untuk menandai Lunas / Belum Bayar."
                      : "Status pembayaran member diperbarui secara real-time oleh Admin."}
                  </p>
                </div>

                <div className="flex items-center gap-2 bg-[#000000] px-3.5 py-2 rounded-xl border border-zinc-700">
                  <span className="text-xs font-bold text-zinc-300">
                    Iuran/Orang: Rp
                  </span>
                  <input
                    type="number"
                    step={1000}
                    value={feePerPlayer}
                    onChange={(e) =>
                      setFeePerPlayer(Number(e.target.value) || 0)
                    }
                    className="w-24 bg-transparent text-base sm:text-sm font-black text-[#F5B82E] focus:outline-none"
                  />
                </div>
              </div>

              {errorMsg && (
                <p className="text-xs text-[#FDE047] bg-[#F5B82E]/10 border border-[#F5B82E]/40 px-3.5 py-2.5 rounded-xl">
                  {errorMsg}
                </p>
              )}

              {players.length === 0 ? (
                <p className="text-sm text-zinc-300 text-center py-8">
                  Belum ada member yang diinput pada tanggal ini.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {players.map((player) => {
                    const isPaid = Boolean(player.is_paid);
                    const matchBadge = getMatchBadge(player.match_count);
                    return (
                      <div
                        key={player.id}
                        className={`p-4 rounded-2xl border flex items-center justify-between gap-3 transition ${
                          isPaid
                            ? "bg-emerald-950/20 border-emerald-500/50"
                            : "bg-[#000000] border-rose-500/40"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-8 h-8 rounded-xl bg-zinc-900 border border-zinc-700 text-xs font-black flex items-center justify-center shrink-0 text-white">
                            #{player.arrival_order}
                          </span>
                          <div className="min-w-0">
                            <p className="font-extrabold text-sm text-white truncate">
                              {player.name}{" "}
                              <span className="text-xs font-bold text-[#F5B82E]">
                                ({player.gender})
                              </span>
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <span
                                className={`px-2 py-0.5 rounded-md border text-[10px] ${matchBadge.style}`}
                              >
                                {matchBadge.label}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 text-[11px] font-extrabold ${
                                  isPaid ? "text-emerald-400" : "text-rose-400"
                                }`}
                              >
                                {isPaid ? (
                                  <>
                                    <BadgeCheck className="w-3.5 h-3.5" /> LUNAS
                                  </>
                                ) : (
                                  <>
                                    <Clock className="w-3.5 h-3.5" /> BELUM
                                    BAYAR
                                  </>
                                )}
                              </span>
                            </div>
                          </div>
                        </div>

                        {isAdmin ? (
                          <button
                            onClick={() => togglePaid(player)}
                            className={`px-4 py-2.5 rounded-xl text-xs font-black transition shrink-0 cursor-pointer border ${
                              isPaid
                                ? "bg-emerald-500 hover:bg-emerald-400 text-black border-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                                : "bg-rose-500/20 hover:bg-rose-500 text-rose-200 hover:text-white border-rose-500"
                            }`}
                          >
                            {isPaid ? "✓ Lunas" : "Tandai Lunas"}
                          </button>
                        ) : (
                          <span
                            className={`px-3 py-1.5 rounded-xl text-xs font-black border ${
                              isPaid
                                ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/50"
                                : "bg-rose-500/20 text-rose-300 border-rose-500/50"
                            }`}
                          >
                            {isPaid ? "LUNAS" : "BELUM"}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        ) : (
          /* ================= ARENA PERTANDINGAN 3D, ANTREAN & LAPANGAN ================= */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-6">
              {/* 1. ARENA PERTANDINGAN 3D */}
              <div
                style={{ perspective: 1400 }}
                className="relative overflow-hidden p-6 rounded-3xl bg-gradient-to-b from-[#0B0B0E] to-[#000000] border border-zinc-800 shadow-[0_20px_50px_rgba(0,0,0,0.95)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2.5">
                    <Shuttlecock3D className="w-9 h-9" spinning={isSpinning} />
                    <div>
                      <h2 className="font-black text-base text-white flex items-center gap-1.5">
                        Arena Pertandingan 3D
                        <Sparkles className="w-4 h-4 text-[#F5B82E]" />
                      </h2>
                      <p className="text-[11px] text-zinc-300">
                        Bisa langsung spin tanpa menunggu lapangan kosong
                      </p>
                    </div>
                  </div>

                  {isAdmin && (
                    <div className="flex gap-1 bg-[#000000] p-1 rounded-xl border border-zinc-700">
                      <button
                        onClick={() => {
                          setArenaMode("SPIN");
                          setErrorMsg("");
                        }}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black transition cursor-pointer ${
                          arenaMode === "SPIN"
                            ? "bg-[#F5B82E] text-black"
                            : "text-zinc-300 hover:text-white"
                        }`}
                      >
                        <Shuffle className="w-3.5 h-3.5" />
                        Spin Rata
                      </button>
                      <button
                        onClick={() => {
                          setArenaMode("REQUEST");
                          setErrorMsg("");
                        }}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black transition cursor-pointer ${
                          arenaMode === "REQUEST"
                            ? "bg-white text-black"
                            : "text-zinc-300 hover:text-white"
                        }`}
                      >
                        <Swords className="w-3.5 h-3.5" />
                        Request Kompetitif
                      </button>
                    </div>
                  )}
                </div>

                {isAdmin && arenaMode === "SPIN" && (
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <span className="text-[11px] text-zinc-300 font-medium">
                      {isFirstMatch
                        ? "Match #1: Sesuai urutan kedatangan"
                        : "Match #2+: Acak + jeda otomatis pemain baru selesai"}
                    </span>
                    <div className="flex flex-wrap gap-1 bg-[#000000] p-1 rounded-xl border border-zinc-800">
                      {(
                        [
                          { id: "AUTO", label: "Otomatis" },
                          { id: "MD", label: "Ganda Cowok" },
                          { id: "XD", label: "Campuran" },
                          { id: "WD", label: "Ganda Cewek" },
                        ] as { id: MatchCategory; label: string }[]
                      ).map((cat) => (
                        <button
                          key={cat.id}
                          onClick={() => setCategory(cat.id)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                            category === cat.id
                              ? "bg-[#F5B82E] text-black"
                              : "text-zinc-300 hover:text-white"
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {isAdmin && arenaMode === "REQUEST" && (
                  <div className="mb-4 p-4 rounded-2xl bg-[#050507] border border-zinc-700 space-y-3">
                    <p className="text-xs text-white font-bold">
                      Pilih 4 pemain standby untuk partai kompetitif / request:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-2 p-3 rounded-xl bg-[#F5B82E]/10 border border-[#F5B82E]/50">
                        <span className="text-[11px] font-black uppercase tracking-wider text-[#F5B82E]">
                          Tim A
                        </span>
                        <select
                          value={reqA1}
                          onChange={(e) => setReqA1(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-[#000000] border border-zinc-700 text-base sm:text-xs font-semibold text-white focus:outline-none focus:border-[#F5B82E]"
                        >
                          <option value="">-- Pemain A1 --</option>
                          {standbyPlayers.map((p) => (
                            <option
                              key={p.id}
                              value={p.id}
                              disabled={[reqA2, reqB1, reqB2].includes(p.id)}
                            >
                              #{p.arrival_order} {p.name} ({p.gender} ·{" "}
                              {p.match_count}x)
                            </option>
                          ))}
                        </select>
                        <select
                          value={reqA2}
                          onChange={(e) => setReqA2(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-[#000000] border border-zinc-700 text-base sm:text-xs font-semibold text-white focus:outline-none focus:border-[#F5B82E]"
                        >
                          <option value="">-- Pemain A2 --</option>
                          {standbyPlayers.map((p) => (
                            <option
                              key={p.id}
                              value={p.id}
                              disabled={[reqA1, reqB1, reqB2].includes(p.id)}
                            >
                              #{p.arrival_order} {p.name} ({p.gender} ·{" "}
                              {p.match_count}x)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-2 p-3 rounded-xl bg-white/5 border border-zinc-600">
                        <span className="text-[11px] font-black uppercase tracking-wider text-white">
                          Tim B
                        </span>
                        <select
                          value={reqB1}
                          onChange={(e) => setReqB1(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-[#000000] border border-zinc-700 text-base sm:text-xs font-semibold text-white focus:outline-none focus:border-white"
                        >
                          <option value="">-- Pemain B1 --</option>
                          {standbyPlayers.map((p) => (
                            <option
                              key={p.id}
                              value={p.id}
                              disabled={[reqA1, reqA2, reqB2].includes(p.id)}
                            >
                              #{p.arrival_order} {p.name} ({p.gender} ·{" "}
                              {p.match_count}x)
                            </option>
                          ))}
                        </select>
                        <select
                          value={reqB2}
                          onChange={(e) => setReqB2(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-[#000000] border border-zinc-700 text-base sm:text-xs font-semibold text-white focus:outline-none focus:border-white"
                        >
                          <option value="">-- Pemain B2 --</option>
                          {standbyPlayers.map((p) => (
                            <option
                              key={p.id}
                              value={p.id}
                              disabled={[reqA1, reqA2, reqB1].includes(p.id)}
                            >
                              #{p.arrival_order} {p.name} ({p.gender} ·{" "}
                              {p.match_count}x)
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                <motion.div
                  key={spinCount}
                  initial={{
                    rotateY: 180,
                    rotateX: 8,
                    scale: 0.9,
                    opacity: 0.5,
                  }}
                  animate={{
                    rotateY: isSpinning ? 720 : 0,
                    rotateX: 0,
                    scale: 1,
                    opacity: 1,
                  }}
                  transition={{
                    duration: 0.65,
                    type: "spring",
                    stiffness: 120,
                  }}
                  style={{ transformStyle: "preserve-3d" }}
                  className="relative min-h-[205px] rounded-2xl bg-[#000000] border-2 border-zinc-800 p-5 flex flex-col justify-center shadow-[inset_0_0_40px_rgba(245,184,46,0.08)]"
                >
                  {spinResult ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-center gap-2 flex-wrap">
                        <span className="px-3.5 py-1 rounded-full bg-[#F5B82E] text-black text-[11px] font-black tracking-wider uppercase shadow">
                          {formatCategoryLabel(spinResult.resolvedCategory)}
                        </span>
                        {spinResult.isRequest && (
                          <span className="px-3.5 py-1 rounded-full bg-white text-black text-[11px] font-black tracking-wider uppercase">
                            Request Kompetitif
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-11 items-center gap-3 text-center">
                        <div className="sm:col-span-5 p-4 rounded-2xl bg-[#F5B82E]/15 border-2 border-[#F5B82E] shadow-[0_8px_25px_rgba(245,184,46,0.18)]">
                          <span className="text-[11px] uppercase tracking-widest text-[#F5B82E] font-black">
                            TIM A
                          </span>
                          {spinResult.teamA.map((p) => (
                            <div
                              key={p.id}
                              className="font-black text-base mt-1 text-white"
                            >
                              {p.name}{" "}
                              <span className="text-xs font-bold text-zinc-200">
                                (#{p.arrival_order} · {p.gender} ·{" "}
                                {p.match_count}x)
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="sm:col-span-1 flex flex-col items-center justify-center">
                          <Shuttlecock3D className="w-8 h-8" />
                          <span className="font-black text-[#F5B82E] text-base">
                            VS
                          </span>
                        </div>

                        <div className="sm:col-span-5 p-4 rounded-2xl bg-white/10 border-2 border-white/80 shadow-[0_8px_25px_rgba(255,255,255,0.12)]">
                          <span className="text-[11px] uppercase tracking-widest text-white font-black">
                            TIM B
                          </span>
                          {spinResult.teamB.map((p) => (
                            <div
                              key={p.id}
                              className="font-black text-base mt-1 text-white"
                            >
                              {p.name}{" "}
                              <span className="text-xs font-bold text-zinc-200">
                                (#{p.arrival_order} · {p.gender} ·{" "}
                                {p.match_count}x)
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center space-y-2 px-2">
                      <Shuttlecock3D
                        className="w-12 h-12 mx-auto"
                        spinning={isSpinning}
                      />
                      <p className="text-zinc-200 text-sm font-semibold">
                        {isAdmin
                          ? arenaMode === "SPIN"
                            ? isFirstMatch
                              ? "Match #1 akan mengambil 4 pemain teratas sesuai urutan kedatangan."
                              : "Tekan SPIN RATA untuk mengacak partai—bisa langsung dimasukkan ke Antrean!"
                            : "Pilih 4 pemain di atas lalu tekan Pasang Match Request."
                          : "Menunggu Admin menyiapkan pertandingan berikutnya..."}
                      </p>
                    </div>
                  )}
                </motion.div>

                {errorMsg && (
                  <p className="mt-3 text-xs font-bold text-[#FDE047] bg-[#F5B82E]/15 border border-[#F5B82E]/50 px-3.5 py-2.5 rounded-xl">
                    {errorMsg}
                  </p>
                )}

                {isAdmin && (
                  <div className="mt-4 space-y-3">
                    {/* PEMILIHAN LAPANGAN 1, 2, 3 MANUAL OLEH ADMIN */}
                    {spinResult && (
                      <div className="p-3 rounded-2xl bg-[#050507] border border-zinc-800 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-zinc-200">
                          Pilih Lapangan (Manual):
                        </span>
                        <div className="flex gap-1.5">
                          {COURTS.map((courtNum) => {
                            const busy = occupiedCourts.has(courtNum);
                            const isSelected = selectedCourt === courtNum;
                            return (
                              <button
                                key={courtNum}
                                type="button"
                                onClick={() => {
                                  setSelectedCourt(courtNum);
                                  setErrorMsg("");
                                }}
                                className={`px-3 py-1.5 rounded-xl text-xs font-black border transition cursor-pointer ${
                                  isSelected
                                    ? "bg-[#F5B82E] text-black border-[#FDE047] shadow-[0_0_12px_rgba(245,184,46,0.35)]"
                                    : busy
                                      ? "bg-zinc-950 text-zinc-500 border-zinc-800"
                                      : "bg-black text-white border-zinc-700 hover:border-[#F5B82E]"
                                }`}
                              >
                                Lap. {courtNum} {busy ? "(Penuh)" : ""}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2.5">
                      {arenaMode === "SPIN" ? (
                        <button
                          onClick={handleSpin}
                          disabled={isSpinning}
                          className="flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-[#F5B82E] hover:bg-[#FACC15] text-black font-black text-sm shadow-[0_8px_25px_rgba(245,184,46,0.35)] transition cursor-pointer"
                        >
                          <Shuffle className="w-4 h-4" />
                          {spinResult
                            ? "Acak Ulang"
                            : isFirstMatch
                              ? "AMBIL URUTAN #1"
                              : "SPIN RATA"}
                        </button>
                      ) : (
                        <button
                          onClick={handleApplyRequest}
                          disabled={isSpinning}
                          className="flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-[#F5B82E] hover:bg-[#FACC15] text-black font-black text-sm shadow-[0_8px_25px_rgba(245,184,46,0.35)] transition cursor-pointer"
                        >
                          <Swords className="w-4 h-4" />
                          Pasang Request
                        </button>
                      )}

                      {spinResult && (
                        <>
                          <button
                            onClick={queueMatch}
                            className="flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border-2 border-[#F5B82E] text-[#F5B82E] font-black text-sm transition cursor-pointer"
                          >
                            <ListOrdered className="w-4 h-4" />+ Masuk Antrean
                          </button>

                          <button
                            onClick={startMatch}
                            className="flex-1 min-w-[140px] flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-white hover:bg-zinc-200 text-black font-black text-sm shadow-[0_8px_25px_rgba(255,255,255,0.25)] transition cursor-pointer"
                          >
                            <Play className="w-4 h-4" />
                            {selectedCourt
                              ? `Mulai Lap. ${selectedCourt}`
                              : "Mulai Match"}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* 2. ANTREAN PERTANDINGAN BERIKUTNYA (NEXT UP QUEUE) */}
              <div className="p-6 rounded-3xl bg-[#08080A] border border-zinc-800 space-y-4 shadow-[0_15px_35px_rgba(0,0,0,0.85)]">
                <div className="flex items-center justify-between">
                  <h2 className="font-black text-base flex items-center gap-2 text-white">
                    <ListOrdered className="w-5 h-5 text-[#F5B82E]" />
                    Antrean Partai Berikutnya ({queuedMatches.length})
                  </h2>
                  <span className="text-[11px] font-bold text-zinc-400">
                    Pilih lapangan saat siap
                  </span>
                </div>

                {queuedMatches.length === 0 ? (
                  <p className="text-xs text-zinc-300">
                    Belum ada antrean partai. Admin bisa spin lebih dulu lalu
                    klik &ldquo;+ Masuk Antrean&rdquo;.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {queuedMatches.map((qm, idx) => (
                      <div
                        key={qm.id}
                        className="p-4 rounded-2xl bg-[#000000] border border-zinc-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                            <span className="px-2.5 py-0.5 rounded-md bg-white text-black text-[11px] font-black">
                              Antrean #{idx + 1} (Partai #{qm.match_number})
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-[#F5B82E]/20 text-[#F5B82E] border border-[#F5B82E]/40 text-[11px] font-extrabold">
                              {formatCategoryLabel(qm.category)}
                            </span>
                          </div>
                          <p className="text-sm font-black text-white">
                            {qm.team_a.map((p) => p.name).join(" & ")}{" "}
                            <span className="text-[#F5B82E] mx-1.5">VS</span>{" "}
                            {qm.team_b.map((p) => p.name).join(" & ")}
                          </p>
                        </div>

                        {isAdmin && (
                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            {COURTS.map((cNum) => {
                              const busy = occupiedCourts.has(cNum);
                              return (
                                <button
                                  key={cNum}
                                  onClick={() => promoteQueuedMatch(qm, cNum)}
                                  className={`px-2.5 py-2 rounded-xl text-xs font-black transition cursor-pointer border ${
                                    busy
                                      ? "bg-zinc-950 text-zinc-500 border-zinc-800"
                                      : "bg-[#F5B82E] hover:bg-[#FACC15] text-black border-[#FDE047]"
                                  }`}
                                >
                                  → Lap. {cNum}
                                </button>
                              );
                            })}
                            <button
                              onClick={() => cancelQueuedMatch(qm.id)}
                              title="Batalkan antrean ini"
                              className="p-2 rounded-xl bg-zinc-900 hover:bg-rose-500/20 border border-zinc-700 text-zinc-300 hover:text-rose-300 cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 3. LAPANGAN AKTIF (LAPANGAN 1, 2, 3) */}
              <div className="p-6 rounded-3xl bg-[#08080A] border border-zinc-800 space-y-4 shadow-[0_15px_35px_rgba(0,0,0,0.85)]">
                <h2 className="font-black text-base flex items-center gap-2 text-white">
                  <Trophy className="w-5 h-5 text-[#F5B82E]" />
                  Lapangan Aktif ({activeMatches.length})
                </h2>

                {activeMatches.length === 0 ? (
                  <p className="text-xs text-zinc-300">
                    Belum ada pertandingan yang sedang berjalan.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {activeMatches.map((m) => (
                      <div
                        key={m.id}
                        className="p-4 rounded-2xl bg-[#000000] border-2 border-[#F5B82E]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_6px_20px_rgba(245,184,46,0.12)]"
                      >
                        <div>
                          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                            <span className="px-2.5 py-0.5 rounded-md bg-white text-black text-[11px] font-black">
                              LAPANGAN {m.court_number ?? 1}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-md bg-[#F5B82E] text-black text-[11px] font-black">
                              Match #{m.match_number} ·{" "}
                              {formatCategoryLabel(m.category)}
                            </span>
                            <span className="text-[11px] text-[#F5B82E] font-extrabold animate-pulse">
                              ● LIVE
                            </span>
                          </div>
                          <p className="text-sm font-black text-white">
                            {m.team_a.map((p) => p.name).join(" & ")}{" "}
                            <span className="text-[#F5B82E] mx-1.5">VS</span>{" "}
                            {m.team_b.map((p) => p.name).join(" & ")}
                          </p>
                        </div>

                        {isAdmin && (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              onClick={() => cancelActiveMatch(m)}
                              title="Batalkan match (salah input)"
                              className="p-2.5 rounded-xl bg-zinc-900 hover:bg-rose-500/20 border border-zinc-700 text-zinc-300 hover:text-rose-300 cursor-pointer"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => finishMatch(m)}
                              className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black font-black text-xs transition cursor-pointer shadow"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              Selesai Match
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* DAFTAR MEMBER & INDIKATOR WARNA BERMAIN + BAYAR */}
            <div className="lg:col-span-5 p-6 rounded-3xl bg-[#08080A] border border-zinc-800 space-y-4 shadow-[0_15px_35px_rgba(0,0,0,0.85)]">
              <div className="flex items-center justify-between">
                <h2 className="font-black text-base flex items-center gap-2 text-white">
                  <Users className="w-5 h-5 text-[#F5B82E]" />
                  Daftar Member ({players.length})
                </h2>
              </div>

              <div className="flex flex-wrap gap-1.5 text-[11px]">
                <span className="px-2 py-0.5 rounded-md bg-white text-black font-black">
                  0x Belum
                </span>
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
                <form onSubmit={handleAddPlayer} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Ketik nama member..."
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#000000] border border-zinc-700 text-base sm:text-sm font-semibold text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#F5B82E]"
                  />
                  <select
                    value={newGender}
                    onChange={(e) => setNewGender(e.target.value as "L" | "P")}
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
                    const queuedMatchNum = queuedPlayerMap.get(player.id);
                    const isCooldown =
                      player.status === "STANDBY" &&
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
                          player.status === "PLAYING"
                            ? "bg-[#F5B82E]/15 border-[#F5B82E]"
                            : queuedMatchNum
                              ? "bg-white/5 border-white/50"
                              : player.status === "REST"
                                ? "bg-[#030304] border-zinc-800/70 opacity-55"
                                : "bg-[#000000] border-zinc-800 hover:border-zinc-700"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-700 text-xs font-black flex items-center justify-center shrink-0 text-white">
                            #{player.arrival_order}
                          </span>
                          <div className="truncate">
                            <p className="font-extrabold text-sm text-white truncate">
                              {player.name}{" "}
                              <span
                                className={`text-[11px] font-black px-1.5 py-0.5 rounded ${
                                  player.gender === "L"
                                    ? "text-[#F5B82E]"
                                    : "text-white"
                                }`}
                              >
                                ({player.gender})
                              </span>
                            </p>
                            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                              <span
                                className={`text-[11px] font-semibold ${
                                  queuedMatchNum
                                    ? "text-[#F5B82E]"
                                    : "text-zinc-300"
                                }`}
                              >
                                {player.status === "PLAYING"
                                  ? "Sedang main"
                                  : queuedMatchNum
                                    ? `Di Antrean #${queuedMatchNum}`
                                    : player.status === "REST"
                                      ? "Istirahat"
                                      : isCooldown
                                        ? "Jeda istirahat"
                                        : "Siap main"}
                              </span>
                              <span
                                className={`text-[10px] font-black px-1.5 py-0.2 rounded ${
                                  isPaid
                                    ? "bg-emerald-500/20 text-emerald-300"
                                    : "bg-rose-500/20 text-rose-300"
                                }`}
                              >
                                {isPaid ? "Lunas" : "Belum"}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={`px-2.5 py-1 rounded-lg border text-xs ${badge.style}`}
                          >
                            {badge.label}
                          </span>

                          {isAdmin && (
                            <>
                              <button
                                onClick={() => toggleRest(player)}
                                title="Istirahat / Aktifkan"
                                className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white cursor-pointer"
                              >
                                {player.status === "REST" ? (
                                  <PlayCircle className="w-4 h-4 text-[#F5B82E]" />
                                ) : (
                                  <PauseCircle className="w-4 h-4 text-zinc-300" />
                                )}
                              </button>
                              <button
                                onClick={() => deletePlayer(player.id)}
                                title="Hapus"
                                className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-rose-400 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* MODAL LOGIN Admin */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm p-6 rounded-3xl bg-[#08080A] border-2 border-[#F5B82E]/70 shadow-[0_0_40px_rgba(245,184,46,0.25)] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-base flex items-center gap-2 text-white">
                <Unlock className="w-4 h-4 text-[#F5B82E]" />
                Login Admin JSS
              </h3>
              <button
                onClick={() => setShowLoginModal(false)}
                className="text-zinc-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleLogin} className="space-y-3">
              <input
                type="email"
                required
                placeholder="Email Admin..."
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#000000] border border-zinc-700 text-base sm:text-sm font-semibold text-white focus:outline-none focus:border-[#F5B82E]"
              />
              <input
                type="password"
                required
                placeholder="Password..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#000000] border border-zinc-700 text-base sm:text-sm font-semibold text-white focus:outline-none focus:border-[#F5B82E]"
              />
              {authError && (
                <p className="text-xs font-bold text-[#F5B82E]">{authError}</p>
              )}
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#F5B82E] hover:bg-[#FACC15] text-black font-black text-sm transition cursor-pointer shadow-lg"
              >
                Masuk sebagai Admin
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
