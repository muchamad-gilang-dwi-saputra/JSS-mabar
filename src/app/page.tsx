'use client';

import React, { useState, useEffect, useCallback, useRef, useSyncExternalStore } from 'react';
import Image from 'next/image';
import { Calendar, Clock, Bell, BellRing } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import {
  sortByPriority,
  generateSpinMatch,
  detectCategoryFromTeams,
} from '@/lib/rolling';
import {
  isDevicePushEnabled,
  subscribeDevicePush,
  sendBroadcastPush,
} from '@/lib/pushClient';
import { Player, MatchCategory, Session, Match, SpinResult } from '@/types/mabar';
import { Shuttlecock3D } from '@/components/Shuttlecock3D';
import { SplashScreen } from '@/components/SplashScreen';
import { Header } from '@/components/Header';
import { SessionBar } from '@/components/SessionBar';
import { MatchmakingArena } from '@/components/MatchmakingArena';
import { CourtBoard, EditableMatchPayload } from '@/components/CourtBoard';
import { PlayerRoster, EditablePlayerPayload } from '@/components/PlayerRoster';
import { PaymentPanel } from '@/components/PaymentPanel';
import { LoginModal } from '@/components/LoginModal';
import { ScheduleModal } from '@/components/ScheduleModal';
import {
  MatchNotificationBanner,
  ActiveNotification,
} from '@/components/MatchNotificationBanner';

const emptySubscribe = () => () => {};

type NotificationInput =
  | { type: 'PLAYING' | 'QUEUED'; match: Match; key?: string }
  | { type: 'SCHEDULE'; session: Session; isUpdate?: boolean; key?: string };

