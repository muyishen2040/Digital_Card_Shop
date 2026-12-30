-- Allow nine Cute Animal cards (peek-a-boo-cat, otters-pearl, teacup-red-panda, shiba-mailman, lily-pad-frog, capybara-onsen, baker-bunny, pigeon-post, penguin-slide).
-- Apply to the Digital Card Shop Supabase project before merging/deploying the app.
-- Preserve existing template slugs, access-token protection, expiration, quotas and RLS.
set local lock_timeout = '5s';
alter table public.card_instances
  drop constraint card_instances_template_slug_check,
  add constraint card_instances_template_slug_check
    check (template_slug in (
      'little-sunshine', 'same-sky', 'make-a-wish',
      'paper-lantern', 'heres-to-you', 'raise-a-glass',
      'sunlit-shutters', 'firefly-jar', 'rainy-window',
      'paper-boat', 'brass-compass',
      'city-postcard-hong-kong', 'city-postcard-taipei',
      'city-postcard-kyoto', 'city-postcard-seoul', 'city-postcard-paris',
      'city-postcard-san-francisco', 'city-postcard-singapore',
      'city-postcard-tokyo', 'city-postcard-london', 'city-postcard-venice',
      'city-postcard-new-york', 'city-postcard-vancouver', 'city-postcard-santorini',
      'city-postcard-amalfi', 'city-postcard-sydney', 'city-postcard-prague',
      'city-postcard-barcelona',
      'velvet-encore', 'birthday-bloom', 'golden-parcel',
      'another-orbit', 'birthday-record',
      'patisserie-box', 'birthday-sparkler', 'instant-keepsake',
      'festive-cracker', 'music-box', 'wish-balloons', 'starlight-globe',
      'peek-a-boo-cat', 'otters-pearl', 'teacup-red-panda',
      'shiba-mailman', 'lily-pad-frog', 'capybara-onsen',
      'baker-bunny', 'pigeon-post', 'penguin-slide'
    ));
