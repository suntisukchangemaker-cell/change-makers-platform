-- Phase 7: Web 3 Vault schema (FR-DM-01, W3-1..5, SEC-03/04)
-- Idempotent.

-- Groups
CREATE TABLE IF NOT EXISTS public.vault_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.vault_group_members (
  group_id uuid NOT NULL REFERENCES public.vault_groups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, user_id)
);

-- Folders
CREATE TABLE IF NOT EXISTS public.vault_folders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES public.vault_folders(id) ON DELETE SET NULL,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Folder permissions (role: read/update/owner)
CREATE TABLE IF NOT EXISTS public.vault_folder_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  folder_id uuid NOT NULL REFERENCES public.vault_folders(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  group_id uuid REFERENCES public.vault_groups(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('read','update','owner')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT vault_folder_permissions_target CHECK (user_id IS NOT NULL OR group_id IS NOT NULL),
  CONSTRAINT vault_folder_permissions_user_unique UNIQUE (folder_id, user_id),
  CONSTRAINT vault_folder_permissions_group_unique UNIQUE (folder_id, group_id)
);

-- Items
CREATE TABLE IF NOT EXISTS public.vault_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  folder_id uuid NOT NULL REFERENCES public.vault_folders(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  encrypted_payload text,
  totp_encrypted text,
  password_updated_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Item permissions
CREATE TABLE IF NOT EXISTS public.vault_item_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL REFERENCES public.vault_items(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  group_id uuid REFERENCES public.vault_groups(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('read','update','owner')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT vault_item_permissions_target CHECK (user_id IS NOT NULL OR group_id IS NOT NULL),
  CONSTRAINT vault_item_permissions_user_unique UNIQUE (item_id, user_id),
  CONSTRAINT vault_item_permissions_group_unique UNIQUE (item_id, group_id)
);

-- Audit logs (immutable)
CREATE TABLE IF NOT EXISTS public.vault_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  item_id uuid REFERENCES public.vault_items(id) ON DELETE SET NULL,
  folder_id uuid REFERENCES public.vault_folders(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (action IN ('read','copy','create','update','share','import_kdbx','export_kdbx')),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- updated_at triggers
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'vault_groups_set_updated_at') THEN
    CREATE TRIGGER vault_groups_set_updated_at BEFORE UPDATE ON public.vault_groups FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'vault_folders_set_updated_at') THEN
    CREATE TRIGGER vault_folders_set_updated_at BEFORE UPDATE ON public.vault_folders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'vault_items_set_updated_at') THEN
    CREATE TRIGGER vault_items_set_updated_at BEFORE UPDATE ON public.vault_items FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
  END IF;
END $$;

-- Audit log immutability (SEC-04)
CREATE OR REPLACE FUNCTION public.prevent_vault_audit_log_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'vault_audit_logs are immutable';
END;
$$;

DROP TRIGGER IF EXISTS vault_audit_logs_no_update ON public.vault_audit_logs;
CREATE TRIGGER vault_audit_logs_no_update BEFORE UPDATE ON public.vault_audit_logs FOR EACH ROW EXECUTE FUNCTION public.prevent_vault_audit_log_mutation();
DROP TRIGGER IF EXISTS vault_audit_logs_no_delete ON public.vault_audit_logs;
CREATE TRIGGER vault_audit_logs_no_delete BEFORE DELETE ON public.vault_audit_logs FOR EACH ROW EXECUTE FUNCTION public.prevent_vault_audit_log_mutation();

-- RLS
ALTER TABLE public.vault_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vault_group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vault_folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vault_folder_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vault_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vault_item_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vault_audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper: user has folder role
CREATE OR REPLACE FUNCTION public.has_vault_folder_role(p_folder_id uuid, p_roles text[])
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.vault_folders f WHERE f.id = p_folder_id AND f.owner_id = auth.uid()
  ) OR EXISTS (
    SELECT 1 FROM public.vault_folder_permissions p
    WHERE p.folder_id = p_folder_id AND p.user_id = auth.uid() AND p.role = ANY(p_roles)
  ) OR EXISTS (
    SELECT 1 FROM public.vault_folder_permissions p
    JOIN public.vault_group_members gm ON gm.group_id = p.group_id
    WHERE p.folder_id = p_folder_id AND gm.user_id = auth.uid() AND p.role = ANY(p_roles)
  );
