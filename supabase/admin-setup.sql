-- Run this in Supabase SQL Editor to set your admin password
-- Change 'your_password_here' to your actual password

INSERT INTO site_config (key, value)
VALUES ('admin_password', '"your_password_here"'::jsonb)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- Allow public read of site_config (already in schema.sql, but just in case)
-- Admin writes are handled by the anon key (RLS allows SELECT for all)

-- To allow admin to UPDATE products via frontend (anon key),
-- we need a permissive policy. Only do this if you trust your password security.
CREATE POLICY "Allow product updates" ON products
FOR UPDATE USING (true);

CREATE POLICY "Allow product inserts" ON products
FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow product deletes" ON products
FOR DELETE USING (true);
