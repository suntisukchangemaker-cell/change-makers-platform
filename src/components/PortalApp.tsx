import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  MapPin,
  QrCode,
  Receipt,
  Ticket,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  mapArticleFromRow,
  mapCampaignFromRow,
  mapRegistrationFromRow,
} from '../lib/dbMappers';
import {
  createCalendarEvent,
  listCalendars,
  parseCampaignDateRange,
  type CalendarListEntry,
} from '../lib/googleCalendar';
import {
  connectGoogleWorkspace,
  getWorkspaceAccessToken,
  initWorkspaceAuth,
} from '../lib/googleWorkspace';
import { compressSlipToDataUrl } from '../lib/imageUtils';
import { HERO_CIVIC_IMG, STARTER_ARTICLES, STARTER_CAMPAIGNS } from '../lib/seedData';
import { getAccessToken, getSupabaseClient } from '../lib/supabase';
import type { Article, Campaign, CampaignRegistration, UserPublic } from '../types';
import { CalendarWorkspace } from './CalendarWorkspace';
import { GoogleWorkspaceSignInButton } from './GoogleWorkspaceSignInButton';

interface PortalAppProps {
  currentUser: UserPublic | null;
  userEmail: string;
  emailVerified: boolean;
  supabaseConfigured: boolean;
  onRequireAuth: () => void;
}

