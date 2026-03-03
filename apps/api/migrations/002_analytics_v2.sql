-- =============================================================================
-- Migration: Analytics Schema v2 - Toast-based Funnel Model
-- =============================================================================

-- Drop old table and recreate with new schema
DROP TABLE IF EXISTS analytics CASCADE;

CREATE TABLE analytics (
  id BIGSERIAL NOT NULL,
  widget_id TEXT NOT NULL REFERENCES widget(id) ON DELETE SET NULL,
  content_id TEXT REFERENCES content(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('widget_loaded', 'widget_interaction', 'widget_conversion')),
  session_id TEXT NOT NULL,
  user_id TEXT,
  ip_address TEXT,
  user_agent TEXT,
  referrer TEXT,
  interaction_type TEXT CHECK (interaction_type IN ('toast_shown', 'toast_clicked')),
  toast_type TEXT CHECK (toast_type IN ('summary', 'question')),
  journey_stage TEXT CHECK (journey_stage IN ('awareness', 'discovery', 'consideration', 'decision')),
  item_id TEXT,
  cta_id TEXT,
  event_data TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (id, created_at)
);

-- Convert to TimescaleDB hypertable
SELECT create_hypertable('analytics', 'created_at', if_not_exists => TRUE);

-- Create indexes
CREATE INDEX idx_analytics_widget_time ON analytics (widget_id, created_at DESC);
CREATE INDEX idx_analytics_content_time ON analytics (content_id, created_at DESC) WHERE content_id IS NOT NULL;
CREATE INDEX idx_analytics_event_type_time ON analytics (event_type, created_at DESC);
CREATE INDEX idx_analytics_cta_time ON analytics (cta_id, created_at DESC) WHERE cta_id IS NOT NULL;
CREATE INDEX idx_analytics_item_time ON analytics (item_id, created_at DESC) WHERE item_id IS NOT NULL;
CREATE INDEX idx_analytics_journey_stage ON analytics (journey_stage, created_at DESC) WHERE journey_stage IS NOT NULL;
