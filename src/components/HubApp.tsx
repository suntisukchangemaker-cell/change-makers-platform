import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  Database,
  Download,
  FilePlus2,
  HardDrive,
  Kanban,
  List,
  Megaphone,
  MessageSquare,
  Plus,
  Receipt,
  Send,
  Shield,
  Trash2,
  Upload,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  mapArticleFromRow,
  mapCampaignFromRow,
  mapCommentFromRow,
  mapOrgRoleFromRow,
  mapProjectFromRow,
  mapRegistrationFromRow,
  mapTaskFromRow,
  mapThreadFromRow,
} from '../lib/dbMappers';
import { compressSlipToDataUrl } from '../lib/imageUtils';
import { CalendarWorkspace } from './CalendarWorkspace';
import { DriveWorkspace } from './DriveWorkspace';
import {
  CLIMATE_RECAP_IMG,
  DIGITAL_RIGHTS_IMG,
  HERO_CIVIC_IMG,
  STARTER_CAMPAIGNS,
  STARTER_TASKS,
  URBAN_FOREST_IMG,
} from '../lib/seedData';
import { getSupabaseClient } from '../lib/supabase';
import type {
  Article,
  Campaign,
  CampaignRegistration,
  DiscussionThread,
  OrgRoleDoc,
  OrgRoleType,
  Project,
  ProjectTask,
  ThreadComment,
  UserPublic,
} from '../types';

interface HubAppProps {
  currentUser: UserPublic | null;
  userRole: OrgRoleType;
  userEmail: string;
  supabaseConfigured: boolean;
  onRequireAuth: () => void;
}

type HubTab = 'tasks' | 'threads' | 'cms' | 'registrations' | 'drive' | 'calendar' | 'roles';