export const PortalApp: React.FC<PortalAppProps> = ({
  currentUser,
  userEmail,
  emailVerified,
  supabaseConfigured,
  onRequireAuth,
}) => {
  const [campaigns, setCampaigns] = useState<Campaign[]>(STARTER_CAMPAIGNS);
  const [articles, setArticles] = useState<Article[]>(STARTER_ARTICLES);
  const [myRegistrations, setMyRegistrations] = useState<Record<string, CampaignRegistration>>({});
  const [loading, setLoading] = useState(true);

  const [activeFilter, setActiveFilter] = useState<
    'all' | 'campaigns' | 'news' | 'calendar' | 'mine'
  >('all');
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [checkoutCampaign, setCheckoutCampaign] = useState<Campaign | null>(null);

  // Google Calendar quick-add modal state
  const [workspaceConnected, setWorkspaceConnected] = useState(() =>
    Boolean(getWorkspaceAccessToken())
  );
  const [workspaceConnecting, setWorkspaceConnecting] = useState(false);
  const [portalCalendars, setPortalCalendars] = useState<CalendarListEntry[]>([]);
  const [pendingCalendarCampaign, setPendingCalendarCampaign] = useState<Campaign | null>(null);
  const [calTargetId, setCalTargetId] = useState('primary');
  const [calDraftTitle, setCalDraftTitle] = useState('');
  const [calDraftStart, setCalDraftStart] = useState('');
  const [calDraftEnd, setCalDraftEnd] = useState('');
  const [calDraftLocation, setCalDraftLocation] = useState('');
  const [calDraftNotes, setCalDraftNotes] = useState('');
  const [calSaving, setCalSaving] = useState(false);
  const [calError, setCalError] = useState('');
  const [calSuccessLink, setCalSuccessLink] = useState<string | null>(null);
  const [calSuccessMsg, setCalSuccessMsg] = useState('');

  // Registration & Payment Checkout state
  const [fullName, setFullName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [note, setNote] = useState('');
  const [payChannel, setPayChannel] = useState<'qr_webhook' | 'cash' | 'proxy_transfer'>('qr_webhook');
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [checkoutSuccess, setCheckoutSuccess] = useState('');

  // Active 10-min QR Intent state
  const [qrState, setQrState] = useState<{
    intentId: string;
    matchAmount: number;
    expiresAtMs: number;
    qrDataUrl: string;
  } | null>(null);
  const [countdownSec, setCountdownSec] = useState(0);
  const [webhookBusy, setWebhookBusy] = useState(false);
  const [slipBusy, setSlipBusy] = useState(false);

  useEffect(() => {
    const unsub = initWorkspaceAuth(
      () => setWorkspaceConnected(true),
      () => setWorkspaceConnected(Boolean(getWorkspaceAccessToken()))
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (currentUser) {
      setFullName((prev) => prev || currentUser.displayName);
    }
    if (userEmail) {
      setContactEmail((prev) => prev || userEmail);
    }
  }, [currentUser, userEmail]);

  const loadPortalPublicData = useCallback(async () => {
    const supabase = await getSupabaseClient();
    if (!supabase) {
      setCampaigns(STARTER_CAMPAIGNS);
      setArticles(STARTER_ARTICLES);
      setLoading(false);
      return;
    }

    try {
      const [{ data: campRows }, { data: artRows }] = await Promise.all([
        supabase
          .from('campaigns')
          .select('*')
          .in('status', ['published', 'closed', 'completed'])
          .order('created_at', { ascending: false }),
        supabase
          .from('articles')
          .select('*')
          .eq('published', true)
          .order('created_at', { ascending: false }),
      ]);

      const mappedCamps = (campRows || []).map(mapCampaignFromRow);
      const mappedArts = (artRows || []).map(mapArticleFromRow);
      setCampaigns(mappedCamps.length > 0 ? mappedCamps : STARTER_CAMPAIGNS);
      setArticles(mappedArts.length > 0 ? mappedArts : STARTER_ARTICLES);
    } catch {
      setCampaigns(STARTER_CAMPAIGNS);
      setArticles(STARTER_ARTICLES);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMyRegistrations = useCallback(async () => {
    if (!currentUser) {
      setMyRegistrations({});
      return;
    }
    const supabase = await getSupabaseClient();
    if (!supabase) return;

    const { data, error } = await supabase
      .from('campaign_registrations')
      .select('*')
      .eq('uid', currentUser.uid);
    if (!error && data) {
      const next: Record<string, CampaignRegistration> = {};
      for (const row of data) {
        const mapped = mapRegistrationFromRow(row);
        next[mapped.campaignId] = mapped;
      }
      setMyRegistrations(next);
    }
  }, [currentUser]);

  // Listen to published campaigns and articles via Supabase Realtime
  useEffect(() => {
    void loadPortalPublicData();
    if (!supabaseConfigured) return;

    let active = true;
    let cleanup: (() => void) | undefined;

    void getSupabaseClient().then((supabase) => {
      if (!supabase || !active) return;
      const channel = supabase
        .channel('portal-public-feed')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'campaigns' }, () => {
          void loadPortalPublicData();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'articles' }, () => {
          void loadPortalPublicData();
        })
        .subscribe();

      cleanup = () => {
        void supabase.removeChannel(channel);
      };
    });

    return () => {
      active = false;
      cleanup?.();
    };
  }, [supabaseConfigured, loadPortalPublicData]);

  // Load user's registrations for displayed campaigns
  useEffect(() => {
    void loadMyRegistrations();
    if (!currentUser || !supabaseConfigured) return;

    let active = true;
    let cleanup: (() => void) | undefined;

    void getSupabaseClient().then((supabase) => {
      if (!supabase || !active) return;
      const channel = supabase
        .channel(`portal-regs-${currentUser.uid}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'campaign_registrations',
            filter: `uid=eq.${currentUser.uid}`,
          },
          () => {
            void loadMyRegistrations();
          }
        )
        .subscribe();

      cleanup = () => {
        void supabase.removeChannel(channel);
      };
    });

    return () => {
      active = false;
      cleanup?.();
    };
  }, [currentUser, supabaseConfigured, loadMyRegistrations]);

  // Live 10-min countdown & Bank Email Webhook polling
  useEffect(() => {
    if (!checkoutCampaign || !currentUser) return;
    const reg = myRegistrations[checkoutCampaign.id];
    const expiresAtMs = qrState?.expiresAtMs || reg?.holdExpiresAtMs;

    if (
      !expiresAtMs ||
      reg?.paymentStatus === 'verified_auto' ||
      reg?.paymentStatus === 'verified_manual'
    ) {
      setCountdownSec(0);
      return;
    }

    const updateTick = () => {
      const rem = Math.max(0, Math.floor((expiresAtMs - Date.now()) / 1000));
      setCountdownSec(rem);
    };
    updateTick();
    const timer = setInterval(updateTick, 1000);

    const pollWebhook = setInterval(async () => {
      if (reg?.paymentStatus !== 'awaiting_qr') return;
      try {
        const res = await fetch(
          `/api/payments/intent-status/${checkoutCampaign.id}/${currentUser.uid}`
        );
        const data = await res.json();
        if (data.found && data.status === 'matched' && data.webhookReceiptSig) {
          const supabase = await getSupabaseClient();
          if (supabase) {
            await supabase.rpc('confirm_qr_webhook_payment', {
              p_campaign_id: checkoutCampaign.id,
              p_matched_tx_id: data.matchedBankTxId || 'BNK-AUTO',
              p_webhook_sig: data.webhookReceiptSig,
            });
            await Promise.all([loadMyRegistrations(), loadPortalPublicData()]);
          }
          setCheckoutSuccess('ได้รับอีเมลยืนยันยอดเงินจากธนาคารแล้ว! สิทธิ์เข้าร่วมได้รับการยืนยันอัตโนมัติ');
        }
      } catch {
        // Silent retry on next poll
      }
    }, 2500);

    return () => {
      clearInterval(timer);
      clearInterval(pollWebhook);
    };
  }, [
    checkoutCampaign,
    currentUser,
    myRegistrations,
    qrState,
    loadMyRegistrations,
    loadPortalPublicData,
  ]);

  const leadArticle = useMemo(() => {
    return articles[0] || STARTER_ARTICLES[0];
  }, [articles]);

  const secondaryArticles = useMemo(() => {
    return articles.slice(1);
  }, [articles]);

  const loadPortalCalendars = useCallback(async () => {
    if (!getWorkspaceAccessToken()) return;
    try {
      const list = await listCalendars();
      const writable = list.filter(
        (c) => !c.accessRole || c.accessRole === 'owner' || c.accessRole === 'writer'
      );
      setPortalCalendars(writable);
      const primary = writable.find((c) => c.primary)?.id || writable[0]?.id || 'primary';
      setCalTargetId(primary);
    } catch {
      // Fall back to 'primary'
    }
  }, []);

  const openAddCampaignToCalendar = async (camp: Campaign) => {
    const parsed = parseCampaignDateRange(camp.eventDate);
    setPendingCalendarCampaign(camp);
    setCalDraftTitle(camp.title);
    setCalDraftStart(parsed.startDateTimeLocal);
    setCalDraftEnd(parsed.endDateTimeLocal);
    setCalDraftLocation(camp.location || '');
    setCalDraftNotes(
      `${camp.summary}${camp.eventDate ? `\nกำหนดการ: ${camp.eventDate}` : ''}`
    );
    setCalError('');
    setCalSuccessMsg('');
    setCalSuccessLink(null);
    if (getWorkspaceAccessToken()) {
      setWorkspaceConnected(true);
      await loadPortalCalendars();
    }
  };

  const handleConnectCalendarInModal = async () => {
    setWorkspaceConnecting(true);
    setCalError('');
    try {
      await connectGoogleWorkspace();
      setWorkspaceConnected(true);
      await loadPortalCalendars();
    } catch (err) {
      setCalError(err instanceof Error ? err.message : 'ไม่สามารถเชื่อมต่อ Google Calendar ได้');
    } finally {
      setWorkspaceConnecting(false);
    }
  };

  const handleConfirmAddCampaignToCalendar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!calDraftTitle.trim() || !calDraftStart || !calDraftEnd) return;
    setCalSaving(true);
    setCalError('');
    setCalSuccessMsg('');
    setCalSuccessLink(null);
    try {
      const created = await createCalendarEvent(calTargetId, {
        summary: calDraftTitle.trim(),
        location: calDraftLocation.trim(),
        description: calDraftNotes.trim(),
        allDay: false,
        startDateTimeLocal: calDraftStart,
        endDateTimeLocal: calDraftEnd,
      });
      setCalSuccessMsg('เพิ่มกิจกรรมลงใน Google Calendar ของคุณเรียบร้อยแล้ว');
      if (created.htmlLink) {
        try {
          const parsedUrl = new URL(created.htmlLink);
          if (parsedUrl.protocol === 'https:') {
            setCalSuccessLink(created.htmlLink);
          }
        } catch {
          // Ignore malformed URL
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'บันทึกกิจกรรมลงปฏิทินไม่สำเร็จ';
      if (msg === 'SESSION_EXPIRED') {
        setWorkspaceConnected(false);
        setCalError('เซสชัน Google Calendar หมดอายุ กรุณาเชื่อมต่อใหม่อีกครั้ง');
      } else {
        setCalError(msg);
      }
    } finally {
      setCalSaving(false);
    }
  };

  const openCheckout = async (campaign: Campaign) => {
    setCheckoutError('');
    setCheckoutSuccess('');
    setQrState(null);
    setCheckoutCampaign(campaign);

    if (currentUser && myRegistrations[campaign.id]) {
      const existingReg = myRegistrations[campaign.id];
      if (existingReg.paymentStatus === 'awaiting_qr' && existingReg.matchAmount) {
        try {
          const res = await fetch('/api/payments/create-intent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              campaignId: campaign.id,
              uid: currentUser.uid,
              feeAmount: existingReg.matchAmount,
              promptPayId: campaign.promptPayId || '0891234567',
            }),
          });
          if (res.ok) {
            const data = await res.json();
            setQrState({
              intentId: data.intentId,
              matchAmount: existingReg.matchAmount,
              expiresAtMs: existingReg.holdExpiresAtMs || data.expiresAtMs,
              qrDataUrl: data.qrDataUrl,
            });
          }
        } catch {
          // Ignore QR regen failure
        }
      }
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutCampaign) return;
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    if (!emailVerified) {
      setCheckoutError('กรุณายืนยันอีเมลในกล่องจดหมายของคุณก่อนสมัครเข้าร่วมกิจกรรม');
      return;
    }

    const supabase = await getSupabaseClient();
    if (!supabase) {
      setCheckoutError('กรุณาเชื่อมต่อโปรเจกต์ Supabase ก่อนทำรายการสมัคร');
      return;
    }

    setSubmitting(true);
    setCheckoutError('');
    setCheckoutSuccess('');

    try {
      const { data: campRow } = await supabase
        .from('campaigns')
        .select('id')
        .eq('id', checkoutCampaign.id)
        .maybeSingle();

      if (!campRow) {
        setCheckoutError(
          'กิจกรรมนี้ยังเป็นข้อมูลตัวอย่างเริ่มต้น กรุณาให้ Admin เข้าสู่ระบบเพื่อซิงก์แคมเปญลง Supabase ก่อน'
        );
        setSubmitting(false);
        return;
      }

      if (checkoutCampaign.pricingType === 'free') {
        const { data, error } = await supabase.rpc('register_for_campaign', {
          p_campaign_id: checkoutCampaign.id,
          p_full_name: fullName.trim() || currentUser.displayName,
          p_contact_email: contactEmail.trim() || userEmail,
          p_contact_phone: contactPhone.trim(),
          p_note: note.trim(),
          p_payment_channel: 'free',
        });
        if (error) throw error;
        if (data) {
          setMyRegistrations((prev) => ({
            ...prev,
            [checkoutCampaign.id]: mapRegistrationFromRow(data),
          }));
        }
        await loadPortalPublicData();
        setCheckoutSuccess('ลงทะเบียนเข้าร่วมกิจกรรมฟรีเรียบร้อยแล้ว!');
      } else if (payChannel === 'qr_webhook') {
        const intentRes = await fetch('/api/payments/create-intent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            campaignId: checkoutCampaign.id,
            uid: currentUser.uid,
            feeAmount: checkoutCampaign.feeAmount,
            promptPayId: checkoutCampaign.promptPayId || '0891234567',
          }),
        });
        if (!intentRes.ok) throw new Error('ไม่สามารถสร้าง PromptPay QR ได้');
        const intentData = await intentRes.json();

        const { data, error } = await supabase.rpc('register_for_campaign', {
          p_campaign_id: checkoutCampaign.id,
          p_full_name: fullName.trim() || currentUser.displayName,
          p_contact_email: contactEmail.trim() || userEmail,
          p_contact_phone: contactPhone.trim(),
          p_note: note.trim(),
          p_payment_channel: 'qr_webhook',
          p_match_amount: intentData.matchAmount,
          p_hold_expires_at_ms: intentData.expiresAtMs,
        });
        if (error) throw error;
        if (data) {
          setMyRegistrations((prev) => ({
            ...prev,
            [checkoutCampaign.id]: mapRegistrationFromRow(data),
          }));
        }
        await loadPortalPublicData();
        setQrState({
          intentId: intentData.intentId,
          matchAmount: intentData.matchAmount,
          expiresAtMs: intentData.expiresAtMs,
          qrDataUrl: intentData.qrDataUrl,
        });
      } else {
        const { data, error } = await supabase.rpc('register_for_campaign', {
          p_campaign_id: checkoutCampaign.id,
          p_full_name: fullName.trim() || currentUser.displayName,
          p_contact_email: contactEmail.trim() || userEmail,
          p_contact_phone: contactPhone.trim(),
          p_note: note.trim(),
          p_payment_channel: payChannel,
        });
        if (error) throw error;
        if (data) {
          setMyRegistrations((prev) => ({
            ...prev,
            [checkoutCampaign.id]: mapRegistrationFromRow(data),
          }));
        }
        await loadPortalPublicData();
        setCheckoutSuccess(
          'บันทึกคำขอสมัครแบบชำระเงินสด/ฝากโอนแล้ว คุณสามารถแนบสลิปหลักฐานด้านล่างเพื่อให้ทีมงานอนุมัติใน Web 2'
        );
      }
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการสมัคร');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadSlip = async (campaignId: string, file: File) => {
    if (!currentUser) return;
    const supabase = await getSupabaseClient();
    if (!supabase) return;

    setSlipBusy(true);
    setCheckoutError('');
    try {
      const dataUrl = await compressSlipToDataUrl(file);
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from('campaign_registrations')
        .update({
          slip_data_url: dataUrl,
          slip_file_name: file.name.slice(0, 140),
          slip_uploaded_by: currentUser.uid,
          slip_uploaded_at: now,
          updated_at: now,
        })
        .eq('campaign_id', campaignId)
        .eq('uid', currentUser.uid)
        .select('*')
        .single();
      if (error) throw error;
      if (data) {
        setMyRegistrations((prev) => ({
          ...prev,
          [campaignId]: mapRegistrationFromRow(data),
        }));
      }
      setCheckoutSuccess('อัปโหลดสลิปหลักฐานเรียบร้อยแล้ว');
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'อัปโหลดสลิปไม่สำเร็จ');
    } finally {
      setSlipBusy(false);
    }
  };

  const handleTriggerBankEmailWebhook = async (matchAmount: number) => {
    const token = await getAccessToken();
    if (!token) return;
    setWebhookBusy(true);
    setCheckoutError('');
    try {
      const res = await fetch('/api/webhooks/bank-payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          emailFrom: 'alerts@kasikornbank.com',
          subject: `แจ้งรายการเงินเข้าบัญชี จำนวน ${matchAmount.toFixed(2)} บาท`,
          body: `บัญชีออมทรัพย์ได้รับโอนเงินจำนวน ${matchAmount.toFixed(2)} บาท ผ่าน PromptPay`,
          amount: matchAmount,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.matched) {
        setCheckoutError(data.reason || data.error || 'Webhook ไม่พบรายการที่รอชำระในรอบ 10 นาที');
      } else if (checkoutCampaign && data.intent?.webhookReceiptSig) {
        const supabase = await getSupabaseClient();
        if (supabase) {
          await supabase.rpc('confirm_qr_webhook_payment', {
            p_campaign_id: checkoutCampaign.id,
            p_matched_tx_id: data.intent.matchedBankTxId || 'BNK-AUTO',
            p_webhook_sig: data.intent.webhookReceiptSig,
          });
          await Promise.all([loadMyRegistrations(), loadPortalPublicData()]);
          setCheckoutSuccess('ได้รับอีเมลยืนยันยอดเงินจากธนาคารแล้ว! สิทธิ์เข้าร่วมได้รับการยืนยันอัตโนมัติ');
        }
      }
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'ส่ง Webhook ไม่สำเร็จ');
    } finally {
      setWebhookBusy(false);
    }
  };

  const formatCountdown = (sec: number) => {
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const renderRegStatusText = (reg: CampaignRegistration) => {
    if (reg.paymentStatus === 'verified_auto') return 'ยืนยันสิทธิ์อัตโนมัติ (Webhook ธนาคาร)';
    if (reg.paymentStatus === 'verified_manual') return 'ยืนยันสิทธิ์แล้ว (ทีมงานอนุมัติ)';
    if (reg.paymentStatus === 'not_required') return 'ลงทะเบียนสำเร็จ (ฟรี)';
    if (reg.paymentStatus === 'awaiting_qr') return 'รอชำระเงินผ่าน QR ภายใน 10 นาที';
    if (reg.paymentStatus === 'pending_staff_approval')
      return 'รอทีมงานตรวจสอบ (เงินสด/ฝากโอน)';
    if (reg.paymentStatus === 'rejected') return 'รายการถูกปฏิเสธ';
    return 'หมดเวลาชำระเงิน';
  };

  const registeredCampaigns = useMemo(() => {
    return campaigns.filter((c) => Boolean(myRegistrations[c.id]));
  }, [campaigns, myRegistrations]);

  const currentCheckoutReg = checkoutCampaign ? myRegistrations[checkoutCampaign.id] : undefined;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8 pb-24 md:pb-12">
      {/* Editorial Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="lg:col-span-7 relative min-h-[240px] sm:min-h-[320px] bg-slate-200 dark:bg-slate-800">
          <img
            src={leadArticle.coverImage || HERO_CIVIC_IMG}
            alt={leadArticle.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{leadArticle.category}</span>
              <span aria-hidden="true">·</span>
              <span>
                {leadArticle.articleType === 'project_recap' ? 'สรุปผลโครงการ' : 'ข่าวสารหลัก'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{leadArticle.authorName}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 leading-tight [text-wrap:balance]">
              {leadArticle.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {leadArticle.excerpt}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSelectedArticle(leadArticle)}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors whitespace-nowrap"
            >
              อ่านเรื่องราวฉบับเต็ม
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter('campaigns')}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              ดูกิจกรรมที่เปิดรับ
            </button>
          </div>
        </div>
      </section>

      {/* Segmented Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl overflow-x-auto max-w-full">
          {[
            { id: 'all', label: 'ทั้งหมด' },
            { id: 'campaigns', label: 'กิจกรรมเปิดรับสมัคร' },
            { id: 'news', label: 'ข่าวและสรุปผลโครงการ' },
            { id: 'calendar', label: 'ปฏิทิน Google Calendar' },
            { id: 'mine', label: `กิจกรรมของฉัน (${registeredCampaigns.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveFilter(tab.id as typeof activeFilter)}
              className={`min-h-[40px] px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeFilter === tab.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-80 rounded-2xl bg-slate-200/60 dark:bg-slate-800/60 animate-pulse"
            />
          ))}
        </div>
      ) : null}

      {/* Google Calendar Workspace Section */}
      {activeFilter === 'calendar' && (
        <CalendarWorkspace mode="portal" campaigns={campaigns} />
      )}

      {/* My Registered Activities Section */}
      {activeFilter === 'mine' && (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            สถานะกิจกรรมที่คุณสมัครเข้าร่วม
          </h2>
          {!currentUser ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                เข้าสู่ระบบเพื่อดูบัตรเข้าร่วมและอัปโหลดสลิปหลักฐานย้อนหลัง
              </p>
              <button
                type="button"
                onClick={onRequireAuth}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
              >
                เข้าสู่ระบบ
              </button>
            </div>
          ) : registeredCampaigns.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                คุณยังไม่ได้สมัครเข้าร่วมกิจกรรมใดๆ ในขณะนี้
              </p>
              <button
                type="button"
                onClick={() => setActiveFilter('campaigns')}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
              >
                เลือกดูกิจกรรมที่เปิดรับ
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {registeredCampaigns.map((camp) => {
                const reg = myRegistrations[camp.id];
                return (
                  <div
                    key={camp.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span>{camp.eventDate || 'ตามกำหนดการ'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {camp.pricingType === 'free' ? 'ฟรี' : `฿${camp.feeAmount}`}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        {camp.title}
                      </h3>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs space-y-1">
                      <p className="font-medium text-slate-800 dark:text-slate-100">
                        สถานะ: {renderRegStatusText(reg)}
                      </p>
                      {reg.matchedBankTxId && (
                        <p className="font-mono text-slate-500">
                          รหัสอ้างอิงธนาคาร: {reg.matchedBankTxId}
                        </p>
                      )}
                      {reg.slipUploadedAt && (
                        <p className="text-teal-700 dark:text-teal-400">
                          แนบสลิปหลักฐานแล้ว ({reg.slipFileName || 'slip.jpg'})
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => openCheckout(camp)}
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-medium hover:bg-blue-700"
                      >
                        เปิดรายละเอียด / บัตรเข้าร่วม
                      </button>

                      {camp.pricingType === 'paid' && (
                        <label className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer inline-flex items-center gap-1.5">
                          <Upload className="w-3.5 h-3.5" />
                          {reg.slipDataUrl ? 'อัปโหลดสลิปใหม่' : 'อัปโหลดสลิปหลักฐาน'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void handleUploadSlip(camp.id, f);
                            }}
                          />
                        </label>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Active Campaigns Grid */}
      {(activeFilter === 'all' || activeFilter === 'campaigns') && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
              โครงการและกิจกรรมที่เปิดรับสมัคร
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {campaigns.length} กิจกรรม
            </span>
          </div>

          {campaigns.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500">
              ยังไม่มีกิจกรรมที่เผยแพร่ในขณะนี้
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {campaigns.map((camp) => {
                const reg = myRegistrations[camp.id];
                const totalTaken = (camp.confirmedCount || 0) + (camp.activeHoldCount || 0);
                const remaining =
                  camp.capacityMode === 'limited'
                    ? Math.max(0, camp.maxParticipants - totalTaken)
                    : null;
                const isFull = camp.capacityMode === 'limited' && remaining === 0;

                return (
                  <article
                    key={camp.id}
                    className="flex flex-col justify-between bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden"
                  >
                    <div>
                      <div className="aspect-[16/9] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <img
                          src={camp.coverImage || HERO_CIVIC_IMG}
                          alt={camp.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-5 sm:p-6 space-y-3">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span>{camp.category || 'กิจกรรมภาคพลเมือง'}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-slate-700 dark:text-slate-200 tabular-nums">
                            {camp.pricingType === 'free'
                              ? 'สมัครฟรีไม่มีค่าใช้จ่าย'
                              : `ค่าดำเนินการ ฿${camp.feeAmount.toLocaleString()}`}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {camp.capacityMode === 'unlimited'
                              ? `ผู้สมัคร ${camp.confirmedCount || 0} คน (ไม่จำกัดจำนวน)`
                              : `เหลือ ${remaining} / ${camp.maxParticipants} ที่นั่ง`}
                          </span>
                        </div>

                        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                          {camp.title}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {camp.summary}
                        </p>

                        <div className="pt-1 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                          {camp.eventDate && (
                            <div className="flex items-center gap-2">
                              <Calendar className="w-3.5 h-3.5 shrink-0" />
                              <span>{camp.eventDate}</span>
                            </div>
                          )}
                          {camp.location && (
                            <div className="flex items-center gap-2">
                              <MapPin className="w-3.5 h-3.5 shrink-0" />
                              <span>{camp.location}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-3 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 dark:border-slate-800">
                      {reg ? (
                        <span className="text-xs font-medium text-teal-700 dark:text-teal-400">
                          {renderRegStatusText(reg)}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500">
                          {isFull ? 'ที่นั่งเต็มแล้ว' : 'เปิดรับลงทะเบียน'}
                        </span>
                      )}

                      <div className="flex items-center gap-2 ml-auto">
                        <button
                          type="button"
                          onClick={() => void openAddCampaignToCalendar(camp)}
                          title="เพิ่มกิจกรรมนี้ลง Google Calendar"
                          className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <CalendarPlus className="w-3.5 h-3.5 text-blue-600" />
                          เพิ่มลงปฏิทิน
                        </button>
                        <button
                          type="button"
                          disabled={!reg && isFull}
                          onClick={() => void openCheckout(camp)}
                          className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                            reg
                              ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90'
                              : isFull
                              ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                              : 'bg-blue-600 text-white hover:bg-blue-700'
                          }`}
                        >
                          {reg ? 'ดูสถานะ / แนบสลิป' : 'สมัครเข้าร่วมกิจกรรม'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* News & Post-Project Recap Section */}
      {(activeFilter === 'all' || activeFilter === 'news') && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
              ข่าวสารประชาสัมพันธ์และสรุปผลหลังจบโครงการ
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {articles.length} บทความ
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {(activeFilter === 'news' ? articles : secondaryArticles).map((art) => (
              <article
                key={art.id}
                onClick={() => setSelectedArticle(art)}
                className="cursor-pointer group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col sm:flex-row"
              >
                <div className="sm:w-44 h-44 sm:h-auto shrink-0 bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <img
                    src={art.coverImage || HERO_CIVIC_IMG}
                    alt={art.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                  />
                </div>
                <div className="p-5 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        {art.articleType === 'project_recap'
                          ? 'สรุปผลโครงการ (จาก Web 2)'
                          : 'ข่าวสาร'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{art.category}</span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 transition-colors">
                      {art.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                      {art.excerpt}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-blue-600 inline-flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5" />
                    อ่านต่อ
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Article Reader Modal */}
      {selectedArticle && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full sm:max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="relative h-52 sm:h-64 bg-slate-200 dark:bg-slate-800 shrink-0">
              <img
                src={selectedArticle.coverImage || HERO_CIVIC_IMG}
                alt={selectedArticle.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                aria-label="ปิดบทความ"
                className="absolute top-3 right-3 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-slate-900/70 text-white hover:bg-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>
                  {selectedArticle.articleType === 'project_recap'
                    ? 'ข่าวสรุปผลโครงการ'
                    : 'ข่าวประชาสัมพันธ์'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{selectedArticle.category}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedArticle.authorName}</span>
              </div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 leading-snug">
                {selectedArticle.title}
              </h2>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300 leading-relaxed">
                {selectedArticle.excerpt}
              </p>
              <div className="border-t border-slate-200 dark:border-slate-800 pt-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line max-w-prose">
                {selectedArticle.content}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Registration & 10-Min QR Payment Sheet */}
      {checkoutCampaign && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full sm:max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl p-6 space-y-5 max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">
                  {checkoutCampaign.pricingType === 'free'
                    ? 'ลงทะเบียนเข้าร่วมฟรี'
                    : `ค่าดำเนินการ ฿${checkoutCampaign.feeAmount.toLocaleString()}`}
                </p>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  {checkoutCampaign.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutCampaign(null)}
                aria-label="ปิดหน้าต่างสมัคร"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!currentUser ? (
              <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-center space-y-3">
                <p className="text-sm text-slate-700 dark:text-slate-200">
                  กรุณาเข้าสู่ระบบด้วย Email, Google หรือ LINE ก่อนสมัครเข้าร่วมกิจกรรม
                </p>
                <button
                  type="button"
                  onClick={onRequireAuth}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
                >
                  เข้าสู่ระบบทันที
                </button>
              </div>
            ) : currentCheckoutReg ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-500">สถานะปัจจุบัน</span>
                    <span className="text-xs font-semibold text-blue-600">
                      {renderRegStatusText(currentCheckoutReg)}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    ผู้สมัคร: {currentCheckoutReg.fullName}
                  </p>
                  {currentCheckoutReg.matchedBankTxId && (
                    <p className="text-xs font-mono text-teal-700 dark:text-teal-400">
                      Bank Ref: {currentCheckoutReg.matchedBankTxId}
                    </p>
                  )}
                </div>

                {currentCheckoutReg.paymentStatus === 'awaiting_qr' && (
                  <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/60 dark:bg-amber-950/30 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 text-xs font-medium">
                        <Clock className="w-4 h-4" />
                        <span>เวลาที่เหลือสำหรับการโอน (Webhook 10 นาที)</span>
                      </div>
                      <span className="font-mono-tabular text-base font-bold text-amber-900 dark:text-amber-200">
                        {formatCountdown(countdownSec)}
                      </span>
                    </div>

                    {qrState?.qrDataUrl && (
                      <div className="flex flex-col items-center gap-3 bg-white p-4 rounded-xl border border-slate-200">
                        <img
                          src={qrState.qrDataUrl}
                          alt="PromptPay QR Code"
                          className="w-48 h-48 object-contain"
                        />
                        <div className="text-center space-y-0.5">
                          <p className="text-xs text-slate-500">ยอดโอนเฉพาะเพื่อจับคู่อัตโนมัติ</p>
                          <p className="text-xl font-bold font-mono-tabular text-slate-900">
                            ฿{(currentCheckoutReg.matchAmount || qrState.matchAmount).toFixed(2)}
                          </p>
                        </div>
                        <a
                          href={qrState.qrDataUrl}
                          download={`promptpay-${checkoutCampaign.id}.png`}
                          className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
                        >
                          <Download className="w-3.5 h-3.5" />
                          บันทึกภาพ QR Code
                        </a>
                      </div>
                    )}

                    <div className="space-y-2">
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        เมื่อโอนตามยอดด้านบนภายใน 10 นาที อีเมลแจ้งเตือนจากธนาคารจะส่งเข้า Webhook
                        และยืนยันสิทธิ์ให้อัตโนมัติทันทีโดยไม่ต้องรอคนอนุมัติ
                      </p>
                      <button
                        type="button"
                        disabled={webhookBusy}
                        onClick={() =>
                          void handleTriggerBankEmailWebhook(
                            currentCheckoutReg.matchAmount ||
                              qrState?.matchAmount ||
                              checkoutCampaign.feeAmount
                          )
                        }
                        className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 disabled:opacity-60"
                      >
                        {webhookBusy
                          ? 'กำลังจับคู่ Webhook...'
                          : 'จำลองรับอีเมลแจ้งเงินเข้าจากธนาคาร (ทดสอบ Webhook 10 นาที)'}
                      </button>
                    </div>
                  </div>
                )}

                {currentCheckoutReg.status === 'confirmed' && (
                  <div className="p-4 rounded-xl border border-teal-200 dark:border-teal-900 bg-teal-50/70 dark:bg-teal-950/30 space-y-3">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="w-6 h-6 text-teal-600 shrink-0" />
                      <div className="text-xs space-y-0.5">
                        <p className="font-semibold text-teal-900 dark:text-teal-200">
                          ยืนยันสิทธิ์เข้าร่วมกิจกรรมเรียบร้อยแล้ว
                        </p>
                        <p className="text-teal-700 dark:text-teal-300">
                          รหัสผู้เข้าร่วม:{' '}
                          <span className="font-mono">
                            {currentCheckoutReg.uid.slice(0, 8).toUpperCase()}
                          </span>
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void openAddCampaignToCalendar(checkoutCampaign)}
                      className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-teal-300 dark:border-teal-800 text-xs font-medium text-teal-800 dark:text-teal-200 hover:bg-teal-50 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1.5"
                    >
                      <CalendarPlus className="w-4 h-4 text-blue-600" />
                      เพิ่มกิจกรรมนี้ลง Google Calendar ของฉัน
                    </button>
                  </div>
                )}

                {checkoutCampaign.pricingType === 'paid' && (
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        หลักฐานสลิปการโอนเงิน (อัปโหลดภายหลังได้)
                      </span>
                      {currentCheckoutReg.slipDataUrl && (
                        <span className="text-xs text-teal-600 font-medium">แนบแล้ว</span>
                      )}
                    </div>

                    {currentCheckoutReg.slipDataUrl && (
                      <img
                        src={currentCheckoutReg.slipDataUrl}
                        alt="Payment slip preview"
                        className="max-h-44 rounded-lg border border-slate-200 object-contain"
                      />
                    )}

                    <label className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer flex items-center justify-center gap-2">
                      <Receipt className="w-4 h-4" />
                      {slipBusy
                        ? 'กำลังอัปโหลด...'
                        : currentCheckoutReg.slipDataUrl
                        ? 'เปลี่ยนไฟล์สลิปหลักฐาน'
                        : 'อัปโหลดสลิปหลักฐานการโอน'}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={slipBusy}
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleUploadSlip(checkoutCampaign.id, f);
                        }}
                      />
                    </label>
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      ชื่อ-นามสกุลผู้เข้าร่วม
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      เบอร์โทรติดต่อ
                    </label>
                    <input
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="08X-XXX-XXXX"
                      className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    อีเมลติดต่อ
                  </label>
                  <input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>

                {checkoutCampaign.pricingType === 'paid' && (
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      เลือกช่องทางการชำระเงิน
                    </label>
                    <div className="grid grid-cols-1 gap-2">
                      <button
                        type="button"
                        onClick={() => setPayChannel('qr_webhook')}
                        className={`p-3 rounded-xl border text-left transition-colors ${
                          payChannel === 'qr_webhook'
                            ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                            : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                          <QrCode className="w-4 h-4 text-blue-600" />
                          สแกน QR Code (ยืนยันอัตโนมัติใน 10 นาที)
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          ยืนยันจากอีเมลธนาคารอัตโนมัติ ไม่ต้องรอทีมงานอนุมัติ และแนบสลิปทีหลังได้
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPayChannel('cash')}
                        className={`p-3 rounded-xl border text-left transition-colors ${
                          payChannel === 'cash'
                            ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                            : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                          <Users className="w-4 h-4 text-amber-600" />
                          ชำระเงินสดกับทีมงาน (รออนุมัติ)
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPayChannel('proxy_transfer')}
                        className={`p-3 rounded-xl border text-left transition-colors ${
                          payChannel === 'proxy_transfer'
                            ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                            : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                          <Ticket className="w-4 h-4 text-amber-600" />
                          ฝากผู้อื่นโอนชำระแทน (แนบสลิปให้ทีมงานอนุมัติ)
                        </div>
                      </button>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    หมายเหตุถึงทีมงาน (ถ้ามี)
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="เช่น ชื่อผู้ฝากโอน หรืออาหารที่แพ้"
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>

                {checkoutError && (
                  <p className="text-xs text-red-600 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg p-2.5">
                    {checkoutError}
                  </p>
                )}
                {checkoutSuccess && (
                  <p className="text-xs text-teal-700 bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-900 rounded-lg p-2.5">
                    {checkoutSuccess}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-60 transition-colors"
                >
                  {submitting
                    ? 'กำลังบันทึก...'
                    : checkoutCampaign.pricingType === 'free'
                    ? 'ยืนยันสมัครเข้าร่วมฟรี'
                    : payChannel === 'qr_webhook'
                    ? 'สร้าง QR Code ชำระเงิน (จับเวลา 10 นาที)'
                    : 'ส่งคำขอลงทะเบียนให้ทีมงานตรวจสอบ'}
                </button>
              </form>
            )}

            {checkoutError && currentCheckoutReg && (
              <p className="text-xs text-red-600 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg p-2.5">
                {checkoutError}
              </p>
            )}
            {checkoutSuccess && currentCheckoutReg && (
              <p className="text-xs text-teal-700 bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-900 rounded-lg p-2.5">
                {checkoutSuccess}
              </p>
            )}
          </div>
        </div>
      )}
      {/* Add Campaign to Google Calendar Preview & Confirmation Modal */}
      {pendingCalendarCampaign && (
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full sm:max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <CalendarPlus className="w-5 h-5 text-blue-600 shrink-0" />
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    เพิ่มกิจกรรมลง Google Calendar
                  </h3>
                  <p className="text-xs text-slate-500">
                    ตรวจสอบวันเวลาและรายละเอียดก่อนบันทึกลงปฏิทินของคุณ
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingCalendarCampaign(null)}
                aria-label="ปิดหน้าต่างเพิ่มลงปฏิทิน"
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!workspaceConnected ? (
              <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-center space-y-4">
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  เชื่อมต่อบัญชี Google เพื่อเพิ่มกิจกรรม{' '}
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    "{pendingCalendarCampaign.title}"
                  </span>{' '}
                  ลงใน Google Calendar ของคุณได้โดยตรง
                </p>
                <div className="flex justify-center">
                  <GoogleWorkspaceSignInButton
                    busy={workspaceConnecting}
                    onClick={() => void handleConnectCalendarInModal()}
                  />
                </div>
                {calError && <p className="text-xs text-red-600">{calError}</p>}
              </div>
            ) : (
              <form onSubmit={handleConfirmAddCampaignToCalendar} className="space-y-3.5">
                {portalCalendars.length > 0 && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      บันทึกไปยังปฏิทิน
                    </label>
                    <select
                      value={calTargetId}
                      onChange={(e) => setCalTargetId(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                    >
                      {portalCalendars.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.summary}
                          {c.primary ? ' (หลัก)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    ชื่อนัดหมาย
                  </label>
                  <input
                    type="text"
                    required
                    value={calDraftTitle}
                    onChange={(e) => setCalDraftTitle(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      เวลาเริ่ม (เวลาไทย)
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={calDraftStart}
                      onChange={(e) => setCalDraftStart(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      เวลาสิ้นสุด (เวลาไทย)
                    </label>
                    <input
                      type="datetime-local"
                      required
                      value={calDraftEnd}
                      onChange={(e) => setCalDraftEnd(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    สถานที่จัดกิจกรรม
                  </label>
                  <input
                    type="text"
                    value={calDraftLocation}
                    onChange={(e) => setCalDraftLocation(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    รายละเอียด
                  </label>
                  <textarea
                    rows={2}
                    value={calDraftNotes}
                    onChange={(e) => setCalDraftNotes(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>

                {calError && (
                  <p className="text-xs text-red-600 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg p-2.5">
                    {calError}
                  </p>
                )}

                {calSuccessMsg && (
                  <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-900 text-xs text-teal-800 dark:text-teal-200 flex items-center justify-between gap-2">
                    <span>{calSuccessMsg}</span>
                    {calSuccessLink && (
                      <a
                        href={calSuccessLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-teal-300 font-medium inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <ExternalLink className="w-3 h-3" />
                        เปิดดู
                      </a>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setPendingCalendarCampaign(null)}
                    className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium"
                  >
                    ปิด
                  </button>
                  <button
                    type="submit"
                    disabled={calSaving}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 disabled:opacity-60"
                  >
                    {calSaving ? 'กำลังบันทึก...' : 'ยืนยันเพิ่มลง Google Calendar'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