$$;

-- vault_groups policies
DROP POLICY IF EXISTS "vault_groups_select" ON public.vault_groups;
CREATE POLICY "vault_groups_select" ON public.vault_groups FOR SELECT TO authenticated
  USING (owner_id = auth.uid() OR EXISTS (SELECT 1 FROM public.vault_group_members gm WHERE gm.group_id = id AND gm.user_id = auth.uid()));
DROP POLICY IF EXISTS "vault_groups_insert" ON public.vault_groups;
CREATE POLICY "vault_groups_insert" ON public.vault_groups FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
DROP POLICY IF EXISTS "vault_groups_update" ON public.vault_groups;
CREATE POLICY "vault_groups_update" ON public.vault_groups FOR UPDATE TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
DROP POLICY IF EXISTS "vault_groups_delete" ON public.vault_groups;
CREATE POLICY "vault_groups_delete" ON public.vault_groups FOR DELETE TO authenticated USING (owner_id = auth.uid());

-- vault_group_members policies
DROP POLICY IF EXISTS "vault_group_members_select" ON public.vault_group_members;
CREATE POLICY "vault_group_members_select" ON public.vault_group_members FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR EXISTS (SELECT 1 FROM public.vault_groups g WHERE g.id = group_id AND g.owner_id = auth.uid()));
DROP POLICY IF EXISTS "vault_group_members_insert" ON public.vault_group_members;
CREATE POLICY "vault_group_members_insert" ON public.vault_group_members FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.vault_groups g WHERE g.id = group_id AND g.owner_id = auth.uid()));
DROP POLICY IF EXISTS "vault_group_members_delete" ON public.vault_group_members;
CREATE POLICY "vault_group_members_delete" ON public.vault_group_members FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.vault_groups g WHERE g.id = group_id AND g.owner_id = auth.uid()));

-- vault_folders policies
DROP POLICY IF EXISTS "vault_folders_select" ON public.vault_folders;
CREATE POLICY "vault_folders_select" ON public.vault_folders FOR SELECT TO authenticated
  USING (owner_id = auth.uid() OR public.has_vault_folder_role(id, ARRAY['read','update','owner']));
DROP POLICY IF EXISTS "vault_folders_insert" ON public.vault_folders;
CREATE POLICY "vault_folders_insert" ON public.vault_folders FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
DROP POLICY IF EXISTS "vault_folders_update" ON public.vault_folders;
CREATE POLICY "vault_folders_update" ON public.vault_folders FOR UPDATE TO authenticated
  USING (owner_id = auth.uid() OR public.has_vault_folder_role(id, ARRAY['update','owner']))
  WITH CHECK (owner_id = auth.uid() OR public.has_vault_folder_role(id, ARRAY['update','owner']));
DROP POLICY IF EXISTS "vault_folders_delete" ON public.vault_folders;
CREATE POLICY "vault_folders_delete" ON public.vault_folders FOR DELETE TO authenticated
  USING (owner_id = auth.uid() OR public.has_vault_folder_role(id, ARRAY['owner']));

-- vault_folder_permissions policies
DROP POLICY IF EXISTS "vault_folder_permissions_select" ON public.vault_folder_permissions;
CREATE POLICY "vault_folder_permissions_select" ON public.vault_folder_permissions FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_vault_folder_role(folder_id, ARRAY['read','update','owner']));
DROP POLICY IF EXISTS "vault_folder_permissions_manage" ON public.vault_folder_permissions;
CREATE POLICY "vault_folder_permissions_manage" ON public.vault_folder_permissions FOR ALL TO authenticated
  USING (public.has_vault_folder_role(folder_id, ARRAY['owner']))
  WITH CHECK (public.has_vault_folder_role(folder_id, ARRAY['owner']));

