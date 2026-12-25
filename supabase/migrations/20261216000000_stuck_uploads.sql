-- Wishes that reached storage but never got finish_upload (the reply was lost and the guest never came back) stayed
-- 'uploading' forever, so the couple never saw them. The hourly `expire` run now calls finish_stuck() to make them live,
-- and pings Mato on Telegram through notify_admin() when a run fails.

-- Rows older than an hour, so a send still in progress (a slot lasts 30 min) is never touched.
-- Rows with no file stay 'uploading' (abandoned before the upload); expiry deletes them with the rest.
create function finish_stuck(p_at timestamptz default now()) returns int language plpgsql security definer set search_path = public as $$
declare n int; m int;
begin
  update wishes w set status = 'visible'
  where w.status = 'uploading' and w.created_at < p_at - interval '1 hour'
    and exists (select 1 from events e where e.id = w.event_id and e.expired_at is null)
    and exists (select 1 from storage.objects o where o.bucket_id = 'media' and o.name = w.path);
  get diagnostics n = row_count;
  update photos p set status = 'pending'
  where p.status = 'uploading' and p.created_at < p_at - interval '1 hour'
    and exists (select 1 from events e where e.id = p.event_id and e.expired_at is null)
    and exists (select 1 from storage.objects o where o.bucket_id = 'media' and o.name = p.path);
  get diagnostics m = row_count;
  return n + m;
end $$;

-- Same as 20261005000000_init.sql, plus: a row that is already live counts as done, so a retry after a lost reply
-- (or after finish_stuck got there first) tells the guest it was sent instead of failed.
create or replace function finish_upload(p_id uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  update wishes w set status = 'visible'
  where w.id = p_id and w.status = 'uploading'
    and exists (select 1 from storage.objects o where o.bucket_id = 'media' and o.name = w.path);
  if found then return; end if;
  update photos p set status = 'pending'
  where p.id = p_id and p.status = 'uploading'
    and exists (select 1 from storage.objects o where o.bucket_id = 'media' and o.name = p.path);
  if found then return; end if;
  if exists (select 1 from wishes where id = p_id and status = 'visible')
     or exists (select 1 from photos where id = p_id and status in ('pending', 'approved')) then return; end if;
  raise exception 'not_found';
end $$;

-- Telegram message to Mato, same vault secrets and pg_net call as submit_lead. Does nothing until they are set.
create function notify_admin(p_text text) returns void language plpgsql security definer set search_path = public as $$
declare v_token text; v_chat text;
begin
  select decrypted_secret into v_token from vault.decrypted_secrets where name = 'telegram_token';
  select decrypted_secret into v_chat from vault.decrypted_secrets where name = 'telegram_chat';
  if v_token is null or v_chat is null then return; end if;
  perform net.http_post(
    url := 'https://api.telegram.org/bot' || v_token || '/sendMessage',
    body := jsonb_build_object('chat_id', v_chat, 'disable_web_page_preview', true, 'text', left(p_text, 4000)),
    headers := '{"Content-Type": "application/json"}'::jsonb);
end $$;

revoke execute on function finish_stuck, notify_admin from public, anon, authenticated;
grant execute on function finish_stuck, notify_admin to service_role;
-- create or replace keeps grants, but restate them so this file is safe to run on its own
revoke execute on function finish_upload from public;
grant execute on function finish_upload to anon, authenticated;