export default function JSSMabarApp() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [selectedDate, setSelectedDate] = useState<string>('');
  const [sessions, setSessions] = useState<Session[]>([]);
  const [currentSession, setCurrentSession] = useState<Session | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);

  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [showLoginModal, setShowLoginModal] = useState<boolean>(false);
  const [showScheduleModal, setShowScheduleModal] = useState<boolean>(false);
  const [activeNotification, setActiveNotification] =
    useState<ActiveNotification | null>(null);
  const currentSessionIdRef = useRef<string | null>(null);
  const lastNotifiedKeyRef = useRef<string>('');
  const notifSeqRef = useRef<number>(0);

  const [pushEnabled, setPushEnabled] = useState<boolean>(false);
  const [pushLoading, setPushLoading] = useState<boolean>(false);
  const [pushFeedback, setPushFeedback] = useState<string>('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [logoError, setLogoError] = useState(false);
  const [showIntro, setShowIntro] = useState<boolean>(true);

  const [mainTab, setMainTab] = useState<'ARENA' | 'PAYMENT'>('ARENA');
  const [feePerPlayer, setFeePerPlayer] = useState<number>(15000);

  const [newName, setNewName] = useState('');
  const [newGender, setNewGender] = useState<'L' | 'P'>('L');
  const [arenaMode, setArenaMode] = useState<'SPIN' | 'REQUEST'>('SPIN');
  const [category, setCategory] = useState<MatchCategory>('AUTO');
  const [selectedCourt, setSelectedCourt] = useState<number | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinResult, setSpinResult] = useState<SpinResult | null>(null);
  const [spinCount, setSpinCount] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  const [reqA1, setReqA1] = useState('');
  const [reqA2, setReqA2] = useState('');
  const [reqB1, setReqB1] = useState('');
  const [reqB2, setReqB2] = useState('');

  const pushNotification = useCallback((notif: NotificationInput, dedup = false) => {
    const nextSeq = notifSeqRef.current + 1;
    const baseKey =
      notif.key ??
      (notif.type === 'SCHEDULE'
        ? `session-${notif.session.id}-${notif.session.play_date}-${notif.session.title ?? ''}-${
            notif.isUpdate ? 'UPDATE' : 'INSERT'
          }`
        : `${notif.match.id}-${notif.type}-${notif.match.court_number ?? 0}`);

    if (dedup && lastNotifiedKeyRef.current === baseKey) return;

    notifSeqRef.current = nextSeq;
    lastNotifiedKeyRef.current = baseKey;

    const finalNotif: ActiveNotification =
      notif.type === 'SCHEDULE'
        ? {
            key: dedup ? baseKey : `${baseKey}#${nextSeq}`,
            type: 'SCHEDULE',
            session: notif.session,
            isUpdate: notif.isUpdate,
          }
        : {
            key: dedup ? baseKey : `${baseKey}#${nextSeq}`,
            type: notif.type,
            match: notif.match,
          };

    setActiveNotification(finalNotif);
  }, []);

  useEffect(() => {
    currentSessionIdRef.current = currentSession?.id ?? null;
  }, [currentSession?.id]);

  useEffect(() => {
    queueMicrotask(() => {
      const params = new URLSearchParams(window.location.search);
      const dateParam = params.get('date');
      if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
        setSelectedDate(dateParam);
      } else {
        setSelectedDate(new Date().toLocaleDateString('en-CA'));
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
    setPushFeedback('');
    try {
      await subscribeDevicePush();
      setPushEnabled(true);
      setPushFeedback('Notifikasi HP aktif! Info jadwal & giliran main akan masuk ke layar HP.');
    } catch (err: unknown) {
      setPushFeedback(err instanceof Error ? err.message : 'Gagal mengaktifkan notifikasi HP.');
    } finally {
      setPushLoading(false);
    }
  };

  const handleTestDevicePush = async () => {
    setPushLoading(true);
    setPushFeedback('');
    const result = await sendBroadcastPush({
      title: 'Tes Notifikasi JSS Mabar',
      body: 'Notifikasi HP berhasil terhubung!',
      url: selectedDate ? `/?date=${selectedDate}` : '/',
      tag: 'jss-test-notif',
    });
    setPushLoading(false);

    if (!result.ok) {
      setPushFeedback(`Gagal kirim: ${result.error}`);
    } else if ((result.total ?? 0) === 0) {
      setPushFeedback('Belum ada perangkat terdaftar di tabel push_subscriptions (0 perangkat).');
    } else if ((result.sent ?? 0) > 0) {
      setPushFeedback(`Terkirim ke ${result.sent} dari ${result.total} perangkat!`);
    } else {
      setPushFeedback(`Gagal ke semua perangkat: ${result.lastError || 'Cek VAPID key'}`);
    }
  };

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
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAdmin(Boolean(session));
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const fetchSessions = useCallback(async () => {
    const { data } = await supabase
      .from('sessions')
      .select('*')
      .order('play_date', { ascending: false })
      .limit(25);
    if (data) setSessions(data);
  }, []);

  const fetchSessionData = useCallback(async (date: string) => {
    if (!date) return;

    const { data: sessionData } = await supabase
      .from('sessions')
      .select('*')
      .eq('play_date', date)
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
        .from('players')
        .select('*')
        .eq('session_id', sessionData.id)
        .order('arrival_order', { ascending: true }),
      supabase
        .from('matches')
        .select('*')
        .eq('session_id', sessionData.id)
        .order('match_number', { ascending: false }),
    ]);

    if (playerData) setPlayers(playerData as Player[]);
    if (matchData) setMatches(matchData as Match[]);
  }, []);

  useEffect(() => {
    let ignore = false;
    async function loadInitialSessions() {
      const { data } = await supabase
        .from('sessions')
        .select('*')
        .order('play_date', { ascending: false })
        .limit(25);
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
        .from('sessions')
        .select('*')
        .eq('play_date', selectedDate)
        .maybeSingle();

      if (ignore) return;
      setCurrentSession(sessionData);
      setSpinResult(null);
      setSelectedCourt(null);
      setReqA1('');
      setReqA2('');
      setReqB1('');
      setReqB2('');

      if (!sessionData) {
        setPlayers([]);
        setMatches([]);
        return;
      }

      const [{ data: playerData }, { data: matchData }] = await Promise.all([
        supabase
          .from('players')
          .select('*')
          .eq('session_id', sessionData.id)
          .order('arrival_order', { ascending: true }),
        supabase
          .from('matches')
          .select('*')
          .eq('session_id', sessionData.id)
          .order('match_number', { ascending: false }),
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
      .channel('jss-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sessions' }, (payload) => {
        fetchSessions();
        fetchSessionData(selectedDate);

        if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
          const rawSession = payload.new as Partial<Session> | null;
          if (rawSession && rawSession.id && rawSession.play_date) {
            pushNotification(
              {
                type: 'SCHEDULE',
                session: rawSession as Session,
                isUpdate: payload.eventType === 'UPDATE',
              },
              true
            );
          }
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'players' }, () => {
        fetchSessionData(selectedDate);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matches' }, (payload) => {
        fetchSessionData(selectedDate);

        if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
          const raw = payload.new as Partial<Match> | null;
          if (
            raw &&
            raw.id &&
            raw.session_id === currentSessionIdRef.current &&
            !raw.is_finished &&
            Array.isArray(raw.team_a) &&
            Array.isArray(raw.team_b)
          ) {
            const notifType: 'PLAYING' | 'QUEUED' =
              raw.status === 'QUEUED' ? 'QUEUED' : 'PLAYING';
            const teamSignature = [...raw.team_a, ...raw.team_b]
              .map((p) => p.id)
              .join(',');
            const notifKey = `${raw.id}-${notifType}-${raw.court_number ?? 0}-${teamSignature}`;

            pushNotification(
              {
                key: notifKey,
                match: raw as Match,
                type: notifType,
              },
              true
            );
          }
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedDate, fetchSessions, fetchSessionData, pushNotification]);

  const activeMatches = matches
    .filter((m) => !m.is_finished && m.status !== 'QUEUED')
    .sort((a, b) => (a.court_number ?? 99) - (b.court_number ?? 99));

  const queuedMatches = matches
    .filter((m) => !m.is_finished && m.status === 'QUEUED')
    .sort((a, b) => a.match_number - b.match_number);

  const nonQueuedMatches = matches.filter((m) => m.status !== 'QUEUED');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setAuthError('Email atau password admin salah.');
    } else {
      setShowLoginModal(false);
      setEmail('');
      setPassword('');
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const createSession = async (copyFromLatest = false) => {
    if (!selectedDate) return;

    const { data: created, error } = await supabase
      .from('sessions')
      .insert({ play_date: selectedDate, title: `Mabar JSS ${selectedDate}` })
      .select()
      .single();

    if (error || !created) return;

    pushNotification({
      type: 'SCHEDULE',
      session: created as Session,
      isUpdate: false,
    });

    void sendBroadcastPush({
      title: 'Jadwal Mabar JSS Baru',
      body: `${created.title || `Mabar JSS ${created.play_date}`} (${created.play_date})`,
      url: `/?date=${created.play_date}`,
      tag: `schedule-${created.id}`,
    });

    if (copyFromLatest && sessions.length > 0) {
      const latestSession = sessions[0];
      const { data: prevPlayers } = await supabase
        .from('players')
        .select('*')
        .eq('session_id', latestSession.id)
        .order('arrival_order', { ascending: true });

      if (prevPlayers && prevPlayers.length > 0) {
        const cloned = prevPlayers.map((p, idx) => ({
          session_id: created.id,
          arrival_order: idx + 1,
          name: p.name,
          gender: p.gender,
          match_count: 0,
          last_played_match: 0,
          status: 'STANDBY',
          is_paid: false,
        }));
        await supabase.from('players').insert(cloned);
      }
    }

    fetchSessions();
    fetchSessionData(selectedDate);
  };

  const handleSaveBulkSchedules = async (items: { play_date: string; title: string }[]) => {
    let lastSavedSession: Session | null = null;
    let lastWasUpdate = false;

    for (const item of items) {
      const { data: existing } = await supabase
        .from('sessions')
        .select('id')
        .eq('play_date', item.play_date)
        .maybeSingle();

      if (existing) {
        const { data: updated } = await supabase
          .from('sessions')
          .update({ title: item.title })
          .eq('id', existing.id)
          .select()
          .single();

        if (updated) {
          lastSavedSession = updated as Session;
          lastWasUpdate = true;
        }
      } else {
        const { data: inserted } = await supabase
          .from('sessions')
          .insert({
            play_date: item.play_date,
            title: item.title,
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
        type: 'SCHEDULE',
        session: lastSavedSession,
        isUpdate: lastWasUpdate,
      });

      void sendBroadcastPush({
        title: lastWasUpdate ? 'Jadwal Mabar JSS Diperbarui' : 'Jadwal Mabar JSS Baru',
        body: `${lastSavedSession.title || `Mabar JSS ${lastSavedSession.play_date}`} (${
          lastSavedSession.play_date
        })`,
        url: `/?date=${lastSavedSession.play_date}`,
        tag: `schedule-${lastSavedSession.id}`,
      });
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    await supabase.from('sessions').delete().eq('id', sessionId);
    await fetchSessions();
    await fetchSessionData(selectedDate);
  };

  const handleAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSession || !newName.trim()) return;

    const nextOrder = players.length > 0 ? Math.max(...players.map((p) => p.arrival_order)) + 1 : 1;

    await supabase.from('players').insert({
      session_id: currentSession.id,
      arrival_order: nextOrder,
      name: newName.trim(),
      gender: newGender,
      match_count: 0,
      last_played_match: 0,
      status: 'STANDBY',
      is_paid: false,
    });

    setNewName('');
    fetchSessionData(selectedDate);
  };

  const togglePaid = async (player: Player) => {
    if (!isAdmin) return;
    const nextPaid = !Boolean(player.is_paid);
    setPlayers((prev) =>
      prev.map((p) => (p.id === player.id ? { ...p, is_paid: nextPaid } : p))
    );
    const { error } = await supabase
      .from('players')
      .update({ is_paid: nextPaid })
      .eq('id', player.id);

    if (error) {
      setErrorMsg('Pastikan kolom is_paid sudah ditambahkan di Supabase SQL Editor.');
      fetchSessionData(selectedDate);
    }
  };

  const toggleRest = async (player: Player) => {
    if (player.status === 'PLAYING' || player.status === 'OUT') return;
    const nextStatus = player.status === 'REST' ? 'STANDBY' : 'REST';
    await supabase.from('players').update({ status: nextStatus }).eq('id', player.id);
    fetchSessionData(selectedDate);
  };

  const toggleHome = async (player: Player) => {
    if (player.status === 'PLAYING') {
      setErrorMsg(`Selesaikan atau batalkan match ${player.name} dulu sebelum menandai pulang.`);
      return;
    }
    setErrorMsg('');
    const nextStatus = player.status === 'OUT' ? 'STANDBY' : 'OUT';
    await supabase.from('players').update({ status: nextStatus }).eq('id', player.id);
    fetchSessionData(selectedDate);
  };

  const handleUpdatePlayer = async (payload: EditablePlayerPayload) => {
    setErrorMsg('');
    const { error } = await supabase
      .from('players')
      .update({
        name: payload.name,
        gender: payload.gender,
        match_count: payload.match_count,
        arrival_order: payload.arrival_order,
        status: payload.status,
        is_paid: payload.is_paid,
      })
      .eq('id', payload.id);

    if (error) {
      setErrorMsg('Gagal memperbarui data member: ' + error.message);
      return;
    }
    fetchSessionData(selectedDate);
  };

  const deletePlayer = async (id: string) => {
    await supabase.from('players').delete().eq('id', id);
    fetchSessionData(selectedDate);
  };

  const handleSpin = () => {
    setErrorMsg('');
    try {
      const result = generateSpinMatch(players, category, nonQueuedMatches, queuedMatches);
      setIsSpinning(true);
      setSpinCount((prev) => prev + 1);
      setTimeout(() => {
        setSpinResult({ ...result, isRequest: false });
        setIsSpinning(false);
      }, 650);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal melakukan spin.');
    }
  };

  const handleApplyRequest = () => {
    setErrorMsg('');
    const chosenIds = [reqA1, reqA2, reqB1, reqB2];
    if (chosenIds.some((id) => !id)) {
      setErrorMsg('Pilih lengkap 4 pemain (2 untuk Tim A dan 2 untuk Tim B).');
      return;
    }
    if (new Set(chosenIds).size < 4) {
      setErrorMsg('Nama pemain tidak boleh ganda dalam satu pertandingan.');
      return;
    }

    const pA1 = players.find((p) => p.id === reqA1);
    const pA2 = players.find((p) => p.id === reqA2);
    const pB1 = players.find((p) => p.id === reqB1);
    const pB2 = players.find((p) => p.id === reqB2);

    if (!pA1 || !pA2 || !pB1 || !pB2) {
      setErrorMsg('Pemain tidak ditemukan atau sudah pulang.');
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
    setReqA1('');
    setReqA2('');
    setReqB1('');
    setReqB2('');
  };

  const startMatch = async () => {
    if (!currentSession || !spinResult) return;
    if (selectedCourt === null) {
      setErrorMsg('Pilih nomor lapangan (Lap. 1, 2, atau 3) terlebih dahulu.');
      return;
    }
    setErrorMsg('');

    const isCourtBusy = activeMatches.some((m) => m.court_number === selectedCourt);
    if (isCourtBusy) {
      setErrorMsg(
        `Lapangan ${selectedCourt} masih dipakai. Pilih lapangan lain atau klik "+ Masuk Antrean".`
      );
      return;
    }

    const nextMatchNum = matches.length > 0 ? Math.max(...matches.map((m) => m.match_number)) + 1 : 1;

    const { data: insertedMatch, error } = await supabase
      .from('matches')
      .insert({
        session_id: currentSession.id,
        match_number: nextMatchNum,
        category: spinResult.resolvedCategory,
        team_a: spinResult.teamA,
        team_b: spinResult.teamB,
        is_finished: false,
        status: 'PLAYING',
        court_number: selectedCourt,
      })
      .select()
      .single();

    if (error || !insertedMatch) {
      setErrorMsg('Pastikan kolom status & court_number sudah ditambahkan di Supabase SQL Editor.');
      return;
    }

    pushNotification({
      type: 'PLAYING',
      match: insertedMatch as Match,
    });

    const teamAStr = spinResult.teamA.map((p) => p.name).join(' & ');
    const teamBStr = spinResult.teamB.map((p) => p.name).join(' & ');
    void sendBroadcastPush({
      title: `Giliran Main · Lapangan ${selectedCourt}`,
      body: `Partai #${nextMatchNum}: ${teamAStr} VS ${teamBStr}`,
      url: `/?date=${selectedDate}`,
      tag: `match-${insertedMatch.id}`,
    });

    const selectedIds = [...spinResult.teamA, ...spinResult.teamB].map((p) => p.id);
    await supabase.from('players').update({ status: 'PLAYING' }).in('id', selectedIds);

    resetFormSelection();
    fetchSessionData(selectedDate);
  };

  const queueMatch = async () => {
    if (!currentSession || !spinResult) return;
    setErrorMsg('');

    const nextMatchNum = matches.length > 0 ? Math.max(...matches.map((m) => m.match_number)) + 1 : 1;

    const { data: insertedMatch, error } = await supabase
      .from('matches')
      .insert({
        session_id: currentSession.id,
        match_number: nextMatchNum,
        category: spinResult.resolvedCategory,
        team_a: spinResult.teamA,
        team_b: spinResult.teamB,
        is_finished: false,
        status: 'QUEUED',
        court_number: null,
      })
      .select()
      .single();

    if (error || !insertedMatch) {
      setErrorMsg('Pastikan kolom status & court_number sudah ditambahkan di Supabase SQL Editor.');
      return;
    }

    pushNotification({
      type: 'QUEUED',
      match: insertedMatch as Match,
    });

    const teamAStr = spinResult.teamA.map((p) => p.name).join(' & ');
    const teamBStr = spinResult.teamB.map((p) => p.name).join(' & ');
    void sendBroadcastPush({
      title: `Masuk Antrean · Partai #${nextMatchNum}`,
      body: `${teamAStr} VS ${teamBStr}`,
      url: `/?date=${selectedDate}`,
      tag: `queue-${insertedMatch.id}`,
    });

    resetFormSelection();
    fetchSessionData(selectedDate);
  };

  const promoteQueuedMatch = async (match: Match, targetCourt: number) => {
    setErrorMsg('');
    const isCourtBusy = activeMatches.some((m) => m.court_number === targetCourt);
    if (isCourtBusy) {
      setErrorMsg(
        `Lapangan ${targetCourt} masih dipakai. Selesaikan dulu pertandingan di Lapangan ${targetCourt}.`
      );
      return;
    }

    const matchPlayerIds = [...match.team_a, ...match.team_b].map((p) => p.id);
    const alreadyPlaying = players.find(
      (p) => matchPlayerIds.includes(p.id) && p.status === 'PLAYING'
    );
    if (alreadyPlaying) {
      setErrorMsg(`${alreadyPlaying.name} sedang bertanding di lapangan lain.`);
      return;
    }

    const { data: updatedMatch } = await supabase
      .from('matches')
      .update({ status: 'PLAYING', court_number: targetCourt })
      .eq('id', match.id)
      .select()
      .single();

    if (updatedMatch) {
      pushNotification({
        type: 'PLAYING',
        match: updatedMatch as Match,
      });

      const teamAStr = match.team_a.map((p) => p.name).join(' & ');
      const teamBStr = match.team_b.map((p) => p.name).join(' & ');
      void sendBroadcastPush({
        title: `Giliran Main · Lapangan ${targetCourt}`,
        body: `Partai #${match.match_number}: ${teamAStr} VS ${teamBStr}`,
        url: `/?date=${selectedDate}`,
        tag: `match-${match.id}`,
      });
    }

    await supabase.from('players').update({ status: 'PLAYING' }).in('id', matchPlayerIds);

    fetchSessionData(selectedDate);
  };

  const handleUpdateMatch = async (payload: EditableMatchPayload) => {
    setErrorMsg('');
    const original = matches.find((m) => m.id === payload.id);
    if (!original) return;

    const updatedCategory = detectCategoryFromTeams(payload.team_a, payload.team_b);

    if (!original.is_finished && original.status !== 'QUEUED') {
      const oldIds = [...original.team_a, ...original.team_b].map((p) => p.id);
      const newIds = [...payload.team_a, ...payload.team_b].map((p) => p.id);

      const removedIds = oldIds.filter((id) => !newIds.includes(id));
      const addedIds = newIds.filter((id) => !oldIds.includes(id));

      if (removedIds.length > 0) {
        await supabase.from('players').update({ status: 'STANDBY' }).in('id', removedIds);
      }
      if (addedIds.length > 0) {
        await supabase.from('players').update({ status: 'PLAYING' }).in('id', addedIds);
      }
    }

    const { data: updatedMatch } = await supabase
      .from('matches')
      .update({
        match_number: payload.match_number,
        court_number: payload.court_number,
        team_a: payload.team_a,
        team_b: payload.team_b,
        category: updatedCategory,
      })
      .eq('id', payload.id)
      .select()
      .single();

    if (updatedMatch && !updatedMatch.is_finished) {
      const notifType: 'PLAYING' | 'QUEUED' =
        updatedMatch.status === 'QUEUED' ? 'QUEUED' : 'PLAYING';
      pushNotification({
        type: notifType,
        match: updatedMatch as Match,
      });

      const teamAStr = payload.team_a.map((p) => p.name).join(' & ');
      const teamBStr = payload.team_b.map((p) => p.name).join(' & ');
      void sendBroadcastPush({
        title:
          notifType === 'QUEUED'
            ? `Update Antrean · Partai #${payload.match_number}`
            : `Update Lapangan ${payload.court_number ?? 1} · Partai #${payload.match_number}`,
        body: `${teamAStr} VS ${teamBStr}`,
        url: `/?date=${selectedDate}`,
        tag: `match-${updatedMatch.id}`,
      });
    }

    fetchSessionData(selectedDate);
  };

  const cancelQueuedMatch = async (matchId: string) => {
    await supabase.from('matches').delete().eq('id', matchId);
    fetchSessionData(selectedDate);
  };

  const cancelActiveMatch = async (match: Match) => {
    await supabase.from('matches').delete().eq('id', match.id);
    const matchIds = [...match.team_a, ...match.team_b].map((p) => p.id);
    await supabase.from('players').update({ status: 'STANDBY' }).in('id', matchIds);
    fetchSessionData(selectedDate);
  };

  const finishMatch = async (match: Match) => {
    await supabase
      .from('matches')
      .update({ is_finished: true, status: 'FINISHED' })
      .eq('id', match.id);

    const matchPlayers = [...match.team_a, ...match.team_b];
    for (const mp of matchPlayers) {
      const current = players.find((p) => p.id === mp.id);
      if (current) {
        await supabase
          .from('players')
          .update({
            status: 'STANDBY',
            match_count: current.match_count + 1,
            last_played_match: match.match_number,
          })
          .eq('id', mp.id);
      }
    }

    fetchSessionData(selectedDate);
  };

  if (!isClient || !selectedDate) {
    return <main className="min-h-screen bg-[#000000]" />;
  }

  const queuedPlayerMap = new Map<string, number>();
  for (const qm of queuedMatches) {
    for (const p of [...qm.team_a, ...qm.team_b]) {
      queuedPlayerMap.set(p.id, qm.match_number);
    }
  }

  const occupiedCourts = new Set(
    activeMatches.map((m) => m.court_number).filter((n): n is number => typeof n === 'number')
  );

  const latestMatchNum =
    nonQueuedMatches.length > 0 ? Math.max(...nonQueuedMatches.map((m) => m.match_number)) : 0;
  const standbyPlayers = players.filter((p) => p.status === 'STANDBY');

  const sortedDisplayPlayers = [
    ...sortByPriority(players, latestMatchNum),
    ...players.filter((p) => p.status === 'PLAYING' || p.status === 'REST'),
    ...players.filter((p) => p.status === 'OUT'),
  ];
  const isFirstMatch = matches.length === 0;

  const paidCount = players.filter((p) => Boolean(p.is_paid)).length;
  const unpaidCount = players.length - paidCount;

  return (
    <div className="relative min-h-screen bg-[#000000] text-white pb-20 selection:bg-[#F5B82E] selection:text-black overflow-x-hidden">
      {/* BACKGROUND WATERMARK LOGO JSS TRANSPARAN */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none flex items-center justify-center overflow-hidden"
      >
        <div className="relative flex items-center justify-center">
          <div className="absolute w-72 h-72 sm:w-[440px] sm:h-[440px] rounded-full bg-[#F5B82E]/[0.05] blur-3xl" />
          <Image
            src="/logo-jss-background.png"
            alt=""
            width={440}
            height={440}
            unoptimized
            className="w-72 h-72 sm:w-[440px] sm:h-[440px] object-contain opacity-[0.12] select-none"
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

        <main className="max-w-6xl mx-auto px-4 pt-6 space-y-6">
                    {/* BAR AKTIVASI WEB PUSH NOTIFICATION HP */}
          <div className="px-4 py-3 rounded-2xl bg-[#070709]/90 backdrop-blur-sm border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-2.5">
              {pushEnabled ? (
                <BellRing className="w-4 h-4 text-[#F5B82E] shrink-0 mt-0.5 sm:mt-0" />
              ) : (
                <Bell className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5 sm:mt-0" />
              )}
              <div className="text-xs">
                <p className="font-bold text-white">
                  {pushEnabled
                    ? 'Notifikasi Layar HP Aktif'
                    : 'Aktifkan Notifikasi Jadwal & Giliran Main di HP'}
                </p>
                {pushFeedback && <p className="text-[11px] text-[#F5B82E] mt-0.5">{pushFeedback}</p>}
              </div>
            </div>

            {/* ⬇️ GANTI TOMBOL LAMA DENGAN BLOK INI ⬇️ */}
            <div className="flex items-center gap-2 shrink-0">
              {isAdmin && (
                <button
                  type="button"
                  onClick={handleTestDevicePush}
                  disabled={pushLoading}
                  className="px-3 py-2 rounded-xl text-xs font-bold bg-zinc-900 text-zinc-200 border border-zinc-700 hover:border-[#F5B82E] transition cursor-pointer disabled:opacity-50"
                >
                  Tes Kirim
                </button>
              )}

              <button
                type="button"
                onClick={handleEnableDevicePush}
                disabled={pushLoading}
                className={`px-3.5 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                  pushEnabled
                    ? 'bg-zinc-900 text-[#F5B82E] border border-[#F5B82E]/40 hover:bg-zinc-800'
                    : 'bg-[#F5B82E] text-black hover:bg-[#e5a820]'
                } disabled:opacity-50`}
              >
                {pushLoading
                  ? 'Memproses...'
                  : pushEnabled
                  ? 'Perbarui Izin Notif HP'
                  : 'Aktifkan Notif HP'}
              </button>
            </div>
          </div>

          <SessionBar
            selectedDate={selectedDate}
            onDateChange={setSelectedDate}
            sessions={sessions}
            currentSession={currentSession}
            mainTab={mainTab}
            onTabChange={setMainTab}
            paidCount={paidCount}
            unpaidCount={unpaidCount}
            totalPlayers={players.length}
            isAdmin={isAdmin}
            onCreateSession={createSession}
            onOpenScheduleModal={() => setShowScheduleModal(true)}
          />

          {!currentSession ? (
            <div className="py-12 px-4 sm:px-6 rounded-3xl bg-[#070709]/80 backdrop-blur-sm border border-zinc-800 flex flex-col items-center gap-6">
              <div className="text-center space-y-2">
                <Shuttlecock3D className="w-16 h-16 mx-auto" />
                <p className="text-zinc-200 text-sm font-medium">
                  Belum ada jadwal mabar aktif pada tanggal{' '}
                  <span className="text-[#F5B82E] font-extrabold">{selectedDate}</span>.
                </p>
              </div>

              {sessions.length > 0 && (
                <div className="w-full max-w-2xl space-y-3">
                  <p className="text-xs font-black uppercase tracking-wider text-center text-[#F5B82E]">
                    Jadwal Mabar JSS Terdaftar (Klik Tanggal untuk Buka)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[...sessions]
                      .sort((a, b) => a.play_date.localeCompare(b.play_date))
                      .map((s) => (
                        <button
                          key={s.id}
                          onClick={() => setSelectedDate(s.play_date)}
                          className="p-4 rounded-2xl bg-[#000000]/90 hover:bg-zinc-950 border border-zinc-800 hover:border-[#F5B82E] text-left transition cursor-pointer space-y-1.5"
                        >
                          <div className="flex items-center gap-2 text-xs font-black text-white">
                            <Calendar className="w-4 h-4 text-[#F5B82E]" />
                            {new Date(s.play_date + 'T00:00:00').toLocaleDateString('id-ID', {
                              weekday: 'long',
                              day: 'numeric',
                              month: 'long',
                            })}
                          </div>
                          <p className="text-xs font-semibold text-zinc-300 flex items-start gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-[#F5B82E] shrink-0 mt-0.5" />
                            <span>{s.title || 'Jadwal Mabar JSS'}</span>
                          </p>
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>
          ) : mainTab === 'PAYMENT' ? (
            <PaymentPanel
              selectedDate={selectedDate}
              players={players}
              feePerPlayer={feePerPlayer}
              onFeeChange={setFeePerPlayer}
              isAdmin={isAdmin}
              errorMsg={errorMsg}
              onTogglePaid={togglePaid}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-6">
                <MatchmakingArena
                  isAdmin={isAdmin}
                  isFirstMatch={isFirstMatch}
                  arenaMode={arenaMode}
                  onArenaModeChange={(mode) => {
                    setArenaMode(mode);
                    setErrorMsg('');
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
                  spinResult={spinResult}
                  errorMsg={errorMsg}
                  selectedCourt={selectedCourt}
                  onSelectCourt={(court) => {
                    setSelectedCourt(court);
                    setErrorMsg('');
                  }}
                  occupiedCourts={occupiedCourts}
                  onSpin={handleSpin}
                  onApplyRequest={handleApplyRequest}
                  onQueueMatch={queueMatch}
                  onStartMatch={startMatch}
                />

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
                />
              </div>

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
                onAddPlayer={handleAddPlayer}
                onToggleRest={toggleRest}
                onToggleHome={toggleHome}
                onUpdatePlayer={handleUpdatePlayer}
                onDeletePlayer={deletePlayer}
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
        onSaveBulkSchedules={handleSaveBulkSchedules}
        onDeleteSession={handleDeleteSession}
      />
    </div>
  );
}
