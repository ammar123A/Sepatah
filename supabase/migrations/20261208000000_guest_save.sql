-- Per-wedding switch: guests may save their own photo / video wish to their phone. Off unless the couple asks.
alter table events add column guest_save boolean not null default false;

-- new column goes last so create or replace is allowed
create or replace view public_events as
  select slug, bride, groom, event_date, starts_at, ends_at, venue, address,
         window_start, window_end, default_lang, content, theme, rsvp, guest_save
  from events where published and expired_at is null;
revoke all on public_events from anon, authenticated;
grant select on public_events to anon, authenticated;
