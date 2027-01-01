alter table public.trackers
  add column budget_cents bigint check (budget_cents between 1 and 99999999900);
