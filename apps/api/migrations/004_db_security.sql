-- Migration 004: Database security hardening
-- Adds unique constraints, indexes, and defaults

-- 1. Unique constraint: one membership per user per organization
ALTER TABLE member
  ADD CONSTRAINT uq_member_org_user UNIQUE (organization_id, user_id);

-- 2. Unique constraint: one invitation per email per organization
ALTER TABLE invitation
  ADD CONSTRAINT uq_invitation_org_email UNIQUE (organization_id, email);

-- 3. Indexes on member table for fast lookups
CREATE INDEX IF NOT EXISTS idx_member_user ON member(user_id);
CREATE INDEX IF NOT EXISTS idx_member_org ON member(organization_id);

-- 4. Indexes on invitation table for fast lookups
CREATE INDEX IF NOT EXISTS idx_invitation_org ON invitation(organization_id);
CREATE INDEX IF NOT EXISTS idx_invitation_email ON invitation(email);

-- 5. Default for widget.view_limit (matches app-layer default of 10000)
ALTER TABLE widget ALTER COLUMN view_limit SET DEFAULT 10000;

-- 6. CHECK constraints on widget and content status enums
ALTER TABLE widget
  ADD CONSTRAINT chk_widget_status CHECK (status IN ('active', 'inactive', 'revoked'));

ALTER TABLE content
  ADD CONSTRAINT chk_content_status CHECK (status IN ('pending', 'processing', 'processed', 'live', 'ignored', 'failed'));
