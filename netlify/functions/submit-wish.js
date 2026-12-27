const { getStore, connectLambda } = require('@netlify/blobs');
const crypto = require('crypto');

const MAX_LENGTH = 4000;

function json(statusCode, body) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store'
    },
    body: JSON.stringify(body)
  };
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function saveToSupabase(entry) {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return false;

  const res = await fetch(`${url.replace(/\/$/, '')}/rest/v1/wishes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      Prefer: 'return=minimal'
    },
    body: JSON.stringify({
      id: entry.id,
      answer: entry.answer,
      created_at: entry.created_at
    })
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Supabase insert failed (${res.status}): ${text}`);
  }
  return true;
}

async function saveToNetlifyBlobs(event, entry) {
  connectLambda(event);
  const store = getStore('one-last-wish-2026');
  await store.setJSON(`wish/${entry.created_at}_${entry.id}`, entry);
  return true;
}

async function sendEmailNotification(entry) {
  const apiKey = process.env.RESEND_API_KEY;
  const toEmail = process.env.NOTIFICATION_EMAIL;
  const fromEmail = process.env.RESEND_FROM_EMAIL || 'One Last Wish <onboarding@resend.dev>';

  if (!apiKey || !toEmail) {
    return { sent: false, reason: 'email_not_configured' };
  }

  const formattedDate = new Date(entry.created_at).toLocaleString('en-IN', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata'
  });

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 28px; background: #fff5f8; border-radius: 20px; border: 1px solid #f5c6d6;">
      <div style="text-align: center; margin-bottom: 18px;">
        <span style="display: inline-block; background: #fde8ef; color: #7a2d4a; padding: 6px 14px; border-radius: 999px; font-size: 11px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase;">
          One Last Wish of 2026 💗
        </span>
      </div>
      <h2 style="color: #5e1d35; text-align: center; margin: 0 0 8px;">You received a new answer 💌</h2>
      <p style="color: #8a6473; text-align: center; font-size: 13px; margin: 0 0 22px;">
        ${escapeHtml(formattedDate)}
      </p>
      <div style="background: #ffffff; border: 1px solid #f0c2d2; border-radius: 16px; padding: 20px; color: #4c2334; font-size: 16px; line-height: 1.7; white-space: pre-wrap;">
${escapeHtml(entry.answer)}
      </div>
      <p style="color: #a98794; text-align: center; font-size: 12px; margin: 20px 0 0;">
        Saved securely in your private inbox.
      </p>
    </div>
  `;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [toEmail],
      subject: '💌 New Response — One Last Wish of 2026',
      html,
      text: `One Last Wish of 2026\nReceived: ${formattedDate}\n\n${entry.answer}`
    })
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error('Resend email error:', res.status, errText);
    return { sent: false, reason: 'email_send_failed' };
  }

  return { sent: true };
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return json(405, { error: 'Method not allowed' });
  }

  let payload;
  try {
    payload = JSON.parse(event.body || '{}');
  } catch {
    return json(400, { error: 'Invalid request body' });
  }

  const answer = typeof payload.answer === 'string' ? payload.answer.trim() : '';
  if (!answer) {
    return json(400, { error: 'Please write your answer before sending.' });
  }
  if (answer.length > MAX_LENGTH) {
    return json(400, { error: `Answer must be ${MAX_LENGTH} characters or less.` });
  }

  const entry = {
    id: crypto.randomUUID(),
    answer,
    created_at: new Date().toISOString()
  };

  let saved = false;
  try {
    // Prefer Supabase when configured; otherwise use Netlify Blobs (zero-config on Netlify)
    if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      saved = await saveToSupabase(entry);
    } else {
      saved = await saveToNetlifyBlobs(event, entry);
    }
  } catch (err) {
    console.error('Storage error:', err);
    return json(500, { error: 'Could not save your answer right now. Please try again.' });
  }

  // Send email notification (don't fail the user's submission if email isn't configured yet)
  let emailStatus = { sent: false };
  try {
    emailStatus = await sendEmailNotification(entry);
  } catch (err) {
    console.error('Email notification exception:', err);
  }

  return json(201, {
    ok: true,
    saved,
    emailSent: emailStatus.sent
  });
};
