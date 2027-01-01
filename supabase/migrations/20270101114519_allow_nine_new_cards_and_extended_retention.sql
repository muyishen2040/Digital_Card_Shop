-- Expand card_instances access window (24h..366d) and allow all 58 published card slugs.

ALTER TABLE public.card_instances
  DROP CONSTRAINT IF EXISTS card_access_window,
  DROP CONSTRAINT IF EXISTS card_instances_template_slug_check;

ALTER TABLE public.card_instances
  ADD CONSTRAINT card_access_window
    CHECK (
      expires_at >= (available_at + interval '24 hours')
      AND expires_at <= (available_at + interval '366 days')
    ),
  ADD CONSTRAINT card_instances_template_slug_check
    CHECK (
      template_slug = ANY (ARRAY[
        'little-sunshine'::text,
        'same-sky'::text,
        'make-a-wish'::text,
        'paper-lantern'::text,
        'heres-to-you'::text,
        'raise-a-glass'::text,
        'sunlit-shutters'::text,
        'firefly-jar'::text,
        'rainy-window'::text,
        'paper-boat'::text,
        'brass-compass'::text,
        'between-the-pages'::text,
        'morning-pour'::text,
        'sun-prism'::text,
        'city-postcard-hong-kong'::text,
        'city-postcard-taipei'::text,
        'city-postcard-kyoto'::text,
        'city-postcard-seoul'::text,
        'city-postcard-paris'::text,
        'city-postcard-san-francisco'::text,
        'city-postcard-singapore'::text,
        'city-postcard-tokyo'::text,
        'city-postcard-london'::text,
        'city-postcard-venice'::text,
        'city-postcard-new-york'::text,
        'city-postcard-vancouver'::text,
        'city-postcard-santorini'::text,
        'city-postcard-amalfi'::text,
        'city-postcard-sydney'::text,
        'city-postcard-prague'::text,
        'city-postcard-barcelona'::text,
        'velvet-encore'::text,
        'birthday-bloom'::text,
        'golden-parcel'::text,
        'another-orbit'::text,
        'birthday-record'::text,
        'patisserie-box'::text,
        'birthday-sparkler'::text,
        'instant-keepsake'::text,
        'festive-cracker'::text,
        'music-box'::text,
        'wish-balloons'::text,
        'starlight-globe'::text,
        'birthday-pinata'::text,
        'cake-ribbon-pull'::text,
        'lucky-year-ticket'::text,
        'peek-a-boo-cat'::text,
        'otters-pearl'::text,
        'teacup-red-panda'::text,
        'shiba-mailman'::text,
        'lily-pad-frog'::text,
        'capybara-onsen'::text,
        'baker-bunny'::text,
        'pigeon-post'::text,
        'penguin-slide'::text,
        'hedgehog-hug'::text,
        'hamster-stash'::text,
        'snail-mail'::text
      ])
    );
