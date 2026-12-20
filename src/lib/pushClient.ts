import { supabase } from '@/lib/supabase';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function isDevicePushEnabled(): Promise<boolean> {
  if (
    typeof window === 'undefined' ||
    !('serviceWorker' in navigator) ||
    !('PushManager' in window) ||
    !('Notification' in window)
  ) {
    return false;
  }

  if (Notification.permission !== 'granted') return false;

  const reg = await navigator.serviceWorker.getRegistration('/sw.js');
  if (!reg) return false;

  const sub = await reg.pushManager.getSubscription();
  return Boolean(sub);
}

export async function subscribeDevicePush(): Promise<void> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    throw new Error('Browser HP ini belum mendukung Web Push Notification.');
  }

  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!vapidPublicKey) {
    throw new Error('NEXT_PUBLIC_VAPID_PUBLIC_KEY belum masuk ke build Vercel (perlu Redeploy).');
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('Izin notifikasi ditolak. Aktifkan izin notifikasi di pengaturan browser.');
  }

  await navigator.serviceWorker.register('/sw.js');
  const readyReg = await navigator.serviceWorker.ready;

  const existingSub = await readyReg.pushManager.getSubscription();
  if (existingSub) {
    await existingSub.unsubscribe().catch(() => {});
  }

  const subscription = await readyReg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) as BufferSource,
  });

  const res = await fetch('/api/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subscription }),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `Gagal menyimpan subscription (${res.status}).`);
  }
}

export interface PushBroadcastResult {
  ok: boolean;
  total?: number;
  sent?: number;
  failed?: number;
  lastError?: string;
  error?: string;
}

export async function sendBroadcastPush(params: {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}): Promise<PushBroadcastResult> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) {
    return { ok: false, error: 'Sesi login admin tidak ditemukan.' };
  }

  try {
    const res = await fetch('/api/push/notify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(params),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: json.error || `HTTP ${res.status}` };
    }
    return {
      ok: true,
      total: Number(json.total ?? 0),
      sent: Number(json.sent ?? 0),
      failed: Number(json.failed ?? 0),
      lastError: json.lastError,
    };
  } catch (err: unknown) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal menghubungi server push.',
    };
  }
}
