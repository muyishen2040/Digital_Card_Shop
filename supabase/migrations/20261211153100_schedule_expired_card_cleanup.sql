-- Enable pg_cron and schedule daily cleanup of expired card instances and creation counters (04:00 UTC).
-- Replaces Vercel Cron once the storefront moves fully to Shopify + Supabase.

create extension if not exists pg_cron with schema extensions;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'delete-expired-card-instances') then
    perform cron.unschedule('delete-expired-card-instances');
  end if;
  perform cron.schedule(
    'delete-expired-card-instances',
    '0 4 * * *',
    $job$
      delete from public.card_instances where expires_at <= now();
      delete from public.card_creation_counters where expires_at <= now();
    $job$
  );
end $$;
