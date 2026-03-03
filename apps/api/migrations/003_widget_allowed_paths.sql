-- Add allowed_paths to widget table for path-based filtering
-- null = all paths allowed (backward compatible)
-- e.g. ["/blog", "/docs"] = only process pages under these prefixes
ALTER TABLE widget ADD COLUMN IF NOT EXISTS allowed_paths JSONB;
