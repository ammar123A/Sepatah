-- Booking enquiries from the landing form (/#tempah). One wedding a day: a date is taken once it has an event
-- or a confirmed lead. Every new lead pings Mato on Telegram (vault secrets telegram_token + telegram_chat, see README).

create extension if not exists pg_net with schema extensions; -- creates the net schema the Telegram ping uses

create table leads (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 80),
  phone text not null check (length(phone) between 7 and 20),
  event_date date not null,
  event_time time,
  package text not null check (package in ('guestbook', 'complete', 'premium')),
  frames int check (frames between 1 and 5),
  addons text[] not null default '{}' check (addons <@ array['frame', 'rsvp']),
  location text not null check (length(location) between 1 and 200),
  pax int check (pax between 1 and 5000),
  status text not null default 'new' check (status in ('new', 'confirmed', 'declined')),
  created_at timestamptz not null default now()
);
create index on leads (event_date) where status = 'confirmed';

alter table leads enable row level security;
create policy admin_all on leads for all to authenticated using (is_admin()) with check (is_admin());
revoke all on leads from anon;
grant select, insert, update, delete on leads to authenticated;

-- Only a yes/no goes out: who booked, and how many dates are taken, stay private
create function date_booked(d date) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from events where event_date = d)
      or exists (select 1 from leads where event_date = d and status = 'confirmed')
$$;

-- Phone as typed → 60123456789, same rule as intl() in src/invite.js
create function phone_intl(p text) returns text language sql immutable as $$
  select regexp_replace(regexp_replace(coalesce(p, ''), '\D', '', 'g'), '^0', '60')
$$;

create or replace function submit_lead(p_name text, p_phone text, p_date date, p_time time, p_package text, p_frames int,
                            p_addons text[], p_location text, p_pax int)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_wa text := phone_intl(p_phone);
  v_token text;
  v_chat text;
begin
  if p_date is null or p_date < (now() at time zone 'Asia/Kuala_Lumpur')::date then raise exception 'bad_date'; end if;
  if length(v_wa) not between 7 and 15 then raise exception 'bad_phone'; end if;
  if date_booked(p_date) then raise exception 'booked'; end if;
  -- ponytail: anyone can post, so cap by phone and overall; add a captcha if the global cap starts blocking real leads
  if (select count(*) from leads where phone_intl(phone) = v_wa and created_at > now() - interval '1 hour') >= 3
     or (select count(*) from leads where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'rate_limited';
  end if;

  insert into leads (name, phone, event_date, event_time, package, frames, addons, location, pax)
  values (trim(p_name), trim(p_phone), p_date, p_time, p_package,
          case when p_package = 'guestbook' then null else p_frames end,
          coalesce(p_addons, '{}'), trim(p_location), p_pax);

  select decrypted_secret into v_token from vault.decrypted_secrets where name = 'telegram_token';
  select decrypted_secret into v_chat from vault.decrypted_secrets where name = 'telegram_chat';
  if v_token is null or v_chat is null then return; end if; -- not set up yet: the lead is still in admin
  -- pg_net sends after commit; plain text (no parse_mode), so names need no escaping.
  -- A failed ping must never lose the lead, so its error is caught and the lead is kept.
  begin
  perform net.http_post(
    url := 'https://api.telegram.org/bot' || v_token || '/sendMessage',
    body := jsonb_build_object('chat_id', v_chat, 'disable_web_page_preview', true, 'text', concat_ws(e'\n',
      'New Sepatah lead',
      'Name: ' || trim(p_name),
      'Phone: ' || trim(p_phone) || '  https://wa.me/' || v_wa,
      'Date: ' || to_char(p_date, 'Dy DD Mon YYYY') || coalesce(', ' || to_char(p_time, 'HH12:MI AM'), ''),
      'Package: ' || initcap(p_package) || case when p_package <> 'guestbook' and p_frames is not null then ' (' || p_frames || ' frames)' else '' end,
      'Add-ons: ' || coalesce(nullif(array_to_string(p_addons, ', '), ''), 'none'),
      'Location: ' || trim(p_location),
      'Pax: ' || coalesce(p_pax::text, '-'))),
    headers := '{"Content-Type": "application/json"}'::jsonb
  );
  exception when others then
    raise warning 'telegram ping failed: %', sqlerrm;
  end;
end $$;

revoke execute on function phone_intl, date_booked, submit_lead from public;
grant execute on function date_booked, submit_lead to anon, authenticated;
