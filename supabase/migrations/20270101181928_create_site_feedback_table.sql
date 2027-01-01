CREATE TABLE IF NOT EXISTS public.site_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic text NOT NULL CHECK (topic IN ('card-idea', 'feedback')),
  message text NOT NULL CHECK (char_length(message) BETWEEN 1 AND 1500),
  reply_email text NULL CHECK (reply_email IS NULL OR char_length(reply_email) <= 120),
  origin text NULL CHECK (origin IS NULL OR char_length(origin) <= 200),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.site_feedback ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.site_feedback FROM anon, authenticated;
