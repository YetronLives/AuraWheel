-- School colors for the optional school theme, and a badge logo slot.
--
-- The app builds light and dark themes from primary_color and secondary_color,
-- and shows logo_url next to the school's name when one is set. Until a school
-- approves use of its logo, leave logo_url empty and the app shows initials.

ALTER TABLE public.schools DROP CONSTRAINT IF EXISTS schools_primary_color_hex;
ALTER TABLE public.schools ADD CONSTRAINT schools_primary_color_hex
  CHECK (primary_color IS NULL OR primary_color ~ '^#[0-9A-Fa-f]{6}$');

ALTER TABLE public.schools DROP CONSTRAINT IF EXISTS schools_secondary_color_hex;
ALTER TABLE public.schools ADD CONSTRAINT schools_secondary_color_hex
  CHECK (secondary_color IS NULL OR secondary_color ~ '^#[0-9A-Fa-f]{6}$');

ALTER TABLE public.schools DROP CONSTRAINT IF EXISTS schools_logo_url_https;
ALTER TABLE public.schools ADD CONSTRAINT schools_logo_url_https
  CHECK (logo_url IS NULL OR logo_url ~ '^https://');

-- The baseline pointed logo_url at athletics logos hot-linked from Wikimedia.
-- Those marks need each school's permission, so the app shows initials instead.
UPDATE public.schools
SET logo_url = NULL
WHERE logo_url LIKE 'https://upload.wikimedia.org/%';

-- Kennesaw State's institutional palette: KSU Gold (Pantone 123C) and Black,
-- per the university's brand standards. Athletics uses a different gold.
UPDATE public.schools
SET primary_color = '#FFC629', secondary_color = '#000000'
WHERE short_name = 'KSU';
