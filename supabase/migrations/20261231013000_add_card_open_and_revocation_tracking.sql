-- Track first-open notifications and order cancellation/refund revocations on shopify_order_cards.
-- Allows card_instances rows to be deleted on revocation while preserving the order-card tombstone row
-- so replayed webhooks never recreate revoked cards.
-- RLS remains enabled with zero public grants.

set local lock_timeout = '5s';

alter table public.shopify_order_cards
  alter column card_instance_id drop not null,
  drop constraint if exists shopify_order_cards_card_instance_id_fkey,
  add constraint shopify_order_cards_card_instance_id_fkey
    foreign key (card_instance_id) references public.card_instances(id) on delete set null,
  add column if not exists card_title text,
  add column if not exists buyer_email text,
  add column if not exists first_opened_at timestamptz,
  add column if not exists revoked_at timestamptz,
  add column if not exists revoked_reason text;

create index if not exists idx_shopify_order_cards_card_instance_id
  on public.shopify_order_cards (card_instance_id)
  where card_instance_id is not null;