-- vault_items policies
DROP POLICY IF EXISTS "vault_items_select" ON public.vault_items;
CREATE POLICY "vault_items_select" ON public.vault_items FOR SELECT TO authenticated
  USING (owner_id = auth.uid() OR public.has_vault_folder_role(folder_id, ARRAY['read','update','owner']));
DROP POLICY IF EXISTS "vault_items_insert" ON public.vault_items;
CREATE POLICY "vault_items_insert" ON public.vault_items FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid() OR public.has_vault_folder_role(folder_id, ARRAY['update','owner']));
DROP POLICY IF EXISTS "vault_items_update" ON public.vault_items;
CREATE POLICY "vault_items_update" ON public.vault_items FOR UPDATE TO authenticated
  USING (owner_id = auth.uid() OR public.has_vault_folder_role(folder_id, ARRAY['update','owner']))
  WITH CHECK (owner_id = auth.uid() OR public.has_vault_folder_role(folder_id, ARRAY['update','owner']));
DROP POLICY IF EXISTS "vault_items_delete" ON public.vault_items;
CREATE POLICY "vault_items_delete" ON public.vault_items FOR DELETE TO authenticated
  USING (owner_id = auth.uid() OR public.has_vault_folder_role(folder_id, ARRAY['owner']));

-- vault_item_permissions policies
DROP POLICY IF EXISTS "vault_item_permissions_select" ON public.vault_item_permissions;
CREATE POLICY "vault_item_permissions_select" ON public.vault_item_permissions FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR EXISTS (SELECT 1 FROM public.vault_items i WHERE i.id = item_id AND (i.owner_id = auth.uid() OR public.has_vault_folder_role(i.folder_id, ARRAY['read','update','owner']))));
DROP POLICY IF EXISTS "vault_item_permissions_manage" ON public.vault_item_permissions;
CREATE POLICY "vault_item_permissions_manage" ON public.vault_item_permissions FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.vault_items i WHERE i.id = item_id AND (i.owner_id = auth.uid() OR public.has_vault_folder_role(i.folder_id, ARRAY['owner']))))
  WITH CHECK (EXISTS (SELECT 1 FROM public.vault_items i WHERE i.id = item_id AND (i.owner_id = auth.uid() OR public.has_vault_folder_role(i.folder_id, ARRAY['owner']))));

-- vault_audit_logs policies (insert/select only; immutable)
DROP POLICY IF EXISTS "vault_audit_logs_select" ON public.vault_audit_logs;
CREATE POLICY "vault_audit_logs_select" ON public.vault_audit_logs FOR SELECT TO authenticated
  USING (actor_id = auth.uid() OR EXISTS (SELECT 1 FROM public.vault_folders f WHERE f.id = folder_id AND (f.owner_id = auth.uid() OR public.has_vault_folder_role(f.id, ARRAY['owner']))));
DROP POLICY IF EXISTS "vault_audit_logs_insert" ON public.vault_audit_logs;
CREATE POLICY "vault_audit_logs_insert" ON public.vault_audit_logs FOR INSERT TO authenticated
  WITH CHECK (actor_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_vault_folders_owner ON public.vault_folders(owner_id);
CREATE INDEX IF NOT EXISTS idx_vault_items_folder ON public.vault_items(folder_id);
CREATE INDEX IF NOT EXISTS idx_vault_items_owner ON public.vault_items(owner_id);
CREATE INDEX IF NOT EXISTS idx_vault_folder_permissions_folder ON public.vault_folder_permissions(folder_id);
CREATE INDEX IF NOT EXISTS idx_vault_item_permissions_item ON public.vault_item_permissions(item_id);
CREATE INDEX IF NOT EXISTS idx_vault_audit_logs_item ON public.vault_audit_logs(item_id);
CREATE INDEX IF NOT EXISTS idx_vault_audit_logs_actor ON public.vault_audit_logs(actor_id);
