"use client";

import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  useSyncExternalStore,
} from "react";
import Image from "next/image";
import {
  Calendar,
  Clock,
  Bell,
  BellRing,
  CheckCircle2,
  Eye,
  EyeOff,
  Archive,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  sortByPriority,
  generateSpinMatch,
  detectCategoryFromTeams,
  type SkillLevel,
  type SkillFilterOption,
} from "@/lib/rolling";
import {
  isDevicePushEnabled,
  subscribeDevicePush,
  sendBroadcastPush,
} from "@/lib/pushClient";
import {
  Player,
  MatchCategory,
  Session,
  Match,
  SpinResult,
} from "@/types/mabar";
import { Shuttlecock3D } from "@/components/Shuttlecock3D";
import { SplashScreen } from "@/components/SplashScreen";
import { Header } from "@/components/Header";
import { SessionBar, type MainTab } from "@/components/SessionBar";
import {
  MatchmakingArena,
  type ArenaTabMode,
} from "@/components/MatchmakingArena";
import {
  CourtBoard,
  EditableMatchPayload,
  type MatchWithSets,
  type SetRecord,
} from "@/components/CourtBoard";
import { LiveScoreBoard } from "@/components/LiveScoreBoard";
import { HistoryStandingsPanel } from "@/components/HistoryStandingsPanel";
import { PlayerRoster, EditablePlayerPayload } from "@/components/PlayerRoster";
import { PaymentPanel } from "@/components/PaymentPanel";
import { LoginModal } from "@/components/LoginModal";
import { ScheduleModal } from "@/components/ScheduleModal";
import { LiveScoreLandscape } from "@/components/LiveScoreLandscape";
import {
  MatchNotificationBanner,
  ActiveNotification,
} from "@/components/MatchNotificationBanner";

const emptySubscribe = () => () => {};

type SessionWithArchive = Session & {
  is_completed?: boolean | null;
  is_hidden?: boolean | null;
  hide_payment?: boolean | null;
};

type NotificationInput =
  | { type: "PLAYING" | "QUEUED"; match: Match; key?: string }
  | { type: "SCHEDULE"; session: Session; isUpdate?: boolean; key?: string };

