/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { LogIn, LogOut, Moon, Sun } from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HubApp } from './components/HubApp';
import { PortalApp } from './components/PortalApp';
import { VaultApp } from './components/VaultApp';
import { getSupabaseClient, getSupabaseConfigStatus } from './lib/supabase';
import {
  STARTER_ARTICLES,
  STARTER_CAMPAIGNS,
  STARTER_PROJECTS,
  STARTER_TASKS,
  STARTER_THREADS,
  STARTER_VAULT_FOLDERS,
  STARTER_VAULT_ITEMS,
} from './lib/seedData';
import type { AppKey, AuthProviderType, OrgRoleType, UserPublic } from './types';

const ADMIN_EMAIL = 'suntisuk.changemaker@gmail.com';

async function bootstrapStarterDataIfNeeded(supabase: SupabaseClient, uid: string) {
  const { data: projCheck } = await supabase.from('projects').select('id').limit(1);
  if (!projCheck || projCheck.length === 0) {
    await supabase.from('projects').upsert(
      STARTER_PROJECTS.map((p) => ({
        id: p.id,
        title: p.title,
        description: p.description || null,
        category: p.category,
        status: p.status,
        owner_id: uid,
        created_at: p.createdAt,
        updated_at: p.updatedAt,
      })),
      { onConflict: 'id', ignoreDuplicates: true }
    );

    await supabase.from('project_members').upsert(
      STARTER_PROJECTS.map((p) => ({
        project_id: p.id,
        uid,
        role: 'owner',
        added_at: new Date().toISOString(),
      })),
      { onConflict: 'project_id,uid', ignoreDuplicates: true }
    );

    await supabase.from('project_tasks').upsert(
      STARTER_TASKS.map((t) => ({
        id: t.id,
        project_id: t.projectId,
        title: t.title,
        description: t.description || null,
        status: t.status,
        priority: t.priority,
        assignee_name: t.assigneeName || null,
        due_date: t.dueDate || null,
        created_by: uid,
        created_at: t.createdAt,
        updated_at: t.updatedAt,
      })),
      { onConflict: 'id', ignoreDuplicates: true }
    );

    await supabase.from('threads').upsert(
      STARTER_THREADS.map((th) => ({
        id: th.id,
        project_id: th.projectId,
        title: th.title,
        body: th.body,
        category: th.category,
        linked_task_id: th.linkedTaskId || null,
        author_id: uid,
        author_name: th.authorName,
        reply_count: th.replyCount,
        pinned: Boolean(th.pinned),
        created_at: th.createdAt,
        updated_at: th.updatedAt,
      })),
      { onConflict: 'id', ignoreDuplicates: true }
    );
  }

  const { data: campCheck } = await supabase.from('campaigns').select('id').limit(1);
  if (!campCheck || campCheck.length === 0) {
    await supabase.from('campaigns').upsert(
      STARTER_CAMPAIGNS.map((c) => ({
        id: c.id,
        source_project_id: c.sourceProjectId,
        title: c.title,
        summary: c.summary,
        content: c.content || null,
        cover_image: c.coverImage || null,
        category: c.category || null,
        event_date: c.eventDate || null,
        location: c.location || null,
        pricing_type: c.pricingType,
        fee_amount: c.feeAmount,
        prompt_pay_id: c.promptPayId || null,
        capacity_mode: c.capacityMode,
        max_participants: c.maxParticipants,
        confirmed_count: c.confirmedCount,
        active_hold_count: c.activeHoldCount,
        status: c.status,
        created_by: uid,
        created_at: c.createdAt,
        updated_at: c.updatedAt,
      })),
      { onConflict: 'id', ignoreDuplicates: true }
    );
  }

  const { data: artCheck } = await supabase.from('articles').select('id').limit(1);
  if (!artCheck || artCheck.length === 0) {
    await supabase.from('articles').upsert(
      STARTER_ARTICLES.map((a) => ({
        id: a.id,
        source_project_id: a.sourceProjectId || null,
        article_type: a.articleType,
        title: a.title,
        excerpt: a.excerpt,
        content: a.content,
        cover_image: a.coverImage || null,
        category: a.category,
        author_id: uid,
        author_name: a.authorName,
        published: a.published,
        created_at: a.createdAt,
        updated_at: a.updatedAt,
      })),
      { onConflict: 'id', ignoreDuplicates: true }
    );
  }

  const { data: vaultCheck } = await supabase
    .from('vault_folders')
    .select('id')
    .eq('scope', 'team')
    .limit(1);
  if (!vaultCheck || vaultCheck.length === 0) {
    await supabase.from('vault_folders').upsert(
      STARTER_VAULT_FOLDERS.map((vf) => ({
        id: vf.id,
        name: vf.name,
        scope: vf.scope,
        owner_id: uid,
        description: vf.description || null,
        created_at: vf.createdAt,
      })),
      { onConflict: 'id', ignoreDuplicates: true }
    );

    await supabase.from('vault_items').upsert(
      STARTER_VAULT_ITEMS.map((vi) => ({
        id: vi.id,
        folder_id: vi.folderId,
        scope: vi.scope,
        title: vi.title,
        username: vi.username,
        url: vi.url || null,
        notes: vi.notes || null,
        encrypted_password: vi.encryptedPassword,
        totp_secret: vi.totpSecret || null,
        owner_id: uid,
        password_strength: vi.passwordStrength || 'strong',
        created_at: vi.createdAt,
        updated_at: vi.updatedAt,
      })),
      { onConflict: 'id', ignoreDuplicates: true }
    );
  }
}

