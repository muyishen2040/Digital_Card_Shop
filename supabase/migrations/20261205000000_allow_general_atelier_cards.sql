-- Allow the three new Atelier Gouache General Cards (paper-lantern, heres-to-you, raise-a-glass).
-- Apply to the Digital Card Shop Supabase project before merging/deploying the app.
-- Preserve existing template slugs, access-token protection, expiration, quotas and RLS.
set local lock_timeout = '5s';
alter table public.card_instances
  drop constraint card_instances_template_slug_check,
  add constraint card_instances_template_slug_check
    check (template_slug in (
      'little-sunshine', 'same-sky', 'make-a-wish',
      'paper-lantern', 'heres-to-you', 'raise-a-glass',
      'city-postcard-hong-kong', 'city-postcard-taipei',
      'city-postcard-kyoto', 'city-postcard-seoul', 'city-postcard-paris',
      'city-postcard-san-francisco', 'city-postcard-singapore',
      'velvet-encore', 'birthday-bloom', 'golden-parcel',
      'another-orbit', 'birthday-record'
    ));
