export type AppKey = 'portal' | 'hub' | 'vault';

export type OrgRoleType = 'public' | 'member' | 'lead' | 'admin';

export type AuthProviderType = 'email' | 'google' | 'line';

export interface UserPublic {
  uid: string;
  displayName: string;
  photoURL?: string;
  department?: string;
  authProvider: AuthProviderType;
  updatedAt: string;
}

export interface UserPrivate {
  uid: string;
  email?: string;
  phone?: string;
  lineUserId?: string;
  createdAt?: string;
  updatedAt: string;
}

export interface OrgRoleDoc {
  uid: string;
  role: OrgRoleType;
  assignedBy?: string;
  displayName?: string;
  email?: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  title: string;
  description?: string;
  category: string;
  status: 'planning' | 'active' | 'completed' | 'archived';
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectTask {
  id: string;
  projectId: string;
  title: string;
  description?: string;
  status: 'todo' | 'in_progress' | 'review' | 'done';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assigneeId?: string;
  assigneeName?: string;
  dueDate?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface DiscussionThread {
  id: string;
  projectId: string;
  title: string;
  body: string;
  category: string;
  linkedTaskId?: string;
  authorId: string;
  authorName: string;
  replyCount: number;
  pinned?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ThreadComment {
  id: string;
  threadId: string;
  body: string;
  authorId: string;
  authorName: string;
  createdAt: string;
}

export interface Campaign {
  id: string;
  sourceProjectId: string;
  title: string;
  summary: string;
  content?: string;
  coverImage?: string;
  category?: string;
  eventDate?: string;
  location?: string;
  pricingType: 'free' | 'paid';
  feeAmount: number;
  promptPayId?: string;
  capacityMode: 'unlimited' | 'limited';
  maxParticipants: number;
  confirmedCount: number;
  activeHoldCount: number;
  status: 'draft' | 'published' | 'closed' | 'completed';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignRegistration {
  uid: string;
  campaignId: string;
  fullName: string;
  contactEmail?: string;
  contactPhone?: string;
  note?: string;
  status: 'confirmed' | 'pending_payment' | 'pending_approval' | 'expired' | 'cancelled';
  paymentChannel: 'free' | 'qr_webhook' | 'cash' | 'proxy_transfer';
  paymentStatus:
    | 'not_required'
    | 'awaiting_qr'
    | 'verified_auto'
    | 'pending_staff_approval'
    | 'verified_manual'
    | 'expired'
    | 'rejected';
  amountDue: number;
  matchAmount?: number;
  holdExpiresAtMs?: number;
  matchedBankTxId?: string;
  webhookReceiptSig?: string;
  slipDataUrl?: string;
  slipFileName?: string;
  slipUploadedBy?: string;
  slipUploadedAt?: string;
  approvedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Article {
  id: string;
  sourceProjectId?: string;
  articleType: 'news' | 'campaign_promo' | 'project_recap';
  title: string;
  excerpt: string;
  content: string;
  coverImage?: string;
  category: string;
  authorId: string;
  authorName: string;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VaultFolder {
  id: string;
  name: string;
  scope: 'personal' | 'team';
  ownerId: string;
  description?: string;
  createdAt: string;
}

export interface VaultPermission {
  uid: string;
  access: 'read' | 'update' | 'owner';
  displayName?: string;
  grantedBy: string;
  createdAt: string;
}

export interface VaultItem {
  id: string;
  folderId: string;
  scope: 'personal' | 'team';
  title: string;
  username: string;
  url?: string;
  notes?: string;
  encryptedPassword: string;
  totpSecret?: string;
  ownerId: string;
  passwordStrength?: 'weak' | 'fair' | 'strong';
  createdAt: string;
  updatedAt: string;
}

export interface VaultAuditLog {
  id: string;
  itemId?: string;
  itemTitle?: string;
  folderId?: string;
  action: 'read' | 'copy' | 'create' | 'update' | 'share' | 'import_kdbx' | 'export_kdbx';
  actorUid: string;
  actorName: string;
  detail?: string;
  createdAt: string;
}