function detectAuthProvider(user: User): AuthProviderType {
  const metaProvider = user.user_metadata?.provider;
  if (metaProvider === 'line') return 'line';
  const appProvider = user.app_metadata?.provider;
  if (appProvider === 'google') return 'google';
  return 'email';
}

function resolveAppFromLocation(): AppKey {
  if (typeof window === 'undefined') return 'portal';
  const hostname = window.location.hostname.toLowerCase();
  const pathname = window.location.pathname.toLowerCase();

  // Subdomain routing: hub.* -> Web 2, vault.* -> Web 3
  if (hostname.startsWith('hub.')) return 'hub';
  if (hostname.startsWith('vault.')) return 'vault';

  // Path routing: /hub -> Web 2, /vault -> Web 3, / -> Web 1
  if (pathname === '/hub' || pathname.startsWith('/hub/')) return 'hub';
  if (pathname === '/vault' || pathname.startsWith('/vault/')) return 'vault';

  return 'portal';
}

function isSubdomainRouted(): boolean {
  if (typeof window === 'undefined') return false;
  const hostname = window.location.hostname.toLowerCase();
  return hostname.startsWith('hub.') || hostname.startsWith('vault.');
}

export default function App() {
  const [activeApp, setActiveApp] = useState<AppKey>(() => resolveAppFromLocation());
  const [darkMode, setDarkMode] = useState(false);
  const [supabaseConfigured, setSupabaseConfigured] = useState(true);
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserPublic | null>(null);
  const [userEmail, setUserEmail] = useState('');
  const [emailVerified, setEmailVerified] = useState(false);
  const [userRole, setUserRole] = useState<OrgRoleType>('public');
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    const syncFromLocation = () => setActiveApp(resolveAppFromLocation());
    window.addEventListener('popstate', syncFromLocation);
    return () => window.removeEventListener('popstate', syncFromLocation);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    let active = true;
    let subscription: { unsubscribe: () => void } | null = null;

    const syncUser = async (supabase: SupabaseClient, sbUser: User | null) => {
      if (!active) return;
      if (!sbUser) {
        setCurrentUser(null);
        setUserEmail('');
        setEmailVerified(false);
        setUserRole('public');
        setAuthReady(true);
        return;
      }

      // If this window was opened as an OAuth popup returning from Google/Supabase, notify & close
      if (
        typeof window !== 'undefined' &&
        window.opener &&
        (window.location.hash.includes('access_token=') || window.location.search.includes('code='))
      ) {
        try {
          window.opener.postMessage({ type: 'SUPABASE_OAUTH_COMPLETE' }, window.location.origin);
        } catch {
          // Ignore cross-origin postMessage restrictions
        }
        window.close();
      }

      const now = new Date().toISOString();
      const provider = detectAuthProvider(sbUser);
      const displayName = (
        sbUser.user_metadata?.full_name ||
        sbUser.user_metadata?.name ||
        sbUser.email?.split('@')[0] ||
        'สมาชิก CivicHub'
      ).slice(0, 100);
      const safeEmail = sbUser.email ? sbUser.email.slice(0, 160) : '';
      const rawPhoto = sbUser.user_metadata?.avatar_url || sbUser.user_metadata?.picture;
      const safePhoto =
        typeof rawPhoto === 'string' && rawPhoto.length <= 500 ? rawPhoto : undefined;
      const isVerified = Boolean(sbUser.email_confirmed_at || provider === 'line');

      const publicProfile: UserPublic = {
        uid: sbUser.id,
        displayName,
        ...(safePhoto ? { photoURL: safePhoto } : {}),
        authProvider: provider,
        updatedAt: now,
      };

      setCurrentUser(publicProfile);
      setUserEmail(safeEmail);
      setEmailVerified(isVerified);

      try {
        if (isVerified) {
          await supabase.from('users_public').upsert({
            uid: sbUser.id,
            display_name: displayName,
            photo_url: safePhoto || null,
            auth_provider: provider,
            updated_at: now,
          });

          await supabase.from('users_private').upsert({
            uid: sbUser.id,
            email: safeEmail || null,
            line_user_id: sbUser.user_metadata?.line_user_id || null,
            updated_at: now,
          });

          const isBootstrappedAdmin =
            safeEmail.toLowerCase() === ADMIN_EMAIL && Boolean(sbUser.email_confirmed_at);

          const { data: roleRow } = await supabase
            .from('org_roles')
            .select('role')
            .eq('uid', sbUser.id)
            .maybeSingle();

          if (isBootstrappedAdmin) {
            await supabase.from('org_roles').upsert({
              uid: sbUser.id,
              role: 'admin',
              display_name: displayName,
              email: safeEmail,
              updated_at: now,
            });
            setUserRole('admin');
            await bootstrapStarterDataIfNeeded(supabase, sbUser.id);
          } else if (roleRow?.role) {
            setUserRole(roleRow.role as OrgRoleType);
          } else {
            await supabase.from('org_roles').upsert({
              uid: sbUser.id,
              role: 'public',
              display_name: displayName,
              email: safeEmail,
              updated_at: now,
            });
            setUserRole('public');
          }
        }
      } catch (err) {
        console.error('Auth profile sync note:', err);
      } finally {
        if (active) setAuthReady(true);
      }
    };

    const init = async () => {
      const cfg = await getSupabaseConfigStatus();
      if (!active) return;
      setSupabaseConfigured(cfg.configured);

      const supabase = await getSupabaseClient();
      if (!active) return;

      if (!supabase) {
        setAuthReady(true);
        return;
      }

      const { data: sessionData } = await supabase.auth.getSession();
      await syncUser(supabase, sessionData.session?.user || null);

      const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
        void syncUser(supabase, session?.user || null);
      });
      subscription = listener.subscription;
    };

    void init();

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    const supabase = await getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
  };

  const handleBrandClick = () => {
    if (!isSubdomainRouted() && window.location.pathname !== '/') {
      window.history.pushState(null, '', '/');
      setActiveApp('portal');
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 h-12 md:h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
            {/* Brand Wordmark */}
            <button
              type="button"
              onClick={handleBrandClick}
              className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
            >
              CivicHub
            </button>

            {/* Zone 3: 1 Primary Account Action (+ compact theme switch) */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                aria-label="สลับโหมดสี"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {!authReady ? (
                <span className="text-xs text-slate-400 whitespace-nowrap">กำลังตรวจสอบ...</span>
              ) : currentUser ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <span className="max-w-[110px] truncate">{currentUser.displayName}</span>
                  <span className="text-slate-400">·</span>
                  <span className="text-blue-600">{userRole}</span>
                  <LogOut className="w-3.5 h-3.5 ml-0.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  เข้าสู่ระบบ
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Active App Viewport */}
        <main className="flex-1">
          {activeApp === 'portal' && (
            <PortalApp
              currentUser={currentUser}
              userEmail={userEmail}
              emailVerified={emailVerified}
              supabaseConfigured={supabaseConfigured}
              onRequireAuth={() => setAuthModalOpen(true)}
            />
          )}
          {activeApp === 'hub' && (
            <HubApp
              currentUser={currentUser}
              userRole={userRole}
              userEmail={userEmail}
              supabaseConfigured={supabaseConfigured}
              onRequireAuth={() => setAuthModalOpen(true)}
            />
          )}
          {activeApp === 'vault' && (
            <VaultApp
              currentUser={currentUser}
              userRole={userRole}
              supabaseConfigured={supabaseConfigured}
              onRequireAuth={() => setAuthModalOpen(true)}
            />
          )}
        </main>

        <AuthModal
          open={authModalOpen}
          supabaseConfigured={supabaseConfigured}
          onClose={() => setAuthModalOpen(false)}
        />
      </div>
    </ErrorBoundary>
  );
}
