-- The shopper's budget is no longer asked (Alvaro, 2026-12-22). How soon they need a
-- car and their down payment stay, as questions they can skip.
alter table app.leads
  drop column total,
  drop column insurance,
  drop column gas,
  alter column timing drop not null;
