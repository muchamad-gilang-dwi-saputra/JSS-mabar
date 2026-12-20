import { NextRequest, NextResponse } from 'next/server';
import { setVapidDetails, sendNotification } from 'web-push';
import { createClient } from '@supabase/supabase-js';

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

export async function POST(req: NextRequest) {
  try {
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT || 'mailto:admin@jss.id';

    if (!publicKey || !privateKey) {
      return NextResponse.json({ error: 'VAPID keys belum diatur di server.' }, { status: 500 });
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return NextResponse.json({ error: 'Konfigurasi Supabase server belum lengkap.' }, { status: 500 });
    }

    const authHeader = req.headers.get('authorization');
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    if (userError || !userData.user) {
      return NextResponse.json({ error: 'Sesi admin tidak valid.' }, { status: 401 });
    }

    const { title, body, url, tag } = await req.json();
    if (!title || !body) {
      return NextResponse.json({ error: 'Title dan body wajib diisi.' }, { status: 400 });
    }

    setVapidDetails(subject, publicKey, privateKey);

    const { data: subs, error } = await supabase
      .from('push_subscriptions')
      .select('id, endpoint, p256dh, auth');

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const payload = JSON.stringify({
      title,
      body,
      url: url || '/',
      tag: tag || 'jss-mabar-notif',
    });

    const staleIds: string[] = [];
    let sent = 0;
    let failed = 0;
    let lastError = '';

    await Promise.all(
      (subs || []).map(async (sub) => {
        try {
          await sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            payload
          );
          sent += 1;
        } catch (err: unknown) {
          failed += 1;
          const statusCode =
            typeof err === 'object' && err !== null && 'statusCode' in err
              ? Number((err as { statusCode?: number }).statusCode)
              : 0;
          const errMsg =
            typeof err === 'object' && err !== null && 'body' in err
              ? String((err as { body?: string }).body)
              : err instanceof Error
              ? err.message
              : String(statusCode || 'Push error');
          lastError = errMsg;
          if (statusCode === 404 || statusCode === 410) {
            staleIds.push(sub.id);
          }
        }
      })
    );

    if (staleIds.length > 0) {
      await supabase.from('push_subscriptions').delete().in('id', staleIds);
    }

    return NextResponse.json({
      ok: true,
      total: (subs || []).length,
      sent,
      failed,
      cleaned: staleIds.length,
      lastError: lastError || undefined,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal mengirim push notification.' },
      { status: 500 }
    );
  }
}
