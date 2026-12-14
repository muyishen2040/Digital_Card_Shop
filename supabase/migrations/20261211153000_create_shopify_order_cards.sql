-- Add Shopify order-fulfillment idempotency table.
-- RLS stays enabled with zero public grants; only privileged service functions access this table.

set local lock_timeout = '5s';

create table if not exists public.shopify_order_cards (
  shopify_order_id bigint not null,
  line_item_id bigint not null,
  item_index integer not null check (item_index >= 0),
  shopify_order_name text,
  template_slug text not null,
  card_instance_id uuid not null references public.card_instances(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (shopify_order_id, line_item_id, item_index)
);

comment on table public.shopify_order_cards is
  'Idempotency ledger mapping each paid Shopify order line-item unit to its created card_instances row. Never stores plaintext bearer tokens.';

alter table public.shopify_order_cards enable row level security;
revoke all on table public.shopify_order_cards from public, anon, authenticated;
