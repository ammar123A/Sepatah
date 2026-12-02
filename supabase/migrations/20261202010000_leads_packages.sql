-- Leads follow the price list: packages Asas / Kenangan / Lengkap, an hour range for the majlis, and printed QR frames
-- (up to 30 in Kenangan and Lengkap, more with the "extra frames" add-on). Add-ons: 'rsvp' (Asas, Kenangan; Lengkap has it)
-- and 'frame' = extra frames (Kenangan, Lengkap).

alter table leads drop constraint leads_package_check;
update leads set package = case package when 'guestbook' then 'asas' when 'complete' then 'kenangan' when 'premium' then 'lengkap' else package end;
alter table leads add constraint leads_package_check check (package in ('asas', 'kenangan', 'lengkap'));

alter table leads drop constraint leads_frames_check;
alter table leads add constraint leads_frames_check check (frames between 1 and 300);

alter table leads rename column event_time to start_time;
alter table leads add column end_time time;
alter table leads add constraint leads_time_check check (end_time > start_time);

drop function submit_lead(text, text, date, time, text, int, text[], text, int);

create function submit_lead(p_name text, p_phone text, p_date date, p_start time, p_end time, p_package text, p_frames int,
                            p_addons text[], p_location text, p_pax int)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_wa text := phone_intl(p_phone);
  v_prints boolean := p_package in ('kenangan', 'lengkap');
  v_addons text[];
  v_token text;
  v_chat text;
begin
  if p_date is null or p_date < (now() at time zone 'Asia/Kuala_Lumpur')::date then raise exception 'bad_date'; end if;
  if length(v_wa) not between 7 and 15 then raise exception 'bad_phone'; end if;
  if p_end <= p_start then raise exception 'bad_time'; end if;
  -- keep only the add-ons this package can take, so the lead never shows a combination that isn't sold
  v_addons := array(select a from unnest(coalesce(p_addons, '{}')) a
                    where (a = 'rsvp' and p_package <> 'lengkap') or (a = 'frame' and v_prints));
  if v_prints and (p_frames is null or p_frames < 1 or (p_frames > 30 and not 'frame' = any (v_addons))) then raise exception 'bad_frames'; end if;
  if date_booked(p_date) then raise exception 'booked'; end if;
  -- ponytail: anyone can post, so cap by phone and overall; add a captcha if the global cap starts blocking real leads
  if (select count(*) from leads where phone_intl(phone) = v_wa and created_at > now() - interval '1 hour') >= 3
     or (select count(*) from leads where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'rate_limited';
  end if;

  insert into leads (name, phone, event_date, start_time, end_time, package, frames, addons, location, pax)
  values (trim(p_name), trim(p_phone), p_date, p_start, p_end, p_package,
          case when v_prints then p_frames end, v_addons, trim(p_location), p_pax);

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
      'Date: ' || to_char(p_date, 'Dy DD Mon YYYY')
        || coalesce(', ' || ltrim(to_char(p_start, 'HH12 AM'), '0'), '') || coalesce(' to ' || ltrim(to_char(p_end, 'HH12 AM'), '0'), ''),
      'Package: ' || initcap(p_package) || case when v_prints then ' (' || p_frames || ' frames)' else '' end,
      'Add-ons: ' || coalesce(nullif(array_to_string(array(
        select case a when 'rsvp' then 'Invitation & RSVP' else 'Extra frames' end from unnest(v_addons) a), ', '), ''), 'none'),
      'Location: ' || trim(p_location),
      'Pax: ' || coalesce(p_pax::text, '-'))),
    headers := '{"Content-Type": "application/json"}'::jsonb
  );
  exception when others then
    raise warning 'telegram ping failed: %', sqlerrm;
  end;
end $$;

revoke execute on function submit_lead from public;
grant execute on function submit_lead to anon, authenticated;
