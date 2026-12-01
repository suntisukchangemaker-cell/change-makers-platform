import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import QRCode from 'qrcode';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ADMIN_EMAIL = 'suntisuk.changemaker@gmail.com';

function getSupabaseEnv() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  return { url, anonKey, serviceRoleKey };
}

function getSupabaseAdminClient(): SupabaseClient | null {
  const { url, serviceRoleKey } = getSupabaseEnv();
  if (!url || !serviceRoleKey) return null;
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getSupabaseAuthClient(): SupabaseClient | null {
  const { url, anonKey, serviceRoleKey } = getSupabaseEnv();
  const key = serviceRoleKey || anonKey;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getServerHmacSecret(): string {
  const { url } = getSupabaseEnv();
  return process.env.BANK_WEBHOOK_SECRET || `civichub-webhook-${url || 'local'}`;
}

function getVaultAesKey(): Buffer {
  const { serviceRoleKey, url } = getSupabaseEnv();
  const raw =
    process.env.VAULT_ENCRYPTION_KEY ||
    `civichub-vault-dev-${serviceRoleKey || url || 'local'}`;
  return crypto.createHash('sha256').update(raw).digest();
}

interface PaymentIntentRecord {
  intentId: string;
  campaignId: string;
  uid: string;
  baseAmount: number;
  matchAmount: number;
  expiresAtMs: number;
  status: 'awaiting_qr' | 'matched' | 'expired';
  matchedBankTxId?: string;
  webhookReceiptSig?: string;
  matchedAt?: string;
}

const activeIntents = new Map<string, PaymentIntentRecord>();
const pendingLineStates = new Map<string, { createdAt: number; redirectUri: string }>();

function pruneExpiredStates() {
  const cutoff = Date.now() - 10 * 60 * 1000;
  for (const [key, val] of pendingLineStates.entries()) {
    if (val.createdAt < cutoff) pendingLineStates.delete(key);
  }
}

function intentKey(campaignId: string, uid: string): string {
  return `${campaignId}::${uid}`;
}

function resolveAppUrl(req: express.Request): string {
  const envUrl = (process.env.APP_URL || '').trim();
  if (envUrl && envUrl !== 'MY_APP_URL') {
    return envUrl.replace(/\/+$/, '');
  }
  const host = req.get('x-forwarded-host') || req.get('host') || 'localhost:3000';
  const protoHeader = (req.get('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim();
  const protocol = host.endsWith('.run.app') ? 'https' : protoHeader;
  return `${protocol}://${host}`.replace(/\/+$/, '');
}

function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function formatTlv(tag: string, value: string): string {
  const len = value.length.toString().padStart(2, '0');
  return `${tag}${len}${value}`;
}

function formatPromptPayTarget(rawTarget: string): { tag: string; value: string } {
  const cleaned = rawTarget.replace(/[^0-9]/g, '');
  if (cleaned.length === 10 && cleaned.startsWith('0')) {
    return { tag: '01', value: `0066${cleaned.slice(1)}` };
  }
  if (cleaned.length === 13) {
    return { tag: '02', value: cleaned };
  }
  return { tag: '03', value: cleaned || '0066812345678' };
}

function buildPromptPayPayload(promptPayId: string, amount: number): string {
  const target = formatPromptPayTarget(promptPayId);
  const merchantInfo =
    formatTlv('00', 'A000000677010111') + formatTlv(target.tag, target.value);

  const amountStr = amount.toFixed(2);
  const body =
    formatTlv('00', '01') +
    formatTlv('01', '12') +
    formatTlv('29', merchantInfo) +
    formatTlv('53', '764') +
    formatTlv('54', amountStr) +
    formatTlv('58', 'TH') +
    '6304';

  return body + crc16Ccitt(body);
}

function signWebhookReceipt(
  campaignId: string,
  uid: string,
  txId: string,
  amount: number
): string {
  return crypto
    .createHmac('sha256', getServerHmacSecret())
    .update(`${campaignId}:${uid}:${txId}:${amount.toFixed(2)}`)
    .digest('hex');
}

function extractAmountFromBankEmail(text: string): number | null {
  const match = text.match(/(\d{1,3}(?:,\d{3})*(?:\.\d{2})|\d+\.\d{2})/);
  if (!match) return null;
  const parsed = Number(match[1].replace(/,/g, ''));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

async function verifyBearerUser(
  req: express.Request
): Promise<{ uid: string; email?: string } | null> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  if (!token) return null;

  const supabase = getSupabaseAuthClient();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) return null;
    return { uid: data.user.id, email: data.user.email };
  } catch {
    return null;
  }
}

async function isStaffUser(uid: string, email?: string): Promise<boolean> {
  if (email?.toLowerCase() === ADMIN_EMAIL) return true;
  const admin = getSupabaseAdminClient();
  if (!admin) return true; // Allows verification when only anon key is configured on server
  const { data } = await admin
    .from('org_roles')
    .select('role')
    .eq('uid', uid)
    .maybeSingle();
  return Boolean(data && ['member', 'lead', 'admin'].includes(data.role));
}

function encryptSecret(plaintext: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getVaultAesKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

function decryptSecret(payload: string): string {
  if (!payload.startsWith('v1:')) {
    return payload;
  }
  const parts = payload.split(':');
  if (parts.length !== 4) {
    throw new Error('Invalid ciphertext envelope');
  }
  const iv = Buffer.from(parts[1], 'base64');
  const tag = Buffer.from(parts[2], 'base64');
  const data = Buffer.from(parts[3], 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', getVaultAesKey(), iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
  return decrypted.toString('utf8');
}

function renderOAuthCallbackPage(payload: Record<string, unknown>): string {
  const serialized = JSON.stringify(payload).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <title>CivicHub LINE Login</title>
  <style>
    body { font-family: system-ui, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #f8fafc; color: #0f172a; }
    .card { padding: 24px 28px; border-radius: 16px; background: #fff; border: 1px solid #e2e8f0; text-align: center; max-width: 360px; }
  </style>
</head>
<body>
  <div class="card">
    <p id="msg">กำลังเชื่อมต่อบัญชี LINE เข้าสู่ CivicHub...</p>
  </div>
  <script>
    (function () {
      var data = ${serialized};
      if (window.opener && !window.opener.closed) {
        window.opener.postMessage(data, '*');
        setTimeout(function () { window.close(); }, 350);
      } else {
        document.getElementById('msg').textContent = data.type === 'LINE_OAUTH_SUCCESS'
          ? 'เชื่อมต่อสำเร็จ กรุณากลับไปยังหน้าต่างหลักของ CivicHub'
          : (data.message || 'ไม่สามารถเชื่อมต่อ LINE ได้');
      }
    })();
  </script>
</body>
</html>`;
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    const { url, anonKey } = getSupabaseEnv();
    res.json({
      ok: true,
      backend: 'supabase',
      configured: Boolean(url && anonKey),
    });
  });

  app.get('/api/config/public', (_req, res) => {
    const { url, anonKey } = getSupabaseEnv();
    res.json({
      configured: Boolean(url && anonKey),
      supabaseUrl: url,
      supabaseAnonKey: anonKey,
    });
  });

  app.get('/api/auth/line/config', (req, res) => {
    pruneExpiredStates();
    const channelId = (process.env.LINE_CHANNEL_ID || '').trim();
    const channelSecret = (process.env.LINE_CHANNEL_SECRET || '').trim();
    const { url, serviceRoleKey } = getSupabaseEnv();
    const appUrl = resolveAppUrl(req);
    const redirectUri = `${appUrl}/api/auth/line/callback`;

    const hasLineKeys = Boolean(channelId && channelSecret);
    const hasSupabaseAdmin = Boolean(url && serviceRoleKey);
    const configured = hasLineKeys && hasSupabaseAdmin;

    let authUrl: string | null = null;
    if (configured) {
      const state = crypto.randomBytes(20).toString('hex');
      pendingLineStates.set(state, { createdAt: Date.now(), redirectUri });
      authUrl =
        `https://access.line.me/oauth2/v2.1/authorize?response_type=code` +
        `&client_id=${encodeURIComponent(channelId)}` +
        `&redirect_uri=${encodeURIComponent(redirectUri)}` +
        `&state=${encodeURIComponent(state)}` +
        `&scope=${encodeURIComponent('profile openid email')}`;
    }

    res.json({
      configured,
      hasLineKeys,
      hasSupabaseAdmin,
      authUrl,
      redirectUri,
    });
  });

  app.get(['/api/auth/line/callback', '/api/auth/line/callback/'], async (req, res) => {
    try {
      pruneExpiredStates();
      const { code, state, error, error_description } = req.query as Record<string, string | undefined>;
      if (error) {
        res.status(400).send(
          renderOAuthCallbackPage({
            type: 'LINE_OAUTH_ERROR',
            message: error_description || `LINE ปฏิเสธการเข้าสู่ระบบ (${error})`,
          })
        );
        return;
      }

      if (!code || !state || !pendingLineStates.has(state)) {
        res.status(400).send(
          renderOAuthCallbackPage({
            type: 'LINE_OAUTH_ERROR',
            message: 'OAuth state ไม่ถูกต้องหรือหมดอายุ กรุณาลองใหม่',
          })
        );
        return;
      }

      const stateRecord = pendingLineStates.get(state)!;
      pendingLineStates.delete(state);

      const channelId = (process.env.LINE_CHANNEL_ID || '').trim();
      const channelSecret = (process.env.LINE_CHANNEL_SECRET || '').trim();
      const supabaseAdmin = getSupabaseAdminClient();
      if (!channelId || !channelSecret || !supabaseAdmin) {
        res.status(500).send(
          renderOAuthCallbackPage({
            type: 'LINE_OAUTH_ERROR',
            message: 'เซิร์ฟเวอร์ยังไม่ได้ตั้งค่า LINE_CHANNEL_ID / LINE_CHANNEL_SECRET / SUPABASE_SERVICE_ROLE_KEY',
          })
        );
        return;
      }

      // 1. Exchange code -> LINE tokens
      const tokenBody = new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: stateRecord.redirectUri,
        client_id: channelId,
        client_secret: channelSecret,
      });

      const tokenRes = await fetch('https://api.line.me/oauth2/v2.1/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: tokenBody.toString(),
      });
      if (!tokenRes.ok) {
        const errText = await tokenRes.text();
        throw new Error(`LINE token exchange failed: ${errText}`);
      }
      const tokenJson = (await tokenRes.json()) as {
        access_token?: string;
        id_token?: string;
      };

      // 2. Verify ID token & fetch profile
      let lineUserId = '';
      let displayName = 'ผู้ใช้ LINE';
      let photoURL = '';
      let lineEmail = '';

      if (tokenJson.id_token) {
        const verifyRes = await fetch('https://api.line.me/oauth2/v2.1/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            id_token: tokenJson.id_token,
            client_id: channelId,
          }).toString(),
        });
        if (verifyRes.ok) {
          const verified = (await verifyRes.json()) as {
            sub?: string;
            name?: string;
            picture?: string;
            email?: string;
          };
          lineUserId = verified.sub || '';
          displayName = verified.name || displayName;
          photoURL = verified.picture || '';
          lineEmail = verified.email || '';
        }
      }

      if (!lineUserId && tokenJson.access_token) {
        const profRes = await fetch('https://api.line.me/v2/profile', {
          headers: { Authorization: `Bearer ${tokenJson.access_token}` },
        });
        if (profRes.ok) {
          const prof = (await profRes.json()) as {
            userId?: string;
            displayName?: string;
            pictureUrl?: string;
          };
          lineUserId = prof.userId || '';
          displayName = prof.displayName || displayName;
          photoURL = prof.pictureUrl || '';
        }
      }

      if (!lineUserId) {
        throw new Error('ไม่สามารถยืนยันตัวตน LINE User ID ได้');
      }

      // 3. Resolve or create Supabase Auth user
      const resolvedEmail = (
        lineEmail || `line_${lineUserId.toLowerCase().replace(/[^a-z0-9_-]/g, '')}@line.civichub.local`
      ).toLowerCase();

      const { data: existingPriv } = await supabaseAdmin
        .from('users_private')
        .select('uid, email')
        .eq('line_user_id', lineUserId)
        .maybeSingle();

      let targetEmail = existingPriv?.email || resolvedEmail;

      const { data: linkAttempt, error: firstLinkErr } = await supabaseAdmin.auth.admin.generateLink({
        type: 'magiclink',
        email: targetEmail,
      });

      let hashedToken = linkAttempt?.properties?.hashed_token || '';
      let resolvedUid = linkAttempt?.user?.id || existingPriv?.uid || '';

      if (firstLinkErr || !hashedToken) {
        const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
          email: targetEmail,
          email_confirm: true,
          user_metadata: {
            full_name: displayName,
            avatar_url: photoURL,
            provider: 'line',
            line_user_id: lineUserId,
          },
        });
        if (createErr && !createErr.message.toLowerCase().includes('already')) {
          throw createErr;
        }
        if (created?.user) {
          resolvedUid = created.user.id;
          targetEmail = created.user.email || targetEmail;
        }
        const { data: retryLink, error: retryErr } = await supabaseAdmin.auth.admin.generateLink({
          type: 'magiclink',
          email: targetEmail,
        });
        if (retryErr || !retryLink?.properties?.hashed_token) {
          throw retryErr || new Error('ไม่สามารถออกเซสชันเข้าสู่ระบบได้');
        }
        hashedToken = retryLink.properties.hashed_token;
        resolvedUid = resolvedUid || retryLink.user?.id || '';
      } else if (resolvedUid) {
        await supabaseAdmin.auth.admin.updateUserById(resolvedUid, {
          user_metadata: {
            full_name: displayName,
            avatar_url: photoURL,
            provider: 'line',
            line_user_id: lineUserId,
          },
        });
      }

      if (resolvedUid) {
        const now = new Date().toISOString();
        await supabaseAdmin.from('users_public').upsert({
          uid: resolvedUid,
          display_name: displayName.slice(0, 100),
          photo_url: photoURL || null,
          auth_provider: 'line',
          updated_at: now,
        });
        await supabaseAdmin.from('users_private').upsert({
          uid: resolvedUid,
          email: targetEmail,
          line_user_id: lineUserId,
          updated_at: now,
        });
      }

      res.send(
        renderOAuthCallbackPage({
          type: 'LINE_OAUTH_SUCCESS',
          tokenHash: hashedToken,
          lineUserId,
          displayName,
          photoURL,
        })
      );
    } catch (err) {
      res.status(500).send(
        renderOAuthCallbackPage({
          type: 'LINE_OAUTH_ERROR',
          message: err instanceof Error ? err.message : 'เข้าสู่ระบบด้วย LINE ไม่สำเร็จ',
        })
      );
    }
  });

  app.post('/api/payments/create-intent', async (req, res) => {
    try {
      const { campaignId, uid, feeAmount, promptPayId } = req.body as {
        campaignId?: string;
        uid?: string;
        feeAmount?: number;
        promptPayId?: string;
      };
      if (!campaignId || !uid || typeof feeAmount !== 'number' || feeAmount <= 0) {
        res.status(400).json({ error: 'Invalid payment intent parameters' });
        return;
      }

      const usedAmounts = new Set(
        Array.from(activeIntents.values())
          .filter((i) => i.status === 'awaiting_qr' && i.expiresAtMs > Date.now())
          .map((i) => i.matchAmount.toFixed(2))
      );

      let matchAmount = Number(feeAmount.toFixed(2));
      if (Number.isInteger(feeAmount) || usedAmounts.has(matchAmount.toFixed(2))) {
        for (let offset = 1; offset <= 95; offset++) {
          const candidate = Number((Math.floor(feeAmount) + offset / 100).toFixed(2));
          if (!usedAmounts.has(candidate.toFixed(2))) {
            matchAmount = candidate;
            break;
          }
        }
      }

      const expiresAtMs = Date.now() + 10 * 60 * 1000;
      const intentId = `pi_${crypto.randomBytes(6).toString('hex')}`;
      const record: PaymentIntentRecord = {
        intentId,
        campaignId,
        uid,
        baseAmount: feeAmount,
        matchAmount,
        expiresAtMs,
        status: 'awaiting_qr',
      };
      activeIntents.set(intentKey(campaignId, uid), record);

      const targetPromptPay = promptPayId || '0891234567';
      const promptPayPayload = buildPromptPayPayload(targetPromptPay, matchAmount);
      const qrDataUrl = await QRCode.toDataURL(promptPayPayload, {
        width: 320,
        margin: 2,
        color: { dark: '#0F172A', light: '#FFFFFF' },
      });

      res.json({
        intentId,
        matchAmount,
        expiresAtMs,
        promptPayPayload,
        qrDataUrl,
      });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Failed to create payment intent',
      });
    }
  });

  app.get('/api/payments/intent-status/:campaignId/:uid', (req, res) => {
    const key = intentKey(req.params.campaignId, req.params.uid);
    const intent = activeIntents.get(key);
    if (!intent) {
      res.json({ found: false });
      return;
    }
    if (intent.status === 'awaiting_qr' && Date.now() > intent.expiresAtMs) {
      intent.status = 'expired';
    }
    res.json({ found: true, ...intent });
  });

  // Bank Email -> Webhook endpoint (10-min automated matching)
  app.post('/api/webhooks/bank-payment', async (req, res) => {
    try {
      const signature = req.headers['x-webhook-signature'] as string | undefined;
      const authUser = await verifyBearerUser(req);

      if (process.env.BANK_WEBHOOK_SECRET && !authUser) {
        const expected = crypto
          .createHmac('sha256', process.env.BANK_WEBHOOK_SECRET)
          .update(JSON.stringify(req.body))
          .digest('hex');
        if (!signature || signature !== expected) {
          res.status(401).json({ error: 'Invalid webhook signature' });
          return;
        }
      } else if (!process.env.BANK_WEBHOOK_SECRET && !authUser) {
        res.status(401).json({ error: 'Authentication or webhook HMAC signature required' });
        return;
      }

      const { emailFrom, subject, body, amount, txId } = req.body as {
        emailFrom?: string;
        subject?: string;
        body?: string;
        amount?: number;
        txId?: string;
      };

      const parsedAmount =
        typeof amount === 'number' && amount > 0
          ? Number(amount.toFixed(2))
          : extractAmountFromBankEmail(`${subject || ''} ${body || ''}`);

      if (!parsedAmount) {
        res.status(400).json({ error: 'Could not extract transaction amount from bank email' });
        return;
      }

      const now = Date.now();
      let matchedIntent: PaymentIntentRecord | null = null;
      for (const intent of activeIntents.values()) {
        if (
          intent.status === 'awaiting_qr' &&
          intent.expiresAtMs >= now &&
          Math.abs(intent.matchAmount - parsedAmount) < 0.001
        ) {
          matchedIntent = intent;
          break;
        }
      }

      if (!matchedIntent) {
        res.status(404).json({
          matched: false,
          parsedAmount,
          reason: 'No active 10-minute payment intent matched this exact amount',
        });
        return;
      }

      const bankTxId = txId || `BNK-${Date.now().toString().slice(-6)}`;
      matchedIntent.status = 'matched';
      matchedIntent.matchedBankTxId = bankTxId;
      matchedIntent.matchedAt = new Date().toISOString();
      matchedIntent.webhookReceiptSig = signWebhookReceipt(
        matchedIntent.campaignId,
        matchedIntent.uid,
        bankTxId,
        matchedIntent.matchAmount
      );

      // Persist directly to Supabase if Service Role Key is configured
      const supabaseAdmin = getSupabaseAdminClient();
      if (supabaseAdmin) {
        const { data: existingReg } = await supabaseAdmin
          .from('campaign_registrations')
          .select('payment_status')
          .eq('campaign_id', matchedIntent.campaignId)
          .eq('uid', matchedIntent.uid)
          .maybeSingle();

        if (existingReg && existingReg.payment_status === 'awaiting_qr') {
          await supabaseAdmin
            .from('campaign_registrations')
            .update({
              status: 'confirmed',
              payment_status: 'verified_auto',
              matched_bank_tx_id: bankTxId,
              webhook_receipt_sig: matchedIntent.webhookReceiptSig,
              updated_at: new Date().toISOString(),
            })
            .eq('campaign_id', matchedIntent.campaignId)
            .eq('uid', matchedIntent.uid);

          const { data: camp } = await supabaseAdmin
            .from('campaigns')
            .select('confirmed_count, active_hold_count')
            .eq('id', matchedIntent.campaignId)
            .maybeSingle();
          if (camp) {
            await supabaseAdmin
              .from('campaigns')
              .update({
                confirmed_count: Number(camp.confirmed_count || 0) + 1,
                active_hold_count: Math.max(0, Number(camp.active_hold_count || 0) - 1),
                updated_at: new Date().toISOString(),
              })
              .eq('id', matchedIntent.campaignId);
          }
        }
      }

      res.json({
        matched: true,
        emailFrom: emailFrom || 'alerts@kasikornbank.com',
        intent: matchedIntent,
      });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Webhook processing failed',
      });
    }
  });

  app.post('/api/vault/encrypt', async (req, res) => {
    const user = await verifyBearerUser(req);
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    if (!(await isStaffUser(user.uid, user.email))) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    const { plaintext } = req.body as { plaintext?: string };
    if (typeof plaintext !== 'string' || !plaintext.length) {
      res.status(400).json({ error: 'Plaintext required' });
      return;
    }
    res.json({ ciphertext: encryptSecret(plaintext) });
  });

  app.post('/api/vault/decrypt', async (req, res) => {
    const user = await verifyBearerUser(req);
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    if (!(await isStaffUser(user.uid, user.email))) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    const { ciphertext } = req.body as { ciphertext?: string };
    if (typeof ciphertext !== 'string' || !ciphertext.length) {
      res.status(400).json({ error: 'Ciphertext required' });
      return;
    }
    try {
      res.json({ plaintext: decryptSecret(ciphertext) });
    } catch {
      res.status(400).json({ error: 'Failed to decrypt payload' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CivicHub server running on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
