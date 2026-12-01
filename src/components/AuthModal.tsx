import React, { useEffect, useState } from 'react';
import { Database, KeyRound, Mail, ShieldCheck, X } from 'lucide-react';
import { getSupabaseClient } from '../lib/supabase';

interface AuthModalProps {
  open: boolean;
  supabaseConfigured: boolean;
  onClose: () => void;
  title?: string;
}

function isAllowedOAuthOrigin(origin: string): boolean {
  if (typeof window === 'undefined') return false;
  if (origin === window.location.origin) return true;
  try {
    const u = new URL(origin);
    return u.hostname.endsWith('.run.app') || u.hostname === 'localhost';
  } catch {
    return false;
  }
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  supabaseConfigured,
  onClose,
  title,
}) => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [lineStatus, setLineStatus] = useState<{
    configured: boolean;
    hasLineKeys?: boolean;
    hasSupabaseAdmin?: boolean;
    authUrl: string | null;
    redirectUri?: string;
  } | null>(null);
  const [showLineInfo, setShowLineInfo] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetch('/api/auth/line/config')
      .then((r) => r.json())
      .then((data) => setLineStatus(data))
      .catch(() => setLineStatus({ configured: false, authUrl: null }));
  }, [open]);

  // Listen for LINE OAuth or Google OAuth popup completion
  useEffect(() => {
    if (!open) return;
    const handleMessage = async (event: MessageEvent) => {
      if (!isAllowedOAuthOrigin(event.origin)) return;
      const payload = event.data as
        | { type?: string; tokenHash?: string; message?: string }
        | undefined;
      if (!payload?.type) return;

      if (payload.type === 'LINE_OAUTH_ERROR') {
        setLoading(false);
        setErrorMsg(payload.message || 'ไม่สามารถเข้าสู่ระบบด้วย LINE ได้');
        return;
      }

      if (payload.type === 'LINE_OAUTH_SUCCESS' && payload.tokenHash) {
        setLoading(true);
        setErrorMsg('');
        try {
          const supabase = await getSupabaseClient();
          if (!supabase) throw new Error('ยังไม่ได้เชื่อมต่อ Supabase');
          const { error } = await supabase.auth.verifyOtp({
            token_hash: payload.tokenHash,
            type: 'magiclink',
          });
          if (error) throw error;
          onClose();
        } catch (err) {
          setErrorMsg(err instanceof Error ? err.message : 'ยืนยันเซสชัน LINE ไม่สำเร็จ');
        } finally {
          setLoading(false);
        }
        return;
      }

      if (payload.type === 'SUPABASE_OAUTH_COMPLETE') {
        const supabase = await getSupabaseClient();
        if (supabase) {
          await supabase.auth.getSession();
          onClose();
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [open, onClose]);

  if (!open) return null;

  const handleGoogleLogin = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);
    try {
      const supabase = await getSupabaseClient();
      if (!supabase) throw new Error('กรุณาตั้งค่า Supabase Secrets ก่อนเข้าสู่ระบบ');

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
          skipBrowserRedirect: true,
        },
      });
      if (error) throw error;
      if (!data?.url) throw new Error('ไม่พบลิงก์เข้าสู่ระบบ Google');

      const popup = window.open(data.url, 'google_oauth', 'width=520,height=680');
      if (!popup) {
        setErrorMsg('เบราว์เซอร์บล็อกหน้าต่างป๊อปอัป กรุณาอนุญาต Pop-ups สำหรับเว็บไซต์นี้');
        setLoading(false);
        return;
      }

      const pollTimer = setInterval(async () => {
        if (popup.closed) {
          clearInterval(pollTimer);
          const { data: sessionData } = await supabase.auth.getSession();
          setLoading(false);
          if (sessionData.session) onClose();
        }
      }, 600);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ไม่สามารถเข้าสู่ระบบด้วย Google ได้');
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);
    try {
      const supabase = await getSupabaseClient();
      if (!supabase) throw new Error('กรุณาตั้งค่า Supabase Secrets ก่อนเข้าสู่ระบบ');

      if (mode === 'login') {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        if (data.user && !data.user.email_confirmed_at) {
          setInfoMsg('กรุณายืนยันอีเมลในกล่องจดหมายของคุณก่อนทำรายการเขียนข้อมูล');
        }
        onClose();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: displayName.trim() || email.trim().split('@')[0],
            },
          },
        });
        if (error) throw error;
        if (data.session) {
          onClose();
        } else {
          setInfoMsg('สมัครสมาชิกสำเร็จ ส่งอีเมลยืนยันตัวตนแล้ว กรุณาตรวจสอบกล่องจดหมายของคุณ');
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleLineClick = async () => {
    setErrorMsg('');
    // Refresh state with fresh CSRF token right before opening popup
    try {
      const res = await fetch('/api/auth/line/config');
      const fresh = await res.json();
      setLineStatus(fresh);
      if (fresh.configured && fresh.authUrl) {
        setLoading(true);
        const popup = window.open(fresh.authUrl, 'line_oauth', 'width=520,height=680');
        if (!popup) {
          setLoading(false);
          setErrorMsg('เบราว์เซอร์บล็อกหน้าต่างป๊อปอัป กรุณาอนุญาต Pop-ups เพื่อเข้าสู่ระบบด้วย LINE');
        } else {
          const checkClosed = setInterval(() => {
            if (popup.closed) {
              clearInterval(checkClosed);
              setLoading(false);
            }
          }, 700);
        }
      } else {
        setShowLineInfo((prev) => !prev);
      }
    } catch {
      setShowLineInfo(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {title || 'เข้าสู่ระบบบัญชีกลาง CivicHub'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              ใช้บัญชีเดียวผ่าน Supabase เชื่อมโยงทั้งเว็บข่าวสาร · เว็บทีมงาน · คลังรหัสผ่าน
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!supabaseConfigured && (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200 space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              <Database className="w-4 h-4 shrink-0" />
              <span>รอเชื่อมต่อโปรเจกต์ Supabase ของคุณ</span>
            </div>
            <p className="leading-relaxed">
              กรุณารันสคริปต์ <code className="font-mono">/supabase/schema.sql</code> ใน Supabase SQL Editor
              และเพิ่มค่า Environment Secrets (<code className="font-mono">SUPABASE_URL</code>,{' '}
              <code className="font-mono">SUPABASE_ANON_KEY</code>,{' '}
              <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code>) เพื่อเปิดใช้งานการเข้าสู่ระบบและฐานข้อมูลจริง
            </p>
          </div>
        )}

        <div className="space-y-2.5">
          <button
            type="button"
            disabled={loading || !supabaseConfigured}
            onClick={handleGoogleLogin}
            className="w-full min-h-[44px] flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors"
          >
            <ShieldCheck className="w-4 h-4 text-blue-600" />
            เข้าสู่ระบบด้วย Google
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={handleLineClick}
            className="w-full min-h-[44px] flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#06C755] text-white text-sm font-medium hover:bg-[#05b34c] disabled:opacity-50 transition-colors"
          >
            <KeyRound className="w-4 h-4" />
            เข้าสู่ระบบด้วย LINE
          </button>

          {showLineInfo && (
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
              <p className="font-medium text-slate-800 dark:text-slate-100">
                การเชื่อมต่อ LINE Login v2.1 เข้ากับ Supabase
              </p>
              <p>
                ตั้งค่า <code className="font-mono">LINE_CHANNEL_ID</code>,{' '}
                <code className="font-mono">LINE_CHANNEL_SECRET</code> และ{' '}
                <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code> ใน Secrets แล้วเพิ่ม Callback URL ใน LINE Developers Console:
              </p>
              <p className="font-mono text-[11px] bg-white dark:bg-slate-900 p-1.5 rounded border border-slate-200 dark:border-slate-700 break-all">
                {lineStatus?.redirectUri || `${window.location.origin}/api/auth/line/callback`}
              </p>
            </div>
          )}
        </div>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
          <span className="shrink mx-3 text-xs text-slate-400">หรือใช้อีเมล</span>
          <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
              mode === 'login'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            เข้าสู่ระบบ
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
              mode === 'signup'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            สมัครด้วยอีเมล
          </button>
        </div>

        <form onSubmit={handleEmailSubmit} className="space-y-3">
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                ชื่อ-นามสกุล
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="เช่น สันติสุข ใจดี"
                className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              อีเมล
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              รหัสผ่าน
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="อย่างน้อย 6 ตัวอักษร"
              className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {errorMsg && (
            <p className="text-xs text-red-600 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg p-2.5">
              {errorMsg}
            </p>
          )}
          {infoMsg && (
            <p className="text-xs text-teal-700 bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-900 rounded-lg p-2.5">
              {infoMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !supabaseConfigured}
            className="w-full min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-60 transition-colors"
          >
            <Mail className="w-4 h-4" />
            {loading
              ? 'กำลังดำเนินการ...'
              : mode === 'login'
              ? 'เข้าสู่ระบบด้วยอีเมล'
              : 'สมัครสมาชิกด้วยอีเมล'}
          </button>
        </form>
      </div>
    </div>
  );
};
