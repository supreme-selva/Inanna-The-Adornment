-- Run this in Supabase SQL Editor

-- 1. page_sections table (stores product order per collection page)
CREATE TABLE IF NOT EXISTS page_sections (
  id TEXT PRIMARY KEY,
  product_ids TEXT[] DEFAULT '{}',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE page_sections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read page_sections" ON page_sections FOR SELECT USING (true);
CREATE POLICY "Allow page_sections write" ON page_sections FOR ALL USING (true);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.page_sections TO anon;

-- 2. Initial empty site_content row (stores all text overrides)
INSERT INTO site_config (key, value)
VALUES ('site_content', '{}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 3. Add display_mode column to products (carousel vs single)
ALTER TABLE products ADD COLUMN IF NOT EXISTS display_mode TEXT DEFAULT 'single';

-- 4. Storage bucket policies (run if uploads fail)
-- Go to Storage > inanna-products > Policies and add:
-- Policy: Allow anon uploads
-- INSERT operation, definition: true

-- 5. Trigger for page_sections updated_at
CREATE TRIGGER update_page_sections_updated_at
  BEFORE UPDATE ON page_sections
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