export const HubApp: React.FC<HubAppProps> = ({
  currentUser,
  userRole,
  userEmail,
  supabaseConfigured,
  onRequireAuth,
}) => {
  const isStaff = userRole === 'member' || userRole === 'lead' || userRole === 'admin';
  const isAdmin = userRole === 'admin';

  const [activeTab, setActiveTab] = useState<HubTab>('tasks');
  const [guestWorkspaceTab, setGuestWorkspaceTab] = useState<'drive' | 'calendar'>('drive');
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [tasks, setTasks] = useState<ProjectTask[]>([]);
  const [threads, setThreads] = useState<DiscussionThread[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [orgRoles, setOrgRoles] = useState<OrgRoleDoc[]>([]);
  const [hubError, setHubError] = useState('');

  // Tasks UI
  const [taskViewMode, setTaskViewMode] = useState<'board' | 'list'>('board');
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjTitle, setNewProjTitle] = useState('');
  const [newProjCategory, setNewProjCategory] = useState('สิ่งแวดล้อมเมือง');
  const [newProjDesc, setNewProjDesc] = useState('');

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<ProjectTask['priority']>('medium');
  const [newTaskAssignee, setNewTaskAssignee] = useState('');
  const [newTaskDue, setNewTaskDue] = useState('');

  // Threads UI
  const [selectedThread, setSelectedThread] = useState<DiscussionThread | null>(null);
  const [threadComments, setThreadComments] = useState<ThreadComment[]>([]);
  const [newThreadTitle, setNewThreadTitle] = useState('');
  const [newThreadCategory, setNewThreadCategory] = useState('วางแผนแคมเปญ');
  const [newThreadBody, setNewThreadBody] = useState('');
  const [newThreadLinkedTask, setNewThreadLinkedTask] = useState('');
  const [newCommentBody, setNewCommentBody] = useState('');

  // Web 1 CMS UI
  const [cmsMode, setCmsMode] = useState<'campaign' | 'recap'>('campaign');
  const [campTitle, setCampTitle] = useState('');
  const [campSummary, setCampSummary] = useState('');
  const [campContent, setCampContent] = useState('');
  const [campDate, setCampDate] = useState('');
  const [campLocation, setCampLocation] = useState('');
  const [campPricing, setCampPricing] = useState<'free' | 'paid'>('free');
  const [campFee, setCampFee] = useState(150);
  const [campPromptPay, setCampPromptPay] = useState('0891234567');
  const [campCapMode, setCampCapMode] = useState<'unlimited' | 'limited'>('unlimited');
  const [campMaxPax, setCampMaxPax] = useState(50);
  const [campCover, setCampCover] = useState(URBAN_FOREST_IMG);
  const [campStatus, setCampStatus] = useState<Campaign['status']>('published');
  const [cmsNotice, setCmsNotice] = useState('');

  const [recapTitle, setRecapTitle] = useState('');
  const [recapExcerpt, setRecapExcerpt] = useState('');
  const [recapContent, setRecapContent] = useState('');
  const [recapCategory, setRecapCategory] = useState('สรุปผลโครงการ');
  const [recapCover, setRecapCover] = useState(CLIMATE_RECAP_IMG);

  // Registrations & Back Office Desk
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('');
  const [registrations, setRegistrations] = useState<CampaignRegistration[]>([]);
  const [regFilter, setRegFilter] = useState<
    'all' | 'pending_approval' | 'verified_auto' | 'awaiting_qr' | 'no_slip'
  >('all');
  const [previewSlipUrl, setPreviewSlipUrl] = useState<string | null>(null);
  const [deskNotice, setDeskNotice] = useState('');

  const loadCoreData = useCallback(async () => {
    if (!currentUser || !isStaff) return;
    const supabase = await getSupabaseClient();
    if (!supabase) return;

    const [projRes, campRes, artRes, rolesRes] = await Promise.all([
      supabase.from('projects').select('*').order('created_at', { ascending: false }),
      supabase.from('campaigns').select('*').order('created_at', { ascending: false }),
      supabase.from('articles').select('*').order('created_at', { ascending: false }),
      supabase.from('org_roles').select('*').order('updated_at', { ascending: false }),
    ]);

    if (projRes.data) {
      const list = projRes.data.map(mapProjectFromRow);
      setProjects(list);
      if (list.length > 0) {
        setSelectedProjectId((prev) => prev || list[0].id);
      }
    }
    if (campRes.data) {
      const list = campRes.data.map(mapCampaignFromRow);
      setCampaigns(list);
      if (list.length > 0) {
        setSelectedCampaignId((prev) => prev || list[0].id);
      }
    }
    if (artRes.data) {
      setArticles(artRes.data.map(mapArticleFromRow));
    }
    if (rolesRes.data) {
      setOrgRoles(rolesRes.data.map(mapOrgRoleFromRow));
    }
  }, [currentUser, isStaff]);

  const loadProjectWorkspace = useCallback(async () => {
    if (!currentUser || !isStaff || !selectedProjectId) {
      setTasks([]);
      setThreads([]);
      return;
    }
    const supabase = await getSupabaseClient();
    if (!supabase) return;

    const [taskRes, threadRes] = await Promise.all([
      supabase
        .from('project_tasks')
        .select('*')
        .eq('project_id', selectedProjectId)
        .order('created_at', { ascending: true }),
      supabase
        .from('threads')
        .select('*')
        .eq('project_id', selectedProjectId)
        .order('pinned', { ascending: false })
        .order('updated_at', { ascending: false }),
    ]);

    if (taskRes.data) setTasks(taskRes.data.map(mapTaskFromRow));
    if (threadRes.data) setThreads(threadRes.data.map(mapThreadFromRow));
  }, [currentUser, isStaff, selectedProjectId]);

  const loadThreadComments = useCallback(async () => {
    if (!selectedThread || !isStaff) {
      setThreadComments([]);
      return;
    }
    const supabase = await getSupabaseClient();
    if (!supabase) return;

    const { data } = await supabase
      .from('thread_comments')
      .select('*')
      .eq('thread_id', selectedThread.id)
      .order('created_at', { ascending: true });
    if (data) setThreadComments(data.map(mapCommentFromRow));
  }, [selectedThread, isStaff]);

  const loadRegistrations = useCallback(async () => {
    if (!selectedCampaignId || !isStaff) {
      setRegistrations([]);
      return;
    }
    const supabase = await getSupabaseClient();
    if (!supabase) return;

    const { data } = await supabase
      .from('campaign_registrations')
      .select('*')
      .eq('campaign_id', selectedCampaignId)
      .order('created_at', { ascending: false });
    if (data) setRegistrations(data.map(mapRegistrationFromRow));
  }, [selectedCampaignId, isStaff]);

  useEffect(() => {
    void loadCoreData();
    if (!currentUser || !isStaff || !supabaseConfigured) return;

    let active = true;
    let cleanup: (() => void) | undefined;

    void getSupabaseClient().then((supabase) => {
      if (!supabase || !active) return;
      const channel = supabase
        .channel('hub-core-sync')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, () => {
          void loadCoreData();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'campaigns' }, () => {
          void loadCoreData();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'articles' }, () => {
          void loadCoreData();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'org_roles' }, () => {
          void loadCoreData();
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
  }, [currentUser, isStaff, supabaseConfigured, loadCoreData]);

  useEffect(() => {
    void loadProjectWorkspace();
    if (!currentUser || !isStaff || !selectedProjectId || !supabaseConfigured) return;

    let active = true;
    let cleanup: (() => void) | undefined;

    void getSupabaseClient().then((supabase) => {
      if (!supabase || !active) return;
      const channel = supabase
        .channel(`hub-project-${selectedProjectId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'project_tasks',
            filter: `project_id=eq.${selectedProjectId}`,
          },
          () => {
            void loadProjectWorkspace();
          }
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'threads',
            filter: `project_id=eq.${selectedProjectId}`,
          },
          () => {
            void loadProjectWorkspace();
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
  }, [currentUser, isStaff, selectedProjectId, supabaseConfigured, loadProjectWorkspace]);

  useEffect(() => {
    void loadThreadComments();
    if (!selectedThread || !isStaff || !supabaseConfigured) return;

    let active = true;
    let cleanup: (() => void) | undefined;

    void getSupabaseClient().then((supabase) => {
      if (!supabase || !active) return;
      const channel = supabase
        .channel(`hub-comments-${selectedThread.id}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'thread_comments',
            filter: `thread_id=eq.${selectedThread.id}`,
          },
          () => {
            void loadThreadComments();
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
  }, [selectedThread, isStaff, supabaseConfigured, loadThreadComments]);

  useEffect(() => {
    void loadRegistrations();
    if (!selectedCampaignId || !isStaff || !supabaseConfigured) return;

    let active = true;
    let cleanup: (() => void) | undefined;

    void getSupabaseClient().then((supabase) => {
      if (!supabase || !active) return;
      const channel = supabase
        .channel(`hub-regs-${selectedCampaignId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'campaign_registrations',
            filter: `campaign_id=eq.${selectedCampaignId}`,
          },
          () => {
            void loadRegistrations();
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
  }, [selectedCampaignId, isStaff, supabaseConfigured, loadRegistrations]);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || null,
    [projects, selectedProjectId]
  );

  const selectedCampaign = useMemo(
    () => campaigns.find((c) => c.id === selectedCampaignId) || null,
    [campaigns, selectedCampaignId]
  );

  if (!supabaseConfigured) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-amber-600 font-semibold text-sm">
            <Database className="w-4 h-4" />
            <span>
              บอร์ดงานและ Back Office รอการเชื่อมต่อ Supabase — แต่คุณสามารถใช้งาน Google Drive และ Google Calendar ได้ทันทีด้านล่าง
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            รันสคริปต์ <code className="font-mono">/supabase/schema.sql</code> และเพิ่ม{' '}
            <code className="font-mono">SUPABASE_URL</code>,{' '}
            <code className="font-mono">SUPABASE_ANON_KEY</code>,{' '}
            <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code> เพื่อเปิดใช้งานระบบจัดการโครงการเต็มรูปแบบ
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setGuestWorkspaceTab('drive')}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
              guestWorkspaceTab === 'drive'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5" />
            Google Drive
          </button>
          <button
            type="button"
            onClick={() => setGuestWorkspaceTab('calendar')}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
              guestWorkspaceTab === 'calendar'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            Google Calendar
          </button>
        </div>

        {guestWorkspaceTab === 'drive' ? (
          <DriveWorkspace />
        ) : (
          <CalendarWorkspace
            mode="hub"
            campaigns={STARTER_CAMPAIGNS}
            tasks={STARTER_TASKS}
          />
        )}
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="max-w-3xl mx-auto text-center space-y-4">
          <Shield className="w-10 h-10 text-blue-600 mx-auto" />
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            พื้นที่ทำงานทีมนักกิจกรรมและ Back Office (Web 2)
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            กรุณาเข้าสู่ระบบด้วยบัญชีกลางของคุณเพื่อจัดการโครงการ กระทู้พูดคุย และตรวจรับผู้สมัครจาก Web 1
          </p>
          <button
            type="button"
            onClick={onRequireAuth}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
          >
            เข้าสู่ระบบ
          </button>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-fit mx-auto">
          <button
            type="button"
            onClick={() => setGuestWorkspaceTab('drive')}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
              guestWorkspaceTab === 'drive'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5" />
            Google Drive
          </button>
          <button
            type="button"
            onClick={() => setGuestWorkspaceTab('calendar')}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
              guestWorkspaceTab === 'calendar'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            Google Calendar
          </button>
        </div>

        {guestWorkspaceTab === 'drive' ? (
          <DriveWorkspace />
        ) : (
          <CalendarWorkspace
            mode="hub"
            campaigns={STARTER_CAMPAIGNS}
            tasks={STARTER_TASKS}
          />
        )}
      </div>
    );
  }

  if (!isStaff) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            บัญชีของคุณอยู่ในบทบาทสมาชิกทั่วไป (Public)
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            ระบบ Back Office และบอร์ดงานโครงการสงวนสิทธิ์เฉพาะทีมงานองค์กร (Member / Lead / Admin)
            กรุณาติดต่อผู้ดูแลองค์กร (<span className="font-mono">{userEmail}</span> หรือ Admin)
            เพื่อปรับสิทธิ์ในหน้าจัดการบทบาทกลางของ Web 2
          </p>
        </div>
      </div>
    );
  }

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjTitle.trim()) return;
    const supabase = await getSupabaseClient();
    if (!supabase) return;

    setHubError('');
    const id = `proj_${Date.now()}`;
    const now = new Date().toISOString();
    try {
      const { error } = await supabase.from('projects').insert({
        id,
        title: newProjTitle.trim(),
        category: newProjCategory,
        description: newProjDesc.trim(),
        status: 'active',
        owner_id: currentUser.uid,
        created_at: now,
        updated_at: now,
      });
      if (error) throw error;

      await supabase.from('project_members').insert({
        project_id: id,
        uid: currentUser.uid,
        role: 'owner',
        display_name: currentUser.displayName,
        added_at: now,
      });

      setSelectedProjectId(id);
      setNewProjTitle('');
      setNewProjDesc('');
      setShowNewProject(false);
      await loadCoreData();
    } catch (err) {
      setHubError(err instanceof Error ? err.message : 'สร้างโครงการไม่สำเร็จ');
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId || !newTaskTitle.trim()) return;
    const supabase = await getSupabaseClient();
    if (!supabase) return;

    setHubError('');
    const id = `task_${Date.now()}`;
    const now = new Date().toISOString();
    try {
      const { error } = await supabase.from('project_tasks').insert({
        id,
        project_id: selectedProjectId,
        title: newTaskTitle.trim(),
        status: 'todo',
        priority: newTaskPriority,
        assignee_name: newTaskAssignee.trim() || currentUser.displayName,
        due_date: newTaskDue || null,
        created_by: currentUser.uid,
        created_at: now,
        updated_at: now,
      });
      if (error) throw error;
      setNewTaskTitle('');
      setNewTaskDue('');
      await loadProjectWorkspace();
    } catch (err) {
      setHubError(err instanceof Error ? err.message : 'เพิ่มงานไม่สำเร็จ');
    }
  };

  const handleUpdateTaskStatus = async (task: ProjectTask, status: ProjectTask['status']) => {
    const supabase = await getSupabaseClient();
    if (!supabase) return;
    try {
      const { error } = await supabase
        .from('project_tasks')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', task.id);
      if (error) throw error;
      await loadProjectWorkspace();
    } catch (err) {
      setHubError(err instanceof Error ? err.message : 'อัปเดตสถานะงานไม่สำเร็จ');
    }
  };

  const handleDeleteTask = async (task: ProjectTask) => {
    const supabase = await getSupabaseClient();
    if (!supabase) return;
    try {
      const { error } = await supabase.from('project_tasks').delete().eq('id', task.id);
      if (error) throw error;
      await loadProjectWorkspace();
    } catch (err) {
      setHubError(err instanceof Error ? err.message : 'ลบงานไม่สำเร็จ');
    }
  };

  const handleCreateThread = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId || !newThreadTitle.trim() || !newThreadBody.trim()) return;
    const supabase = await getSupabaseClient();
    if (!supabase) return;

    setHubError('');
    const id = `thread_${Date.now()}`;
    const now = new Date().toISOString();
    try {
      const { error } = await supabase.from('threads').insert({
        id,
        project_id: selectedProjectId,
        title: newThreadTitle.trim(),
        category: newThreadCategory,
        body: newThreadBody.trim(),
        linked_task_id: newThreadLinkedTask || null,
        author_id: currentUser.uid,
        author_name: currentUser.displayName,
        reply_count: 0,
        pinned: false,
        created_at: now,
        updated_at: now,
      });
      if (error) throw error;
      setNewThreadTitle('');
      setNewThreadBody('');
      setNewThreadLinkedTask('');
      await loadProjectWorkspace();
    } catch (err) {
      setHubError(err instanceof Error ? err.message : 'ตั้งกระทู้ไม่สำเร็จ');
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedThread || !newCommentBody.trim()) return;
    const supabase = await getSupabaseClient();
    if (!supabase) return;

    setHubError('');
    const commentId = `cmt_${Date.now()}`;
    try {
      const { error } = await supabase.rpc('add_thread_comment', {
        p_comment_id: commentId,
        p_thread_id: selectedThread.id,
        p_body: newCommentBody.trim(),
        p_author_name: currentUser.displayName,
      });
      if (error) throw error;
      setNewCommentBody('');
      setSelectedThread((prev) =>
        prev ? { ...prev, replyCount: (prev.replyCount || 0) + 1 } : prev
      );
      await Promise.all([loadThreadComments(), loadProjectWorkspace()]);
    } catch (err) {
      setHubError(err instanceof Error ? err.message : 'ส่งความคิดเห็นไม่สำเร็จ');
    }
  };

  const handlePublishCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId || !campTitle.trim() || !campSummary.trim()) return;
    const supabase = await getSupabaseClient();
    if (!supabase) return;

    setHubError('');
    const id = `camp_${Date.now()}`;
    const now = new Date().toISOString();
    try {
      const { error } = await supabase.from('campaigns').insert({
        id,
        source_project_id: selectedProjectId,
        title: campTitle.trim(),
        summary: campSummary.trim(),
        content: campContent.trim(),
        cover_image: campCover,
        category: selectedProject?.category || 'โครงการองค์กร',
        event_date: campDate.trim(),
        location: campLocation.trim(),
        pricing_type: campPricing,
        fee_amount: campPricing === 'paid' ? Number(campFee) || 0 : 0,
        prompt_pay_id: campPricing === 'paid' ? campPromptPay.trim() || '0891234567' : '',
        capacity_mode: campCapMode,
        max_participants: campCapMode === 'limited' ? Number(campMaxPax) || 1 : 0,
        confirmed_count: 0,
        active_hold_count: 0,
        status: campStatus,
        created_by: currentUser.uid,
        created_at: now,
        updated_at: now,
      });
      if (error) throw error;
      setSelectedCampaignId(id);
      setCampTitle('');
      setCampSummary('');
      setCampContent('');
      setCmsNotice('เผยแพร่แคมเปญประชาสัมพันธ์ขึ้น Web 1 เรียบร้อยแล้ว');
      await loadCoreData();
    } catch (err) {
      setHubError(err instanceof Error ? err.message : 'เผยแพร่กิจกรรมไม่สำเร็จ');
    }
  };

  const handlePublishRecap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recapTitle.trim() || !recapExcerpt.trim() || !recapContent.trim()) return;
    const supabase = await getSupabaseClient();
    if (!supabase) return;

    setHubError('');
    const id = `art_${Date.now()}`;
    const now = new Date().toISOString();
    try {
      const { error } = await supabase.from('articles').insert({
        id,
        source_project_id: selectedProjectId || null,
        article_type: 'project_recap',
        title: recapTitle.trim(),
        excerpt: recapExcerpt.trim(),
        content: recapContent.trim(),
        cover_image: recapCover,
        category: recapCategory,
        author_id: currentUser.uid,
        author_name: currentUser.displayName,
        published: true,
        created_at: now,
        updated_at: now,
      });
      if (error) throw error;
      setRecapTitle('');
      setRecapExcerpt('');
      setRecapContent('');
      setCmsNotice('เผยแพร่ข่าวสรุปผลโครงการกลับไปยัง Web 1 เรียบร้อยแล้ว');
      await loadCoreData();
    } catch (err) {
      setHubError(err instanceof Error ? err.message : 'เผยแพร่สรุปผลไม่สำเร็จ');
    }
  };

  const handleWeb2UploadSlip = async (reg: CampaignRegistration, file: File) => {
    const supabase = await getSupabaseClient();
    if (!supabase) return;

    setDeskNotice('');
    try {
      const dataUrl = await compressSlipToDataUrl(file);
      const now = new Date().toISOString();
      const { error } = await supabase
        .from('campaign_registrations')
        .update({
          slip_data_url: dataUrl,
          slip_file_name: file.name.slice(0, 140),
          slip_uploaded_by: currentUser.uid,
          slip_uploaded_at: now,
          updated_at: now,
        })
        .eq('campaign_id', reg.campaignId)
        .eq('uid', reg.uid);
      if (error) throw error;
      setDeskNotice(`อัปโหลดสลิปให้ ${reg.fullName} จาก Web 2 สำเร็จ`);
      await loadRegistrations();
    } catch (err) {
      setDeskNotice(err instanceof Error ? err.message : 'อัปโหลดสลิปไม่สำเร็จ');
    }
  };

  const handleApproveException = async (reg: CampaignRegistration, approve: boolean) => {
    const supabase = await getSupabaseClient();
    if (!supabase) return;

    setDeskNotice('');
    try {
      const { error } = await supabase.rpc('approve_campaign_registration', {
        p_campaign_id: reg.campaignId,
        p_target_uid: reg.uid,
        p_approve: approve,
      });
      if (error) throw error;
      setDeskNotice(
        approve
          ? `อนุมัติรายการของ ${reg.fullName} เรียบร้อยแล้ว`
          : `ปฏิเสธรายการของ ${reg.fullName} แล้ว`
      );
      await Promise.all([loadRegistrations(), loadCoreData()]);
    } catch (err) {
      setDeskNotice(err instanceof Error ? err.message : 'อัปเดตผลการตรวจสอบไม่สำเร็จ');
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'UID',
      'ชื่อผู้สมัคร',
      'อีเมล',
      'เบอร์โทร',
      'ช่องทาง',
      'สถานะชำระเงิน',
      'สถานะสิทธิ์',
      'หมายเหตุ',
    ];
    const rows = registrations.map((r) => [
      r.uid,
      r.fullName,
      r.contactEmail || '',
      r.contactPhone || '',
      r.paymentChannel,
      r.paymentStatus,
      r.status,
      r.note || '',
    ]);
    const csv = [headers, ...rows]
      .map((line) => line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `registrations-${selectedCampaignId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRoleUpdate = async (target: OrgRoleDoc, nextRole: OrgRoleType) => {
    const supabase = await getSupabaseClient();
    if (!supabase) return;
    try {
      const { error } = await supabase
        .from('org_roles')
        .update({
          role: nextRole,
          assigned_by: currentUser.uid,
          updated_at: new Date().toISOString(),
        })
        .eq('uid', target.uid);
      if (error) throw error;
      await loadCoreData();
    } catch (err) {
      setHubError(err instanceof Error ? err.message : 'ปรับสิทธิ์ผู้ใช้ไม่สำเร็จ');
    }
  };

  const filteredRegistrations = registrations.filter((r) => {
    if (regFilter === 'pending_approval') return r.paymentStatus === 'pending_staff_approval';
    if (regFilter === 'verified_auto') return r.paymentStatus === 'verified_auto';
    if (regFilter === 'awaiting_qr') return r.paymentStatus === 'awaiting_qr';
    if (regFilter === 'no_slip') return r.paymentChannel !== 'free' && !r.slipDataUrl;
    return true;
  });

  const taskColumns: Array<{ key: ProjectTask['status']; label: string }> = [
    { key: 'todo', label: 'รอดำเนินการ' },
    { key: 'in_progress', label: 'กำลังทำ' },
    { key: 'review', label: 'รอตรวจทาน' },
    { key: 'done', label: 'เสร็จสิ้น' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-24 md:pb-12">
      {/* Project Header & Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="min-w-0">
            <p className="text-xs text-slate-500">ศูนย์งานทีมนักกิจกรรมและ Back Office ของ Web 1</p>
            <div className="flex items-center gap-2 mt-1">
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                aria-label="เลือกโครงการ"
                className="max-w-full sm:max-w-md px-3 py-2 text-sm font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowNewProject((v) => !v)}
                className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                โครงการใหม่
              </button>
            </div>
          </div>
        </div>

        {/* Workspace Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto">
          {[
            { id: 'tasks', label: 'บอร์ดงาน Asana', icon: Kanban },
            { id: 'threads', label: 'กระดานพูดคุย', icon: MessageSquare },
            { id: 'cms', label: 'เผยแพร่ขึ้น Web 1', icon: Megaphone },
            { id: 'registrations', label: 'ผู้สมัครและตรวจสลิป', icon: ClipboardList },
            { id: 'drive', label: 'Google Drive', icon: HardDrive },
            { id: 'calendar', label: 'Google Calendar', icon: Calendar },
            ...(isAdmin ? [{ id: 'roles', label: 'สิทธิ์ผู้ใช้กลาง', icon: Users }] : []),
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as HubTab)}
                className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {hubError && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
          {hubError}
        </div>
      )}

      {/* New Project Form */}
      {showNewProject && (
        <form
          onSubmit={handleCreateProject}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              สร้างโครงการใหม่ใน Web 2
            </h3>
            <button
              type="button"
              onClick={() => setShowNewProject(false)}
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={newProjTitle}
              onChange={(e) => setNewProjTitle(e.target.value)}
              placeholder="ชื่อโครงการ"
              className="sm:col-span-2 px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
            <input
              type="text"
              value={newProjCategory}
              onChange={(e) => setNewProjCategory(e.target.value)}
              placeholder="หมวดหมู่"
              className="px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>
          <input
            type="text"
            value={newProjDesc}
            onChange={(e) => setNewProjDesc(e.target.value)}
            placeholder="รายละเอียดเป้าหมายโครงการ"
            className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
          />
          <button
            type="submit"
            className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-medium hover:bg-blue-700"
          >
            บันทึกโครงการ
          </button>
        </form>
      )}

      {/* TAB 1: ASANA-STYLE TASK BOARD & LIST */}
      {activeTab === 'tasks' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                งานในโครงการ ({tasks.length})
              </h2>
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setTaskViewMode('board')}
                  className={`px-2.5 py-1 rounded text-xs font-medium inline-flex items-center gap-1 ${
                    taskViewMode === 'board'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-500'
                  }`}
                >
                  <Kanban className="w-3.5 h-3.5" />
                  บอร์ด
                </button>
                <button
                  type="button"
                  onClick={() => setTaskViewMode('list')}
                  className={`px-2.5 py-1 rounded text-xs font-medium inline-flex items-center gap-1 ${
                    taskViewMode === 'list'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-500'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  รายการ
                </button>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleCreateTask}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4"
          >
            <input
              type="text"
              required
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="เพิ่มงานใหม่ในโครงการ (เช่น ประสานงานสถานที่, ร่างข่าวประชาสัมพันธ์)..."
              className="sm:col-span-5 px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
            <input
              type="text"
              value={newTaskAssignee}
              onChange={(e) => setNewTaskAssignee(e.target.value)}
              placeholder="ผู้รับผิดชอบ"
              className="sm:col-span-2 px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
            <select
              value={newTaskPriority}
              onChange={(e) => setNewTaskPriority(e.target.value as ProjectTask['priority'])}
              className="sm:col-span-2 px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option value="low">ปกติ</option>
              <option value="medium">ปานกลาง</option>
              <option value="high">สำคัญ</option>
              <option value="urgent">เร่งด่วน</option>
            </select>
            <input
              type="date"
              value={newTaskDue}
              onChange={(e) => setNewTaskDue(e.target.value)}
              className="sm:col-span-2 px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
            <button
              type="submit"
              className="sm:col-span-1 min-h-[44px] px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-medium hover:bg-blue-700"
            >
              เพิ่ม
            </button>
          </form>

          {taskViewMode === 'board' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {taskColumns.map((col) => {
                const colTasks = tasks.filter((t) => t.status === col.key);
                return (
                  <div
                    key={col.key}
                    className="bg-slate-100/70 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between px-1">
                      <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {col.label}
                      </h3>
                      <span className="text-xs font-mono-tabular text-slate-500">
                        {colTasks.length}
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {colTasks.map((task) => (
                        <div
                          key={task.id}
                          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-snug">
                              {task.title}
                            </p>
                            <button
                              type="button"
                              onClick={() => void handleDeleteTask(task)}
                              aria-label="ลบงาน"
                              className="text-slate-400 hover:text-red-600 shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                            <span>{task.assigneeName || 'ทีมงาน'}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                task.priority === 'urgent'
                                  ? 'text-red-600 font-medium'
                                  : task.priority === 'high'
                                  ? 'text-amber-600 font-medium'
                                  : ''
                              }
                            >
                              {task.priority === 'urgent'
                                ? 'เร่งด่วน'
                                : task.priority === 'high'
                                ? 'สำคัญ'
                                : task.priority === 'medium'
                                ? 'ปานกลาง'
                                : 'ปกติ'}
                            </span>
                            {task.dueDate && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-tabular">{task.dueDate}</span>
                              </>
                            )}
                          </div>

                          <select
                            value={task.status}
                            onChange={(e) =>
                              void handleUpdateTaskStatus(task, e.target.value as ProjectTask['status'])
                            }
                            aria-label="เปลี่ยนสถานะงาน"
                            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                          >
                            {taskColumns.map((opt) => (
                              <option key={opt.key} value={opt.key}>
                                ย้ายไป: {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                      {colTasks.length === 0 && (
                        <p className="text-xs text-slate-400 text-center py-6">ไม่มีงานในคอลัมน์นี้</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">ชื่องาน</th>
                    <th className="px-4 py-3 font-medium">ผู้รับผิดชอบ</th>
                    <th className="px-4 py-3 font-medium">ความสำคัญ</th>
                    <th className="px-4 py-3 font-medium">กำหนดส่ง</th>
                    <th className="px-4 py-3 font-medium">สถานะ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {tasks.map((task) => (
                    <tr key={task.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                        {task.title}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                        {task.assigneeName || '-'}
                      </td>
                      <td className="px-4 py-3 text-xs">{task.priority}</td>
                      <td className="px-4 py-3 text-xs font-mono-tabular">{task.dueDate || '-'}</td>
                      <td className="px-4 py-3">
                        <select
                          value={task.status}
                          onChange={(e) =>
                            void handleUpdateTaskStatus(task, e.target.value as ProjectTask['status'])
                          }
                          className="px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                        >
                          {taskColumns.map((opt) => (
                            <option key={opt.key} value={opt.key}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: DISCUSSION THREADS (NO VOICE/VIDEO CALL) */}
      {activeTab === 'threads' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            <form
              onSubmit={handleCreateThread}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3"
            >
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                เปิดกระทู้พูดคุยใหม่
              </h3>
              <input
                type="text"
                required
                value={newThreadTitle}
                onChange={(e) => setNewThreadTitle(e.target.value)}
                placeholder="หัวข้อกระทู้..."
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={newThreadCategory}
                  onChange={(e) => setNewThreadCategory(e.target.value)}
                  placeholder="หมวดหมู่"
                  className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
                <select
                  value={newThreadLinkedTask}
                  onChange={(e) => setNewThreadLinkedTask(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="">เชื่อมโยงงาน (ถ้ามี)</option>
                  {tasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title.slice(0, 40)}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                required
                rows={3}
                value={newThreadBody}
                onChange={(e) => setNewThreadBody(e.target.value)}
                placeholder="รายละเอียดประเด็นที่ต้องการปรึกษาทีม..."
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
              <button
                type="submit"
                className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-medium hover:bg-blue-700"
              >
                ตั้งกระทู้
              </button>
            </form>

            <div className="space-y-2.5">
              {threads.map((th) => (
                <button
                  key={th.id}
                  type="button"
                  onClick={() => setSelectedThread(th)}
                  className={`w-full text-left p-4 rounded-2xl border transition-colors ${
                    selectedThread?.id === th.id
                      ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>{th.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{th.authorName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{th.replyCount || 0} ความเห็น</span>
                  </div>
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1">
                    {th.title}
                  </h4>
                </button>
              ))}
              {threads.length === 0 && (
                <p className="text-xs text-slate-500 text-center py-8">
                  ยังไม่มีกระทู้ในโครงการนี้
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-7">
            {selectedThread ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="space-y-2 border-b border-slate-200 dark:border-slate-800 pb-4">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>{selectedThread.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>โดย {selectedThread.authorName}</span>
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {selectedThread.title}
                  </h3>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {selectedThread.body}
                  </p>
                </div>

                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {threadComments.map((c) => (
                    <div
                      key={c.id}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {c.authorName}
                        </span>
                        <span className="font-mono-tabular">
                          {new Date(c.createdAt).toLocaleString('th-TH')}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 dark:text-slate-300">{c.body}</p>
                    </div>
                  ))}
                  {threadComments.length === 0 && (
                    <p className="text-xs text-slate-400">ยังไม่มีความคิดเห็น</p>
                  )}
                </div>

                <form onSubmit={handleAddComment} className="flex items-center gap-2 pt-2">
                  <input
                    type="text"
                    required
                    value={newCommentBody}
                    onChange={(e) => setNewCommentBody(e.target.value)}
                    placeholder="พิมพ์ความเห็นตอบกลับ..."
                    className="flex-1 px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-medium hover:bg-blue-700 inline-flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    ส่ง
                  </button>
                </form>
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-500">
                เลือกกระทู้ทางด้านซ้ายเพื่ออ่านและร่วมพูดคุยกับทีมงาน
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 3: WEB 1 CMS PUBLISHER (CAMPAIGN PROMO + POST-PROJECT RECAP) */}
      {activeTab === 'cms' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => setCmsMode('campaign')}
                className={`flex-1 py-2 text-xs font-medium rounded-lg ${
                  cmsMode === 'campaign'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                1. ประชาสัมพันธ์เปิดรับสมัครขึ้น Web 1
              </button>
              <button
                type="button"
                onClick={() => setCmsMode('recap')}
                className={`flex-1 py-2 text-xs font-medium rounded-lg ${
                  cmsMode === 'recap'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                2. เขียนข่าวสรุปผลหลังจบโครงการขึ้น Web 1
              </button>
            </div>

            {cmsNotice && (
              <p className="text-xs text-teal-700 bg-teal-50 border border-teal-200 rounded-xl p-3">
                {cmsNotice}
              </p>
            )}

            {cmsMode === 'campaign' ? (
              <form onSubmit={handlePublishCampaign} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    ชื่อกิจกรรมที่จะแสดงบน Web 1
                  </label>
                  <input
                    type="text"
                    required
                    value={campTitle}
                    onChange={(e) => setCampTitle(e.target.value)}
                    placeholder="เช่น เวิร์กชอปออกแบบเมืองสีเขียว รุ่นที่ 5"
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    คำโปรยชวนเข้าร่วม
                  </label>
                  <input
                    type="text"
                    required
                    value={campSummary}
                    onChange={(e) => setCampSummary(e.target.value)}
                    placeholder="สรุปสั้นๆ 1-2 บรรทัด"
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <textarea
                  rows={3}
                  value={campContent}
                  onChange={(e) => setCampContent(e.target.value)}
                  placeholder="รายละเอียดกำหนดการและสิ่งที่ผู้เข้าร่วมจะได้รับ..."
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={campDate}
                    onChange={(e) => setCampDate(e.target.value)}
                    placeholder="วัน-เวลาจัดงาน"
                    className="px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                  <input
                    type="text"
                    value={campLocation}
                    onChange={(e) => setCampLocation(e.target.value)}
                    placeholder="สถานที่"
                    className="px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <div>
                    <label className="block text-xs font-medium mb-1">รูปแบบค่าใช้จ่าย</label>
                    <select
                      value={campPricing}
                      onChange={(e) => setCampPricing(e.target.value as 'free' | 'paid')}
                      className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="free">สมัครฟรีไม่มีค่าใช้จ่าย</option>
                      <option value="paid">มีค่าดำเนินการ (QR Code)</option>
                    </select>
                  </div>
                  {campPricing === 'paid' && (
                    <>
                      <div>
                        <label className="block text-xs font-medium mb-1">ค่าดำเนินการ (บาท)</label>
                        <input
                          type="number"
                          min={1}
                          value={campFee}
                          onChange={(e) => setCampFee(Number(e.target.value))}
                          className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">พร้อมเพย์รับเงิน</label>
                        <input
                          type="text"
                          value={campPromptPay}
                          onChange={(e) => setCampPromptPay(e.target.value)}
                          className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                    </>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <div>
                    <label className="block text-xs font-medium mb-1">จำนวนผู้เข้าร่วม</label>
                    <select
                      value={campCapMode}
                      onChange={(e) => setCampCapMode(e.target.value as 'unlimited' | 'limited')}
                      className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="unlimited">ไม่จำกัดผู้เข้าร่วม</option>
                      <option value="limited">จำกัดจำนวนผู้เข้าร่วม</option>
                    </select>
                  </div>
                  {campCapMode === 'limited' && (
                    <div>
                      <label className="block text-xs font-medium mb-1">จำนวนสูงสุด (คน)</label>
                      <input
                        type="number"
                        min={1}
                        value={campMaxPax}
                        onChange={(e) => setCampMaxPax(Number(e.target.value))}
                        className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-medium mb-1">ภาพหน้าปก</label>
                    <select
                      value={campCover}
                      onChange={(e) => setCampCover(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value={URBAN_FOREST_IMG}>กิจกรรมปลูกป่าชุมชน</option>
                      <option value={DIGITAL_RIGHTS_IMG}>เวิร์กชอปดิจิทัล</option>
                      <option value={HERO_CIVIC_IMG}>ประชุมวางแผนภาคพลเมือง</option>
                      <option value={CLIMATE_RECAP_IMG}>เวทีสาธารณะ</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <select
                    value={campStatus}
                    onChange={(e) => setCampStatus(e.target.value as Campaign['status'])}
                    className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option value="published">เผยแพร่ทันทีบน Web 1</option>
                    <option value="draft">บันทึกเป็นฉบับร่าง</option>
                  </select>
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 inline-flex items-center gap-2"
                  >
                    <Megaphone className="w-4 h-4" />
                    เผยแพร่กิจกรรมขึ้น Web 1
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handlePublishRecap} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    พาดหัวข่าวสรุปผลโครงการ
                  </label>
                  <input
                    type="text"
                    required
                    value={recapTitle}
                    onChange={(e) => setRecapTitle(e.target.value)}
                    placeholder="เช่น สรุปผลกิจกรรม: อาสาสมัคร 120 คนร่วมฟื้นฟูสวนชุมชนสำเร็จ"
                    className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <input
                  type="text"
                  required
                  value={recapExcerpt}
                  onChange={(e) => setRecapExcerpt(e.target.value)}
                  placeholder="บทคัดย่อสั้นๆ สำหรับการ์ดข่าวบน Web 1"
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
                <textarea
                  required
                  rows={5}
                  value={recapContent}
                  onChange={(e) => setRecapContent(e.target.value)}
                  placeholder="เล่าผลลัพธ์ ตัวเลขผู้เข้าร่วม และก้าวต่อไปหลังจบโครงการ..."
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={recapCategory}
                    onChange={(e) => setRecapCategory(e.target.value)}
                    className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                  <select
                    value={recapCover}
                    onChange={(e) => setRecapCover(e.target.value)}
                    className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option value={CLIMATE_RECAP_IMG}>เวทีสรุปผลสาธารณะ</option>
                    <option value={URBAN_FOREST_IMG}>ภาพลงพื้นที่ปลูกป่า</option>
                    <option value={DIGITAL_RIGHTS_IMG}>ภาพเวิร์กชอป</option>
                    <option value={HERO_CIVIC_IMG}>ภาพทีมวางแผน</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 inline-flex items-center gap-2"
                >
                  <FilePlus2 className="w-4 h-4" />
                  ส่งข่าวสรุปโครงการกลับไป Web 1
                </button>
              </form>
            )}
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                กิจกรรมที่เชื่อมอยู่กับ Web 1 ({campaigns.length})
              </h3>
              <div className="space-y-2.5">
                {campaigns.map((c) => (
                  <div
                    key={c.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1"
                  >
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {c.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                      <span>{c.status}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {c.pricingType === 'free' ? 'ฟรี' : `฿${c.feeAmount}`}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {c.capacityMode === 'unlimited'
                          ? `ยืนยัน ${c.confirmedCount} (ไม่จำกัด)`
                          : `ยืนยัน ${c.confirmedCount}/${c.maxParticipants}`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                ข่าวและสรุปผลที่เผยแพร่แล้ว ({articles.length})
              </h3>
              <div className="space-y-2">
                {articles.map((a) => (
                  <div key={a.id} className="text-xs border-b border-slate-100 dark:border-slate-800 pb-2">
                    <p className="font-medium text-slate-900 dark:text-slate-100">{a.title}</p>
                    <p className="text-slate-500 mt-0.5">
                      {a.articleType === 'project_recap' ? 'สรุปผลโครงการ' : 'ข่าวสาร'} · {a.category}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAB 4: REGISTRATIONS & SLIP DESK */}
      {activeTab === 'registrations' && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={selectedCampaignId}
                onChange={(e) => setSelectedCampaignId(e.target.value)}
                aria-label="เลือกแคมเปญ"
                className="px-3 py-2 text-sm font-medium rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
              {selectedCampaign && (
                <span className="text-xs text-slate-500 tabular-nums">
                  {selectedCampaign.capacityMode === 'unlimited'
                    ? 'ไม่จำกัดจำนวน'
                    : `โควตา ${selectedCampaign.maxParticipants} ที่นั่ง`}{' '}
                  · ยืนยันแล้ว {selectedCampaign.confirmedCount || 0}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>

          {deskNotice && (
            <p className="text-xs text-teal-700 bg-teal-50 border border-teal-200 rounded-xl p-3">
              {deskNotice}
            </p>
          )}

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl overflow-x-auto w-fit max-w-full">
            {[
              { id: 'all', label: `ทั้งหมด (${registrations.length})` },
              {
                id: 'pending_approval',
                label: `รออนุมัติเงินสด/ฝากโอน (${
                  registrations.filter((r) => r.paymentStatus === 'pending_staff_approval').length
                })`,
              },
              {
                id: 'verified_auto',
                label: `ยืนยันอัตโนมัติ Webhook (${
                  registrations.filter((r) => r.paymentStatus === 'verified_auto').length
                })`,
              },
              {
                id: 'awaiting_qr',
                label: `รอโอน 10 นาที (${
                  registrations.filter((r) => r.paymentStatus === 'awaiting_qr').length
                })`,
              },
              {
                id: 'no_slip',
                label: `ยังไม่แนบสลิป (${
                  registrations.filter((r) => r.paymentChannel !== 'free' && !r.slipDataUrl).length
                })`,
              },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setRegFilter(f.id as typeof regFilter)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap ${
                  regFilter === f.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">ผู้สมัคร</th>
                  <th className="px-4 py-3 font-medium">ช่องทาง / ยอด</th>
                  <th className="px-4 py-3 font-medium">สถานะ</th>
                  <th className="px-4 py-3 font-medium">หลักฐานสลิป (อัปโหลดได้ทั้ง Web 1/2)</th>
                  <th className="px-4 py-3 font-medium">จัดการ (เฉพาะเคสพิเศษ)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredRegistrations.map((reg) => (
                  <tr key={reg.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        {reg.fullName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {reg.contactEmail || reg.contactPhone || reg.uid.slice(0, 8)}
                      </p>
                      {reg.note && (
                        <p className="text-xs text-slate-400 mt-0.5">หมายเหตุ: {reg.note}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs font-mono-tabular">
                      <div>
                        {reg.paymentChannel === 'qr_webhook'
                          ? 'QR 10 นาที'
                          : reg.paymentChannel === 'cash'
                          ? 'เงินสดกับทีม'
                          : reg.paymentChannel === 'proxy_transfer'
                          ? 'ฝากผู้อื่นโอน'
                          : 'สมัครฟรี'}
                      </div>
                      <div className="text-slate-500">
                        ฿{(reg.matchAmount || reg.amountDue || 0).toFixed(2)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span
                        className={
                          reg.paymentStatus === 'verified_auto' ||
                          reg.paymentStatus === 'verified_manual' ||
                          reg.paymentStatus === 'not_required'
                            ? 'text-teal-700 dark:text-teal-400 font-medium'
                            : reg.paymentStatus === 'pending_staff_approval'
                            ? 'text-amber-700 dark:text-amber-400 font-medium'
                            : 'text-slate-600'
                        }
                      >
                        {reg.paymentStatus === 'verified_auto'
                          ? 'ยืนยันอัตโนมัติ (Webhook)'
                          : reg.paymentStatus === 'verified_manual'
                          ? 'อนุมัติโดยทีมงานแล้ว'
                          : reg.paymentStatus === 'pending_staff_approval'
                          ? 'รอทีมงานอนุมัติ'
                          : reg.paymentStatus === 'awaiting_qr'
                          ? 'รอสแกน QR 10 นาที'
                          : reg.paymentStatus === 'not_required'
                          ? 'ฟรี · ยืนยันแล้ว'
                          : reg.paymentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {reg.slipDataUrl && (
                          <button
                            type="button"
                            onClick={() => setPreviewSlipUrl(reg.slipDataUrl || null)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            ดูสลิป
                          </button>
                        )}
                        {reg.paymentChannel !== 'free' && (
                          <label className="px-2.5 py-1.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer inline-flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-slate-800">
                            <Upload className="w-3.5 h-3.5" />
                            {reg.slipDataUrl ? 'เปลี่ยนสลิป' : 'แนบสลิป (Web 2)'}
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) void handleWeb2UploadSlip(reg, f);
                              }}
                            />
                          </label>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {reg.paymentStatus === 'pending_staff_approval' ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleApproveException(reg, true)}
                            className="px-3 py-1.5 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            อนุมัติ
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleApproveException(reg, false)}
                            className="px-3 py-1.5 rounded-lg border border-red-300 text-red-600 text-xs font-medium hover:bg-red-50 inline-flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            ปฏิเสธ
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">ไม่ต้องกดอนุมัติ</span>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredRegistrations.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-xs text-slate-500">
                      ยังไม่มีผู้สมัครในหมวดนี้
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 5: GOOGLE DRIVE WORKSPACE */}
      {activeTab === 'drive' && <DriveWorkspace />}

      {/* TAB 6: GOOGLE CALENDAR WORKSPACE */}
      {activeTab === 'calendar' && (
        <CalendarWorkspace mode="hub" campaigns={campaigns} tasks={tasks} />
      )}

      {/* TAB 7: UNIFIED ORG ROLES (ADMIN) */}
      {activeTab === 'roles' && isAdmin && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
          <div className="p-5 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              จัดการสิทธิ์บัญชีผู้ใช้กลางข้ามทั้ง 3 เว็บไซต์
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              ผู้ที่สมัครจาก Web 1 จะเริ่มเป็น public — Admin สามารถปรับเป็น member / lead / admin เพื่อเปิดใช้ Web 2 และ Web 3 ได้ที่นี่
            </p>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">ชื่อผู้ใช้</th>
                <th className="px-4 py-3 font-medium">อีเมล</th>
                <th className="px-4 py-3 font-medium">บทบาทปัจจุบัน</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {orgRoles.map((r) => (
                <tr key={r.uid}>
                  <td className="px-4 py-3 font-medium">{r.displayName || r.uid}</td>
                  <td className="px-4 py-3 text-xs font-mono text-slate-500">{r.email || '-'}</td>
                  <td className="px-4 py-3">
                    <select
                      value={r.role}
                      onChange={(e) => void handleRoleUpdate(r, e.target.value as OrgRoleType)}
                      className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                    >
                      <option value="public">public (เข้าได้เฉพาะ Web 1)</option>
                      <option value="member">member (ทีมงาน Web 2 & Web 3)</option>
                      <option value="lead">lead (หัวหน้าทีม)</option>
                      <option value="admin">admin (ผู้ดูแลระบบ)</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* Slip Image Preview Modal */}
      {previewSlipUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">หลักฐานสลิปการโอนเงิน</h3>
              <button
                type="button"
                onClick={() => setPreviewSlipUrl(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewSlipUrl}
              alt="Payment slip"
              className="w-full max-h-[70vh] object-contain rounded-xl border border-slate-200"
            />
          </div>
        </div>
      )}
    </div>
  );
};