export default function JSSMabarApp() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const [selectedDate, setSelectedDate] = useState<string>("");
  const [sessions, setSessions] = useState<SessionWithArchive[]>([]);
  const [currentSession, setCurrentSession] =
    useState<SessionWithArchive | null>(null);
  const [scheduleListTab, setScheduleListTab] = useState<"ACTIVE" | "HISTORY">(
    "ACTIVE",
  );
  const [players, setPlayers] = useState<Player[]>([]);
  const [matches, setMatches] = useState<MatchWithSets[]>([]);

  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [showLoginModal, setShowLoginModal] = useState<boolean>(false);
  const [showScheduleModal, setShowScheduleModal] = useState<boolean>(false);
  const [activeNotification, setActiveNotification] =
    useState<ActiveNotification | null>(null);
  const currentSessionIdRef = useRef<string | null>(null);
  const lastNotifiedKeyRef = useRef<string>("");
  const notifSeqRef = useRef<number>(0);

  const [pushEnabled, setPushEnabled] = useState<boolean>(false);
  const [pushLoading, setPushLoading] = useState<boolean>(false);
  const [pushFeedback, setPushFeedback] = useState<string>("");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [logoError, setLogoError] = useState(false);
  const [showIntro, setShowIntro] = useState<boolean>(true);

  const [mainTab, setMainTab] = useState<MainTab>("ARENA");
  const [selectedLiveMatchId, setSelectedLiveMatchId] = useState<string | null>(
    null,
  );
  const [feePerPlayer, setFeePerPlayer] = useState<number>(15000);

  const [newName, setNewName] = useState("");
  const [newGender, setNewGender] = useState<"L" | "P">("L");
  const [newSkillLevel, setNewSkillLevel] =
    useState<SkillLevel>("INTERMEDIATE");
  const [arenaMode, setArenaMode] = useState<ArenaTabMode>("SPIN");
  const [skillTeamA, setSkillTeamA] = useState<SkillFilterOption>("ANY");
  const [skillTeamB, setSkillTeamB] = useState<SkillFilterOption>("ANY");
  const [category, setCategory] = useState<MatchCategory>("AUTO");
  const [selectedCourt, setSelectedCourt] = useState<number | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinResult, setSpinResult] = useState<SpinResult | null>(null);
  const [spinCount, setSpinCount] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmittingMatch, setIsSubmittingMatch] = useState<boolean>(false);

  const latestMatchScoresRef = useRef<
    Record<string, { a: number; b: number }>
  >({});
  const pendingScoreCountRef = useRef<Record<string, number>>({});

  const [reqA1, setReqA1] = useState("");
  const [reqA2, setReqA2] = useState("");
  const [reqB1, setReqB1] = useState("");
  const [reqB2, setReqB2] = useState("");

  const pushNotification = useCallback(
    (notif: NotificationInput, dedup = false) => {
      const nextSeq = notifSeqRef.current + 1;
      const baseKey =
        notif.key ??
        (notif.type === "SCHEDULE"
          ? `session-${notif.session.id}-${notif.session.play_date}-${notif.session.title ?? ""}-${
              notif.isUpdate ? "UPDATE" : "INSERT"
            }`
          : `${notif.match.id}-${notif.type}-${notif.match.court_number ?? 0}`);

      if (dedup && lastNotifiedKeyRef.current === baseKey) return;

      notifSeqRef.current = nextSeq;
      lastNotifiedKeyRef.current = baseKey;

      const finalNotif: ActiveNotification =
        notif.type === "SCHEDULE"
          ? {
              key: dedup ? baseKey : `${baseKey}#${nextSeq}`,
              type: "SCHEDULE",
              session: notif.session,
              isUpdate: notif.isUpdate,
            }
          : {
              key: dedup ? baseKey : `${baseKey}#${nextSeq}`,
              type: notif.type,
              match: notif.match,
            };

      setActiveNotification(finalNotif);
    },
    [],
  );

  useEffect(() => {
    currentSessionIdRef.current = currentSession?.id ?? null;
  }, [currentSession?.id]);

  useEffect(() => {
    queueMicrotask(() => {
      const params = new URLSearchParams(window.location.search);
      const dateParam = params.get("date");
      if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
        setSelectedDate(dateParam);
      } else {
        setSelectedDate(new Date().toLocaleDateString("en-CA"));
      }
    });
  }, []);

  useEffect(() => {
    if (!isClient) return;
    isDevicePushEnabled()
      .then((enabled) => setPushEnabled(enabled))
      .catch(() => {});
  }, [isClient]);

  const handleEnableDevicePush = async () => {
    setPushLoading(true);
    setPushFeedback("");
    try {
      await subscribeDevicePush();
      setPushEnabled(true);
      setPushFeedback(
        "Notifikasi HP aktif! Info jadwal & giliran main akan masuk ke layar HP.",
      );
    } catch (err: unknown) {
      setPushFeedback(
        err instanceof Error
          ? err.message
          : "Gagal mengaktifkan notifikasi HP.",
      );
    } finally {
      setPushLoading(false);
    }
  };

  const handleTestDevicePush = async () => {
    setPushLoading(true);
    setPushFeedback("");
    const result = await sendBroadcastPush({
      title: "Tes Notifikasi JSS Mabar",
      body: "Notifikasi HP berhasil terhubung!",
      url: selectedDate ? `/?date=${selectedDate}` : "/",
      tag: "jss-test-notif",
    });
    setPushLoading(false);

    if (!result.ok) {
      setPushFeedback(`Gagal kirim: ${result.error}`);
    } else if ((result.total ?? 0) === 0) {
      setPushFeedback(
        "Belum ada perangkat terdaftar di tabel push_subscriptions (0 perangkat).",
      );
    } else if ((result.sent ?? 0) > 0) {
      setPushFeedback(
        `Terkirim ke ${result.sent} dari ${result.total} perangkat!`,
      );
    } else {
      setPushFeedback(
        `Gagal ke semua perangkat: ${result.lastError || "Cek VAPID key"}`,
      );
    }
  };

  useEffect(() => {
    const introTimer = setTimeout(() => {
      setShowIntro(false);
    }, 650);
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
      .limit(40);
    if (data) setSessions(data as SessionWithArchive[]);
  }, []);

  const fetchSessionData = useCallback(async (date: string) => {
    if (!date) return;

    const { data: sessionData } = await supabase
      .from("sessions")
      .select("*")
      .eq("play_date", date)
      .maybeSingle();

    setCurrentSession(sessionData as SessionWithArchive | null);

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
    if (matchData) {
      const merged = (matchData as MatchWithSets[]).map((m) => {
        const pending = pendingScoreCountRef.current[m.id] ?? 0;
        const cached = latestMatchScoresRef.current[m.id];
        if (pending > 0 && cached) {
          return { ...m, score_a: cached.a, score_b: cached.b };
        }
        return m;
      });
      setMatches(merged);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    async function loadInitialSessions() {
      const { data } = await supabase
        .from("sessions")
        .select("*")
        .order("play_date", { ascending: false })
        .limit(40);
      if (!ignore && data) {
        setSessions(data as SessionWithArchive[]);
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
      setCurrentSession(sessionData as SessionWithArchive | null);
      setSpinResult(null);
      setSelectedCourt(null);
      setReqA1("");
      setReqA2("");
      setReqB1("");
      setReqB2("");
      latestMatchScoresRef.current = {};
      pendingScoreCountRef.current = {};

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
      if (matchData) setMatches(matchData as MatchWithSets[]);
    }
    loadSessionByDate();
    return () => {
      ignore = true;
    };
  }, [selectedDate]);

  useEffect(() => {
    if (!selectedDate) return;

    let refreshTimer: ReturnType<typeof setTimeout> | null = null;
    const scheduleSessionRefresh = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        fetchSessionData(selectedDate);
      }, 250);
    };

    const channel = supabase
      .channel("jss-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "sessions" },
        (payload) => {
          fetchSessions();
          scheduleSessionRefresh();

          if (
            payload.eventType === "INSERT" ||
            payload.eventType === "UPDATE"
          ) {
            const rawSession =
              payload.new as Partial<SessionWithArchive> | null;
            if (
              rawSession &&
              rawSession.id &&
              rawSession.play_date &&
              !rawSession.is_hidden &&
              !rawSession.is_completed
            ) {
              pushNotification(
                {
                  type: "SCHEDULE",
                  session: rawSession as Session,
                  isUpdate: payload.eventType === "UPDATE",
                },
                true,
              );
            }
          }
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "players" },
        () => {
          scheduleSessionRefresh();
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "matches" },
        (payload) => {
          scheduleSessionRefresh();

          if (
            payload.eventType === "INSERT" ||
            payload.eventType === "UPDATE"
          ) {
            const raw = payload.new as Partial<Match> | null;
            if (
              raw &&
              raw.id &&
              raw.session_id === currentSessionIdRef.current &&
              !raw.is_finished &&
              Array.isArray(raw.team_a) &&
              Array.isArray(raw.team_b)
            ) {
              const notifType: "PLAYING" | "QUEUED" =
                raw.status === "QUEUED" ? "QUEUED" : "PLAYING";
              const teamSignature = [...raw.team_a, ...raw.team_b]
                .map((p) => p.id)
                .sort()
                .join(",");
              const notifKey = `${raw.id}-${notifType}-${raw.court_number ?? 0}-${teamSignature}`;

              pushNotification(
                {
                  key: notifKey,
                  match: raw as Match,
                  type: notifType,
                },
                true,
              );
            }
          }
        },
      )
      .subscribe();

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      supabase.removeChannel(channel);
    };
  }, [selectedDate, fetchSessions, fetchSessionData, pushNotification]);

  const activeMatches = matches
    .filter((m) => !m.is_finished && m.status !== "QUEUED")
    .sort((a, b) => (a.court_number ?? 99) - (b.court_number ?? 99));

  const queuedMatches = matches
    .filter((m) => !m.is_finished && m.status === "QUEUED")
    .sort((a, b) => a.match_number - b.match_number);

  const nonQueuedMatches = matches.filter((m) => m.status !== "QUEUED");

  const finishedMatches = matches.filter(
    (m) => m.is_finished || m.status === "FINISHED",
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      setAuthError("Email atau password admin salah.");
    } else {
      setShowLoginModal(false);
      setEmail("");
      setPassword("");
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setMainTab("ARENA");
  };

  const createSession = async (copyFromLatest = false) => {
    if (!selectedDate) return;

    const { data: created, error } = await supabase
      .from("sessions")
      .insert({
        play_date: selectedDate,
        title: `Mabar JSS ${selectedDate}`,
        is_completed: false,
        is_hidden: false,
        hide_payment: true,
      })
      .select()
      .single();

    if (error || !created) return;

    pushNotification({
      type: "SCHEDULE",
      session: created as Session,
      isUpdate: false,
    });

    void sendBroadcastPush({
      title: "Jadwal Mabar JSS Baru",
      body: `${created.title || `Mabar JSS ${created.play_date}`} (${created.play_date})`,
      url: `/?date=${created.play_date}`,
      tag: `schedule-${created.id}`,
    });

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
          skill_level: p.skill_level ?? "INTERMEDIATE",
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

  const handleToggleSessionCompleted = async (session: SessionWithArchive) => {
    if (!isAdmin) return;
    setErrorMsg("");
    const nextCompleted = !Boolean(session.is_completed);

    const { error } = await supabase
      .from("sessions")
      .update({ is_completed: nextCompleted })
      .eq("id", session.id);

    if (error) {
      setErrorMsg(
        "Pastikan kolom is_completed & is_hidden sudah ditambahkan di Supabase.",
      );
      return;
    }

    await fetchSessions();
    await fetchSessionData(selectedDate);
  };

  const handleToggleSessionHidden = async (session: SessionWithArchive) => {
    if (!isAdmin) return;
    setErrorMsg("");
    const nextHidden = !Boolean(session.is_hidden);

    const { error } = await supabase
      .from("sessions")
      .update({ is_hidden: nextHidden })
      .eq("id", session.id);

    if (error) {
      setErrorMsg(
        "Pastikan kolom is_completed & is_hidden sudah ditambahkan di Supabase.",
      );
      return;
    }

    await fetchSessions();
    await fetchSessionData(selectedDate);
  };

  const handleTogglePaymentHidden = async (session: SessionWithArchive) => {
    if (!isAdmin) return;
    setErrorMsg("");
    const currentHidden = session.hide_payment ?? true;
    const nextHidden = !currentHidden;

    const { error } = await supabase
      .from("sessions")
      .update({ hide_payment: nextHidden })
      .eq("id", session.id);

    if (error) {
      setErrorMsg(
        "Pastikan kolom hide_payment sudah ditambahkan di Supabase SQL Editor.",
      );
      return;
    }

    await fetchSessions();
    await fetchSessionData(selectedDate);
  };

  const handleSaveBulkSchedules = async (
    items: { play_date: string; title: string }[],
  ) => {
    let lastSavedSession: Session | null = null;
    let lastWasUpdate = false;

    for (const item of items) {
      const { data: existing } = await supabase
        .from("sessions")
        .select("id")
        .eq("play_date", item.play_date)
        .maybeSingle();

      if (existing) {
        const { data: updated } = await supabase
          .from("sessions")
          .update({ title: item.title })
          .eq("id", existing.id)
          .select()
          .single();

        if (updated) {
          lastSavedSession = updated as Session;
          lastWasUpdate = true;
        }
      } else {
        const { data: inserted } = await supabase
          .from("sessions")
          .insert({
            play_date: item.play_date,
            title: item.title,
            is_completed: false,
            is_hidden: false,
            hide_payment: true,
          })
          .select()
          .single();

        if (inserted) {
          lastSavedSession = inserted as Session;
          lastWasUpdate = false;
        }
      }
    }

    await fetchSessions();
    if (items.length > 0) {
      setSelectedDate(items[items.length - 1].play_date);
      await fetchSessionData(items[items.length - 1].play_date);
    }

    setShowScheduleModal(false);

    if (lastSavedSession) {
      pushNotification({
        type: "SCHEDULE",
        session: lastSavedSession,
        isUpdate: lastWasUpdate,
      });

      void sendBroadcastPush({
        title: lastWasUpdate
          ? "Jadwal Mabar JSS Diperbarui"
          : "Jadwal Mabar JSS Baru",
        body: `${lastSavedSession.title || `Mabar JSS ${lastSavedSession.play_date}`} (${
          lastSavedSession.play_date
        })`,
        url: `/?date=${lastSavedSession.play_date}`,
        tag: `schedule-${lastSavedSession.id}`,
      });
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    if (!isAdmin) return;
    const confirmed = window.confirm(
      "Hapus permanen jadwal ini beserta seluruh data pemain dan pertandingan di database?",
    );
    if (!confirmed) return;

    setErrorMsg("");
    await supabase.from("matches").delete().eq("session_id", sessionId);
    await supabase.from("players").delete().eq("session_id", sessionId);
    const { error } = await supabase
      .from("sessions")
      .delete()
      .eq("id", sessionId);

    if (error) {
      setErrorMsg("Gagal menghapus jadwal dari database: " + error.message);
      return;
    }

    await fetchSessions();
    await fetchSessionData(selectedDate);
  };

  const handleAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSession || !newName.trim()) return;

    const nextOrder =
      players.length > 0
        ? Math.max(...players.map((p) => p.arrival_order)) + 1
        : 1;

    await supabase.from("players").insert({
      session_id: currentSession.id,
      arrival_order: nextOrder,
      name: newName.trim(),
      gender: newGender,
      skill_level: newSkillLevel,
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
    if (player.status === "PLAYING" || player.status === "OUT") return;
    const nextStatus = player.status === "REST" ? "STANDBY" : "REST";
    await supabase
      .from("players")
      .update({ status: nextStatus })
      .eq("id", player.id);
    fetchSessionData(selectedDate);
  };

  const toggleHome = async (player: Player) => {
    if (player.status === "PLAYING") {
      setErrorMsg(
        `Selesaikan atau batalkan match ${player.name} dulu sebelum menandai pulang.`,
      );
      return;
    }
    setErrorMsg("");
    const nextStatus = player.status === "OUT" ? "STANDBY" : "OUT";
    await supabase
      .from("players")
      .update({ status: nextStatus })
      .eq("id", player.id);
    fetchSessionData(selectedDate);
  };

  const handleUpdatePlayer = async (payload: EditablePlayerPayload) => {
    setErrorMsg("");
    const { error } = await supabase
      .from("players")
      .update({
        name: payload.name,
        gender: payload.gender,
        skill_level: payload.skill_level,
        match_count: payload.match_count,
        arrival_order: payload.arrival_order,
        status: payload.status,
        is_paid: payload.is_paid,
      })
      .eq("id", payload.id);

    if (error) {
      setErrorMsg("Gagal memperbarui data member: " + error.message);
      return;
    }
    fetchSessionData(selectedDate);
  };

  const deletePlayer = async (id: string) => {
    await supabase.from("players").delete().eq("id", id);
    fetchSessionData(selectedDate);
  };

  const handleSpin = () => {
    setErrorMsg("");
    try {
      const effectiveMode = arenaMode === "SKILL" ? "SKILL" : "RANDOM";
      const result = generateSpinMatch(
        players,
        category,
        nonQueuedMatches,
        queuedMatches,
        effectiveMode,
        skillTeamA,
        skillTeamB,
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

    if (!pA1 || !pA2 || !pB1 || !pB2) {
      setErrorMsg("Pemain tidak ditemukan atau sudah pulang.");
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

  const resetFormSelection = () => {
    setSpinResult(null);
    setSelectedCourt(null);
    setReqA1("");
    setReqA2("");
    setReqB1("");
    setReqB2("");
  };

  const validateSpinPlayersAvailable = (): string | null => {
    if (!spinResult) return "Belum ada pasangan pemain yang dipilih.";
    const selectedIds = [...spinResult.teamA, ...spinResult.teamB].map(
      (p) => p.id,
    );

    const busyPlayer = players.find(
      (p) =>
        selectedIds.includes(p.id) &&
        (p.status === "PLAYING" || p.status === "OUT"),
    );
    if (busyPlayer) {
      return busyPlayer.status === "PLAYING"
        ? `${busyPlayer.name} sudah sedang bertanding di lapangan. Silakan Spin ulang.`
        : `${busyPlayer.name} sudah ditandai pulang. Silakan Spin ulang.`;
    }

    const queuedMatch = queuedMatches.find((qm) =>
      [...qm.team_a, ...qm.team_b].some((p) => selectedIds.includes(p.id)),
    );
    if (queuedMatch) {
      return `Salah satu pemain sudah masuk di Antrean #${queuedMatch.match_number}. Silakan Spin ulang.`;
    }

    return null;
  };

  const startMatch = async () => {
    if (!currentSession || !spinResult || isSubmittingMatch) return;
    if (selectedCourt === null) {
      setErrorMsg("Pilih nomor lapangan (Lap. 1, 2, atau 3) terlebih dahulu.");
      return;
    }

    const conflictError = validateSpinPlayersAvailable();
    if (conflictError) {
      setErrorMsg(conflictError);
      return;
    }

    const isCourtBusy = activeMatches.some(
      (m) => m.court_number === selectedCourt,
    );
    if (isCourtBusy) {
      setErrorMsg(
        `Lapangan ${selectedCourt} masih dipakai. Pilih lapangan lain atau klik "+ Masuk Antrean".`,
      );
      return;
    }

    setErrorMsg("");
    setIsSubmittingMatch(true);
    try {
      const nextMatchNum =
        matches.length > 0
          ? Math.max(...matches.map((m) => m.match_number)) + 1
          : 1;

      const { data: insertedMatch, error } = await supabase
        .from("matches")
        .insert({
          session_id: currentSession.id,
          match_number: nextMatchNum,
          category: spinResult.resolvedCategory,
          team_a: spinResult.teamA,
          team_b: spinResult.teamB,
          is_finished: false,
          status: "PLAYING",
          court_number: selectedCourt,
          score_a: 0,
          score_b: 0,
          set_number: 1,
          sets_a: 0,
          sets_b: 0,
          set_history: [],
          started_at: new Date().toISOString(),
          elapsed_seconds: 0,
          timer_running: false,
          last_started_at: null,
        })
        .select()
        .single();

      if (error || !insertedMatch) {
        const detail = error
          ? `${error.message}${error.details ? ` (${error.details})` : ""}`
          : "Data tidak dikembalikan setelah insert (cek RLS policy tabel matches).";
        setErrorMsg(`Gagal memulai match: ${detail}`);
        return;
      }

      pushNotification({
        type: "PLAYING",
        match: insertedMatch as Match,
      });

      const teamAStr = spinResult.teamA.map((p) => p.name).join(" & ");
      const teamBStr = spinResult.teamB.map((p) => p.name).join(" & ");
      void sendBroadcastPush({
        title: `Giliran Main · Lapangan ${selectedCourt}`,
        body: `Partai #${nextMatchNum}: ${teamAStr} VS ${teamBStr}`,
        url: `/?date=${selectedDate}`,
        tag: `match-${insertedMatch.id}`,
      });

      const selectedIds = [...spinResult.teamA, ...spinResult.teamB].map(
        (p) => p.id,
      );
      await supabase
        .from("players")
        .update({ status: "PLAYING" })
        .in("id", selectedIds);

      resetFormSelection();
      await fetchSessionData(selectedDate);
    } finally {
      setIsSubmittingMatch(false);
    }
  };

  const queueMatch = async () => {
    if (!currentSession || !spinResult || isSubmittingMatch) return;

    const conflictError = validateSpinPlayersAvailable();
    if (conflictError) {
      setErrorMsg(conflictError);
      return;
    }

    setErrorMsg("");
    setIsSubmittingMatch(true);
    try {
      const nextMatchNum =
        matches.length > 0
          ? Math.max(...matches.map((m) => m.match_number)) + 1
          : 1;

      const { data: insertedMatch, error } = await supabase
        .from("matches")
        .insert({
          session_id: currentSession.id,
          match_number: nextMatchNum,
          category: spinResult.resolvedCategory,
          team_a: spinResult.teamA,
          team_b: spinResult.teamB,
          is_finished: false,
          status: "QUEUED",
          court_number: null,
          score_a: 0,
          score_b: 0,
          set_number: 1,
          sets_a: 0,
          sets_b: 0,
          set_history: [],
          started_at: null,
          elapsed_seconds: 0,
          timer_running: false,
          last_started_at: null,
        })
        .select()
        .single();

      if (error || !insertedMatch) {
        const detail = error
          ? `${error.message}${error.details ? ` (${error.details})` : ""}`
          : "Data tidak dikembalikan setelah insert (cek RLS policy tabel matches).";
        setErrorMsg(`Gagal masuk antrean: ${detail}`);
        return;
      }

      pushNotification({
        type: "QUEUED",
        match: insertedMatch as Match,
      });

      const teamAStr = spinResult.teamA.map((p) => p.name).join(" & ");
      const teamBStr = spinResult.teamB.map((p) => p.name).join(" & ");
      void sendBroadcastPush({
        title: `Masuk Antrean · Partai #${nextMatchNum}`,
        body: `${teamAStr} VS ${teamBStr}`,
        url: `/?date=${selectedDate}`,
        tag: `queue-${insertedMatch.id}`,
      });

      resetFormSelection();
      await fetchSessionData(selectedDate);
    } finally {
      setIsSubmittingMatch(false);
    }
  };

  const promoteQueuedMatch = async (match: Match, targetCourt: number) => {
    if (isSubmittingMatch) return;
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
    const unavailablePlayer = players.find(
      (p) =>
        matchPlayerIds.includes(p.id) &&
        (p.status === "PLAYING" || p.status === "OUT"),
    );

    if (unavailablePlayer) {
      setErrorMsg(
        unavailablePlayer.status === "PLAYING"
          ? `${unavailablePlayer.name} sedang bertanding di lapangan lain.`
          : `${unavailablePlayer.name} sudah ditandai pulang. Edit antrean terlebih dahulu.`,
      );
      return;
    }

    setIsSubmittingMatch(true);
    try {
      const { data: updatedMatch } = await supabase
        .from("matches")
        .update({
          status: "PLAYING",
          court_number: targetCourt,
          score_a: 0,
          score_b: 0,
          set_number: 1,
          sets_a: 0,
          sets_b: 0,
          set_history: [],
          started_at: new Date().toISOString(),
          elapsed_seconds: 0,
          timer_running: false,
          last_started_at: null,
        })
        .eq("id", match.id)
        .select()
        .single();

      if (updatedMatch) {
        pushNotification({
          type: "PLAYING",
          match: updatedMatch as Match,
        });

        const teamAStr = match.team_a.map((p) => p.name).join(" & ");
        const teamBStr = match.team_b.map((p) => p.name).join(" & ");
        void sendBroadcastPush({
          title: `Giliran Main · Lapangan ${targetCourt}`,
          body: `Partai #${match.match_number}: ${teamAStr} VS ${teamBStr}`,
          url: `/?date=${selectedDate}`,
          tag: `match-${match.id}`,
        });
      }

      await supabase
        .from("players")
        .update({ status: "PLAYING" })
        .in("id", matchPlayerIds);

      await fetchSessionData(selectedDate);
    } finally {
      setIsSubmittingMatch(false);
    }
  };

  const handleUpdateMatch = async (payload: EditableMatchPayload) => {
    setErrorMsg("");
    const original = matches.find((m) => m.id === payload.id);
    if (!original) return;

    const updatedCategory = detectCategoryFromTeams(
      payload.team_a,
      payload.team_b,
    );

    if (!original.is_finished && original.status !== "QUEUED") {
      const oldIds = [...original.team_a, ...original.team_b].map((p) => p.id);
      const newIds = [...payload.team_a, ...payload.team_b].map((p) => p.id);

      const removedIds = oldIds.filter((id) => !newIds.includes(id));
      const addedIds = newIds.filter((id) => !oldIds.includes(id));

      if (removedIds.length > 0) {
        await supabase
          .from("players")
          .update({ status: "STANDBY" })
          .in("id", removedIds);
      }
      if (addedIds.length > 0) {
        await supabase
          .from("players")
          .update({ status: "PLAYING" })
          .in("id", addedIds);
      }
    }

    const { data: updatedMatch } = await supabase
      .from("matches")
      .update({
        match_number: payload.match_number,
        court_number: payload.court_number,
        team_a: payload.team_a,
        team_b: payload.team_b,
        category: updatedCategory,
      })
      .eq("id", payload.id)
      .select()
      .single();

    if (updatedMatch && !updatedMatch.is_finished) {
      const notifType: "PLAYING" | "QUEUED" =
        updatedMatch.status === "QUEUED" ? "QUEUED" : "PLAYING";
      pushNotification({
        type: notifType,
        match: updatedMatch as Match,
      });

      const teamAStr = payload.team_a.map((p) => p.name).join(" & ");
      const teamBStr = payload.team_b.map((p) => p.name).join(" & ");
      void sendBroadcastPush({
        title:
          notifType === "QUEUED"
            ? `Update Antrean · Partai #${payload.match_number}`
            : `Update Lapangan ${payload.court_number ?? 1} · Partai #${payload.match_number}`,
        body: `${teamAStr} VS ${teamBStr}`,
        url: `/?date=${selectedDate}`,
        tag: `match-${updatedMatch.id}`,
      });
    }

    fetchSessionData(selectedDate);
  };

  const handleUpdateScore = async (
    match: Match,
    team: "A" | "B",
    delta: 1 | -1,
  ) => {
    if (!isAdmin) return;
    const cached = latestMatchScoresRef.current[match.id];
    const baseA = cached ? cached.a : (match.score_a ?? 0);
    const baseB = cached ? cached.b : (match.score_b ?? 0);

    const nextA = team === "A" ? Math.max(0, baseA + delta) : baseA;
    const nextB = team === "B" ? Math.max(0, baseB + delta) : baseB;

    if (nextA === baseA && nextB === baseB) return;

    latestMatchScoresRef.current[match.id] = { a: nextA, b: nextB };
    pendingScoreCountRef.current[match.id] =
      (pendingScoreCountRef.current[match.id] ?? 0) + 1;

    const field = team === "A" ? "score_a" : "score_b";
    const nextScore = team === "A" ? nextA : nextB;

    setMatches((prev) =>
      prev.map((m) =>
        m.id === match.id ? { ...m, score_a: nextA, score_b: nextB } : m,
      ),
    );

    try {
      const { error } = await supabase
        .from("matches")
        .update({ [field]: nextScore })
        .eq("id", match.id);

      if (error) {
        delete latestMatchScoresRef.current[match.id];
        fetchSessionData(selectedDate);
      }
    } finally {
      const remaining = Math.max(
        0,
        (pendingScoreCountRef.current[match.id] ?? 1) - 1,
      );
      pendingScoreCountRef.current[match.id] = remaining;
      if (remaining === 0) {
        delete latestMatchScoresRef.current[match.id];
      }
    }
  };

  const handleResetMatchScore = async (match: MatchWithSets) => {
    if (!isAdmin) return;
    setErrorMsg("");
    delete latestMatchScoresRef.current[match.id];
    pendingScoreCountRef.current[match.id] = 0;

    setMatches((prev) =>
      prev.map((m) =>
        m.id === match.id ? { ...m, score_a: 0, score_b: 0 } : m,
      ),
    );
    await supabase
      .from("matches")
      .update({ score_a: 0, score_b: 0 })
      .eq("id", match.id);
  };

  const handleFinishSet = async (match: MatchWithSets) => {
    if (!isAdmin) return;
    const cached = latestMatchScoresRef.current[match.id];
    const scoreA = cached ? cached.a : (match.score_a ?? 0);
    const scoreB = cached ? cached.b : (match.score_b ?? 0);

    if (scoreA === scoreB) {
      setErrorMsg(
        "Skor masih seri—pastikan ada selisih poin sebelum menyimpan set.",
      );
      return;
    }

    setErrorMsg("");
    delete latestMatchScoresRef.current[match.id];
    pendingScoreCountRef.current[match.id] = 0;

    const currentSet = match.set_number ?? 1;
    const prevHistory = Array.isArray(match.set_history)
      ? match.set_history
      : [];
    const nextHistory: SetRecord[] = [
      ...prevHistory,
      { set: currentSet, a: scoreA, b: scoreB },
    ];
    const nextSetsA = (match.sets_a ?? 0) + (scoreA > scoreB ? 1 : 0);
    const nextSetsB = (match.sets_b ?? 0) + (scoreB > scoreA ? 1 : 0);
    const nextSetNumber = currentSet + 1;

    const { error } = await supabase
      .from("matches")
      .update({
        set_number: nextSetNumber,
        sets_a: nextSetsA,
        sets_b: nextSetsB,
        set_history: nextHistory,
        score_a: 0,
        score_b: 0,
      })
      .eq("id", match.id);

    if (error) {
      setErrorMsg(`Gagal menyimpan set: ${error.message}`);
      return;
    }

    fetchSessionData(selectedDate);
  };

  const handleSwapSides = async (match: MatchWithSets) => {
    if (!isAdmin) return;
    setErrorMsg("");
    const cached = latestMatchScoresRef.current[match.id];
    const currentA = cached ? cached.a : (match.score_a ?? 0);
    const currentB = cached ? cached.b : (match.score_b ?? 0);
    delete latestMatchScoresRef.current[match.id];
    pendingScoreCountRef.current[match.id] = 0;

    const nextTeamA = match.team_b;
    const nextTeamB = match.team_a;
    const nextScoreA = currentB;
    const nextScoreB = currentA;
    const nextSetsA = match.sets_b ?? 0;
    const nextSetsB = match.sets_a ?? 0;
    const nextHistory: SetRecord[] = Array.isArray(match.set_history)
      ? match.set_history.map((item) => ({
          set: item.set,
          a: item.b,
          b: item.a,
        }))
      : [];

    setMatches((prev) =>
      prev.map((m) =>
        m.id === match.id
          ? {
              ...m,
              team_a: nextTeamA,
              team_b: nextTeamB,
              score_a: nextScoreA,
              score_b: nextScoreB,
              sets_a: nextSetsA,
              sets_b: nextSetsB,
              set_history: nextHistory,
            }
          : m,
      ),
    );

    const { error } = await supabase
      .from("matches")
      .update({
        team_a: nextTeamA,
        team_b: nextTeamB,
        score_a: nextScoreA,
        score_b: nextScoreB,
        sets_a: nextSetsA,
        sets_b: nextSetsB,
        set_history: nextHistory,
      })
      .eq("id", match.id);

    if (error) {
      setErrorMsg(`Gagal menukar sisi lapangan: ${error.message}`);
      fetchSessionData(selectedDate);
    }
  };

  const handleOpenLiveScore = (match: MatchWithSets) => {
    setSelectedLiveMatchId(match.id);
    setMainTab("LIVE_SCORE");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelQueuedMatch = async (matchId: string) => {
    if (isSubmittingMatch) return;
    setIsSubmittingMatch(true);
    try {
      await supabase.from("matches").delete().eq("id", matchId);
      await fetchSessionData(selectedDate);
    } finally {
      setIsSubmittingMatch(false);
    }
  };

  const cancelActiveMatch = async (match: Match) => {
    if (isSubmittingMatch) return;
    setIsSubmittingMatch(true);
    delete latestMatchScoresRef.current[match.id];
    pendingScoreCountRef.current[match.id] = 0;
    try {
      await supabase.from("matches").delete().eq("id", match.id);
      const matchIds = [...match.team_a, ...match.team_b].map((p) => p.id);
      await supabase
        .from("players")
        .update({ status: "STANDBY" })
        .in("id", matchIds);
      await fetchSessionData(selectedDate);
    } finally {
      setIsSubmittingMatch(false);
    }
  };

  const finishMatch = async (match: Match) => {
    if (isSubmittingMatch) return;
    setIsSubmittingMatch(true);
    delete latestMatchScoresRef.current[match.id];
    pendingScoreCountRef.current[match.id] = 0;
    try {
      await supabase
        .from("matches")
        .update({
          is_finished: true,
          status: "FINISHED",
          timer_running: false,
          last_started_at: null,
        })
        .eq("id", match.id);

      const matchPlayers = [...match.team_a, ...match.team_b];
      await Promise.all(
        matchPlayers.map((mp) => {
          const current = players.find((p) => p.id === mp.id);
          if (!current) return Promise.resolve();
          return supabase
            .from("players")
            .update({
              status: "STANDBY",
              match_count: current.match_count + 1,
              last_played_match: match.match_number,
            })
            .eq("id", mp.id);
        }),
      );

      await fetchSessionData(selectedDate);
    } finally {
      setIsSubmittingMatch(false);
    }
  };

  if (!isClient || !selectedDate) {
    return <main className="min-h-screen bg-[#07090F]" />;
  }

  const isPaymentHiddenForMember = currentSession?.hide_payment ?? true;

  const effectiveMainTab: MainTab =
    !isAdmin &&
    (mainTab === "LIVE_SCORE" ||
      (mainTab === "PAYMENT" && isPaymentHiddenForMember))
      ? "ARENA"
      : mainTab;

  const todayStr = new Date().toLocaleDateString("en-CA");

  const activeSessionsList = sessions.filter((s) =>
    isAdmin
      ? !s.is_completed
      : !s.is_completed && !s.is_hidden && s.play_date >= todayStr,
  );
  const completedSessionsList = sessions.filter((s) => Boolean(s.is_completed));
  const displayedSessionsInCard =
    isAdmin && scheduleListTab === "HISTORY"
      ? completedSessionsList
      : activeSessionsList;

  const isBlockedForMember =
    !isAdmin &&
    Boolean(
      currentSession?.is_hidden ||
        currentSession?.is_completed ||
        (currentSession && currentSession.play_date < todayStr),
    );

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

  const standbyPlayers = players.filter(
    (p) => p.status === "STANDBY" && !queuedPlayerMap.has(p.id),
  );

  const sortedDisplayPlayers = [
    ...sortByPriority(players, latestMatchNum),
    ...players.filter((p) => p.status === "PLAYING" || p.status === "REST"),
    ...players.filter((p) => p.status === "OUT"),
  ];
  const isFirstMatch = matches.length === 0;

  const paidCount = players.filter((p) => Boolean(p.is_paid)).length;
  const unpaidCount = players.length - paidCount;

  return (
    <div className="relative min-h-screen bg-[radial-gradient(ellipse_at_top,#161D30_0%,#090C14_48%,#05070B_100%)] text-white pb-20 selection:bg-[#F5B82E] selection:text-black overflow-x-clip">
      {/* Ambient 3D Lighting Orbs */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none flex items-center justify-center overflow-hidden"
      >
        <div className="absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-[#F5B82E]/[0.09] blur-[120px] animate-pulse" />
        <div className="absolute top-1/3 right-1/4 w-96 h-96 rounded-full bg-indigo-500/[0.08] blur-[130px]" />
        <div className="relative flex items-center justify-center">
          <div className="absolute w-72 h-72 sm:w-[440px] sm:h-[440px] rounded-full bg-[#F5B82E]/[0.08] blur-3xl" />
          <Image
            src="/logo-jss-background.png"
            alt=""
            width={440}
            height={440}
            unoptimized
            className="w-72 h-72 sm:w-[440px] sm:h-[440px] object-contain opacity-[0.14] select-none"
          />
        </div>
      </div>

      <SplashScreen
        showIntro={showIntro}
        onFinish={() => setShowIntro(false)}
        logoError={logoError}
        onLogoError={() => setLogoError(true)}
      />

      <div className="relative z-10">
        <Header
          isAdmin={isAdmin}
          logoError={logoError}
          onLogoError={() => setLogoError(true)}
          onOpenLogin={() => setShowLoginModal(true)}
          onLogout={handleLogout}
        />

        <MatchNotificationBanner
          notification={activeNotification}
          onDismiss={() => setActiveNotification(null)}
        />

        <main className="max-w-6xl mx-auto px-3 sm:px-4 pt-6 space-y-6">
          {/* 3D Glossy Notification Bubble */}
          {(isAdmin || !pushEnabled || Boolean(pushFeedback)) && (
            <div className="px-4 sm:px-5 py-3.5 rounded-[30px] bg-gradient-to-b from-[#1E2538] via-[#141927] to-[#0D1019] backdrop-blur-md border border-slate-500/45 border-b-[4px] border-b-black/90 shadow-[inset_0_1px_1px_rgba(255,255,255,0.22),0_18px_38px_rgba(0,0,0,0.85)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#CA8A04] text-black flex items-center justify-center shrink-0 border border-yellow-200 shadow-[inset_0_2px_3px_rgba(255,255,255,0.8),0_6px_16px_rgba(245,184,46,0.45)]">
                  {pushEnabled ? (
                    <BellRing className="w-4 h-4" />
                  ) : (
                    <Bell className="w-4 h-4" />
                  )}
                </div>
                <div className="text-xs">
                  <p className="font-black text-white tracking-wide">
                    {pushEnabled
                      ? "Notifikasi Layar HP Aktif"
                      : "Aktifkan Notifikasi Jadwal & Giliran Main di HP"}
                  </p>
                  {pushFeedback && (
                    <p className="text-[11px] font-bold text-[#FDE047] mt-0.5">
                      {pushFeedback}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 overflow-x-auto pb-0.5 sm:pb-0">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={handleTestDevicePush}
                    disabled={pushLoading}
                    className="px-4 py-2 rounded-full text-xs font-black bg-gradient-to-b from-[#2E3752] to-[#1B2133] text-white border border-slate-400/50 border-b-[3px] border-b-black hover:border-[#FDE047] hover:-translate-y-0.5 active:translate-y-[1px] transition cursor-pointer disabled:opacity-50 whitespace-nowrap shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]"
                  >
                    Tes Kirim
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleEnableDevicePush}
                  disabled={pushLoading}
                  className={`px-4 py-2 rounded-full text-xs font-black transition cursor-pointer whitespace-nowrap hover:-translate-y-0.5 active:translate-y-[1px] ${
                    pushEnabled
                      ? "bg-gradient-to-b from-[#2A324B] to-[#181D2C] text-[#FDE047] border border-[#F5B82E]/60 border-b-[3px] border-b-black shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]"
                      : "bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#EAB308] text-black border border-yellow-200 border-b-4 border-b-[#92400E] shadow-[inset_0_1px_1px_rgba(255,255,255,0.7),0_8px_20px_rgba(245,184,46,0.35)]"
                  } disabled:opacity-50`}
                >
                  {pushLoading
                    ? "Memproses..."
                    : pushEnabled
                      ? "Perbarui Izin Notif HP"
                      : "Aktifkan Notif HP"}
                </button>
              </div>
            </div>
          )}

          <SessionBar
            selectedDate={selectedDate}
            onDateChange={setSelectedDate}
            sessions={activeSessionsList}
            currentSession={isBlockedForMember ? null : currentSession}
            mainTab={effectiveMainTab}
            onTabChange={setMainTab}
            liveMatchesCount={activeMatches.length}
            finishedMatchesCount={finishedMatches.length}
            paidCount={paidCount}
            unpaidCount={unpaidCount}
            totalPlayers={players.length}
            isAdmin={isAdmin}
            isPaymentHiddenForMember={isPaymentHiddenForMember}
            onCreateSession={createSession}
            onOpenScheduleModal={() => setShowScheduleModal(true)}
          />

          {errorMsg && effectiveMainTab !== "SPIN_MEMBER" && (
            <div className="px-4 py-3 rounded-2xl bg-amber-500/20 border-2 border-amber-400/60 text-xs font-black text-[#FEF08A] shadow-lg">
              {errorMsg}
            </div>
          )}

          {isAdmin && currentSession && (
            <div className="px-4 sm:px-5 py-3 rounded-[28px] bg-gradient-to-b from-[#1D2436] via-[#131826] to-[#0C0F18] border border-slate-500/45 border-b-[4px] border-b-black/90 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2),0_14px_30px_rgba(0,0,0,0.85)] flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-extrabold text-slate-200">
                  Status Sesi:
                </span>
                {currentSession.is_completed ? (
                  <span className="px-3.5 py-1 rounded-full bg-gradient-to-b from-emerald-400/35 to-emerald-600/25 border border-emerald-300/60 text-emerald-100 font-black text-[11px] shadow-[inset_0_1px_1px_rgba(255,255,255,0.25)]">
                    Selesai (Arsip)
                  </span>
                ) : (
                  <span className="px-3.5 py-1 rounded-full bg-gradient-to-b from-amber-400/35 to-amber-600/25 border border-amber-300/60 text-[#FEF08A] font-black text-[11px] shadow-[inset_0_1px_1px_rgba(255,255,255,0.25)]">
                    Aktif
                  </span>
                )}
                {currentSession.is_hidden && (
                  <span className="px-3.5 py-1 rounded-full bg-slate-700/80 border border-slate-400/50 text-white font-bold text-[11px]">
                    Tersembunyi dari Member
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => handleToggleSessionCompleted(currentSession)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-black bg-gradient-to-b from-emerald-400/35 to-emerald-700/35 hover:from-emerald-400/45 border border-emerald-300/60 border-b-[3px] border-b-emerald-950 text-emerald-100 transition cursor-pointer whitespace-nowrap shadow-[inset_0_1px_1px_rgba(255,255,255,0.25)]"
                >
                  {currentSession.is_completed ? (
                    <>
                      <RotateCcw className="w-3.5 h-3.5" />
                      Buka Kembali Sesi
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Tandai Selesai
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleSessionHidden(currentSession)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-extrabold bg-gradient-to-b from-[#2E3752] to-[#1B2133] hover:from-[#384363] border border-slate-400/50 border-b-[3px] border-b-black text-white transition cursor-pointer whitespace-nowrap shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]"
                >
                  {currentSession.is_hidden ? (
                    <>
                      <Eye className="w-3.5 h-3.5 text-[#FDE047]" />
                      Tampilkan ke Member
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5 text-slate-300" />
                      Hide dari Member
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleTogglePaymentHidden(currentSession)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-extrabold bg-gradient-to-b from-[#2E3752] to-[#1B2133] hover:from-[#384363] border border-slate-400/50 border-b-[3px] border-b-black text-white transition cursor-pointer whitespace-nowrap shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]"
                >
                  {isPaymentHiddenForMember ? (
                    <>
                      <Eye className="w-3.5 h-3.5 text-[#FDE047]" />
                      Tampilkan Kas
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5 text-emerald-300" />
                      Hide Kas
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleDeleteSession(currentSession.id)}
                  title="Hapus permanen sesi ini dari database"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black bg-gradient-to-b from-rose-500/35 to-rose-800/35 hover:bg-rose-500 border border-rose-300/60 border-b-[3px] border-b-rose-950 text-rose-100 hover:text-white transition cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus Sesi
                </button>
              </div>
            </div>
          )}

          {!currentSession || isBlockedForMember ? (
            <div className="py-12 px-4 sm:px-6 rounded-[34px] bg-gradient-to-b from-[#1B2133]/95 via-[#121624]/95 to-[#0A0D15]/95 backdrop-blur-md border border-slate-500/45 border-b-[4px] border-b-black shadow-[inset_0_1px_1px_rgba(255,255,255,0.2),0_24px_55px_rgba(0,0,0,0.92)] flex flex-col items-center gap-6">
              <div className="text-center space-y-2">
                <Shuttlecock3D className="w-16 h-16 mx-auto" />
                <p className="text-slate-100 text-sm font-semibold">
                  Belum ada jadwal mabar aktif pada tanggal{" "}
                  <span className="text-[#FDE047] font-black">
                    {selectedDate}
                  </span>
                  .
                </p>
              </div>

              {isAdmin && (
                <div className="flex items-center gap-2 p-1.5 rounded-full bg-[#0C0F18] border border-slate-600/60 shadow-inner">
                  <button
                    type="button"
                    onClick={() => setScheduleListTab("ACTIVE")}
                    className={`px-4 py-1.5 rounded-full text-xs font-black transition cursor-pointer ${
                      scheduleListTab === "ACTIVE"
                        ? "bg-gradient-to-b from-[#FEF08A] to-[#EAB308] text-black shadow"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    Jadwal Aktif ({activeSessionsList.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setScheduleListTab("HISTORY")}
                    className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-black transition cursor-pointer ${
                      scheduleListTab === "HISTORY"
                        ? "bg-gradient-to-b from-[#FEF08A] to-[#EAB308] text-black shadow"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    <Archive className="w-3.5 h-3.5" />
                    Riwayat Selesai ({completedSessionsList.length})
                  </button>
                </div>
              )}

              {displayedSessionsInCard.length > 0 ? (
                <div className="w-full max-w-2xl space-y-3">
                  <p className="text-xs font-black uppercase tracking-wider text-center text-[#FDE047]">
                    {isAdmin && scheduleListTab === "HISTORY"
                      ? "Arsip Jadwal Mabar Selesai (Hanya Admin)"
                      : "Jadwal Mabar JSS Terdaftar (Klik Tanggal untuk Buka)"}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {[...displayedSessionsInCard]
                      .sort((a, b) => a.play_date.localeCompare(b.play_date))
                      .map((s) => (
                        <div
                          key={s.id}
                          className="p-4 rounded-[26px] bg-gradient-to-b from-[#232A3E] to-[#141826] hover:from-[#2B344D] border border-slate-500/45 hover:border-[#FDE047] border-b-[3px] border-b-black shadow-[inset_0_1px_1px_rgba(255,255,255,0.2),0_12px_25px_rgba(0,0,0,0.85)] transition flex flex-col justify-between gap-3"
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedDate(s.play_date)}
                            className="text-left space-y-1.5 cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 text-xs font-black text-white">
                                <Calendar className="w-4 h-4 text-[#FDE047]" />
                                {new Date(
                                  s.play_date + "T00:00:00",
                                ).toLocaleDateString("id-ID", {
                                  weekday: "long",
                                  day: "numeric",
                                  month: "long",
                                })}
                              </div>
                              {isAdmin && s.is_hidden && (
                                <span className="px-2.5 py-0.5 rounded-full bg-slate-700 border border-slate-400/50 text-[10px] font-bold text-white">
                                  Hidden
                                </span>
                              )}
                            </div>
                            <p className="text-xs font-semibold text-slate-200 flex items-start gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-[#FDE047] shrink-0 mt-0.5" />
                              <span>{s.title || "Jadwal Mabar JSS"}</span>
                            </p>
                          </button>

                          {isAdmin && (
                            <div className="pt-2 border-t border-slate-600/40 flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleToggleSessionCompleted(s)}
                                className="flex-1 py-1.5 px-3 rounded-full bg-emerald-500/25 hover:bg-emerald-500/35 border border-emerald-300/60 text-[11px] font-black text-emerald-100 transition cursor-pointer"
                              >
                                {s.is_completed ? "Aktifkan Lagi" : "✓ Selesai"}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleSessionHidden(s)}
                                className="py-1.5 px-3 rounded-full bg-[#2E3752] hover:bg-[#3A4566] border border-slate-400/50 text-[11px] font-bold text-white transition cursor-pointer"
                              >
                                {s.is_hidden ? "Show" : "Hide"}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteSession(s.id)}
                                title="Hapus permanen dari database"
                                className="p-1.5 rounded-full bg-rose-500/25 hover:bg-rose-500 border border-rose-400/60 text-rose-200 hover:text-white transition cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-300">
                  {isAdmin && scheduleListTab === "HISTORY"
                    ? "Belum ada jadwal yang ditandai selesai."
                    : "Tidak ada jadwal aktif terdaftar."}
                </p>
              )}
            </div>
          ) : isAdmin && effectiveMainTab === "LIVE_SCORE" ? (
            <LiveScoreLandscape
              activeMatches={activeMatches}
              initialMatchId={selectedLiveMatchId}
              isAdmin={isAdmin}
              onBackToArena={() => setMainTab("ARENA")}
              onUpdateScore={handleUpdateScore}
              onFinishSet={handleFinishSet}
              onResetMatchScore={handleResetMatchScore}
              onSwapSides={handleSwapSides}
            >
              <LiveScoreBoard
                activeMatches={activeMatches}
                isAdmin={isAdmin}
                onUpdateScore={handleUpdateScore}
                onFinishSet={handleFinishSet}
                onResetMatchScore={handleResetMatchScore}
                onSwapSides={handleSwapSides}
                onFinishMatch={async (match) => {
                  const isLastActive = activeMatches.length <= 1;
                  await finishMatch(match);
                  if (isLastActive) {
                    setMainTab("ARENA");
                  }
                }}
              />
            </LiveScoreLandscape>
          ) : effectiveMainTab === "PAYMENT" ? (
            <PaymentPanel
              selectedDate={selectedDate}
              players={players}
              feePerPlayer={feePerPlayer}
              onFeeChange={setFeePerPlayer}
              isAdmin={isAdmin}
              errorMsg={errorMsg}
              onTogglePaid={togglePaid}
            />
          ) : effectiveMainTab === "HISTORY" ? (
            <HistoryStandingsPanel
              finishedMatches={finishedMatches}
              players={players}
            />
          ) : effectiveMainTab === "SPIN_MEMBER" ? (
            <div
              className={
                isAdmin
                  ? "grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
                  : "max-w-3xl mx-auto"
              }
            >
              {isAdmin && (
                <div className="lg:col-span-7 min-w-0">
                  <MatchmakingArena
                    isAdmin={isAdmin}
                    isFirstMatch={isFirstMatch}
                    arenaMode={arenaMode}
                    onArenaModeChange={(mode) => {
                      setArenaMode(mode);
                      setErrorMsg("");
                    }}
                    skillTeamA={skillTeamA}
                    skillTeamB={skillTeamB}
                    onSkillTeamAChange={(lvl) => {
                      setSkillTeamA(lvl);
                      setErrorMsg("");
                    }}
                    onSkillTeamBChange={(lvl) => {
                      setSkillTeamB(lvl);
                      setErrorMsg("");
                    }}
                    category={category}
                    onCategoryChange={setCategory}
                    standbyPlayers={standbyPlayers}
                    reqA1={reqA1}
                    reqA2={reqA2}
                    reqB1={reqB1}
                    reqB2={reqB2}
                    onReqA1Change={setReqA1}
                    onReqA2Change={setReqA2}
                    onReqB1Change={setReqB1}
                    onReqB2Change={setReqB2}
                    spinCount={spinCount}
                    isSpinning={isSpinning}
                    isSubmitting={isSubmittingMatch}
                    spinResult={spinResult}
                    errorMsg={errorMsg}
                    selectedCourt={selectedCourt}
                    onSelectCourt={(court) => {
                      setSelectedCourt(court);
                      setErrorMsg("");
                    }}
                    occupiedCourts={occupiedCourts}
                    onSpin={handleSpin}
                    onApplyRequest={handleApplyRequest}
                    onQueueMatch={queueMatch}
                    onStartMatch={startMatch}
                  />
                </div>
              )}

              <PlayerRoster
                totalPlayers={players.length}
                sortedDisplayPlayers={sortedDisplayPlayers}
                queuedPlayerMap={queuedPlayerMap}
                latestMatchNum={latestMatchNum}
                isAdmin={isAdmin}
                newName={newName}
                onNewNameChange={setNewName}
                newGender={newGender}
                onNewGenderChange={setNewGender}
                newSkillLevel={newSkillLevel}
                onNewSkillLevelChange={setNewSkillLevel}
                onAddPlayer={handleAddPlayer}
                onToggleRest={toggleRest}
                onToggleHome={toggleHome}
                onUpdatePlayer={handleUpdatePlayer}
                onDeletePlayer={deletePlayer}
              />
            </div>
          ) : (
            <div className="max-w-4xl mx-auto">
              <CourtBoard
                players={players}
                queuedMatches={queuedMatches}
                activeMatches={activeMatches}
                occupiedCourts={occupiedCourts}
                isAdmin={isAdmin}
                onPromoteQueued={promoteQueuedMatch}
                onCancelQueued={cancelQueuedMatch}
                onCancelActive={cancelActiveMatch}
                onFinishActive={finishMatch}
                onUpdateMatch={handleUpdateMatch}
                onUpdateScore={handleUpdateScore}
                onOpenLiveScore={handleOpenLiveScore}
              />
            </div>
          )}
        </main>
      </div>

      <LoginModal
        show={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        email={email}
        onEmailChange={setEmail}
        password={password}
        onPasswordChange={setPassword}
        authError={authError}
        onSubmit={handleLogin}
      />

      <ScheduleModal
        show={showScheduleModal}
        onClose={() => setShowScheduleModal(false)}
        sessions={sessions}
        onToggleHideSession={handleToggleSessionHidden}
        onSaveBulkSchedules={handleSaveBulkSchedules}
        onDeleteSession={handleDeleteSession}
      />
    </div>
  );
}
