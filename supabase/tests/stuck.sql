-- Runnable check for finish_stuck and the relaxed finish_upload. Paste into the SQL editor; changes are rolled back.
-- Prints "stuck ok" on success, raises an assertion error otherwise.
begin;
do $$
declare
  ev events;
  old timestamptz := now() - interval '2 hours';
  w_old uuid; w_new uuid; w_nofile uuid; p_old uuid;
  failed text;
begin
  insert into events (slug, bride, groom, event_date, window_start, window_end)
  values ('zz-stuck-test', 'A', 'B', '2026-12-01', now() - interval '1 day', now() + interval '1 day') returning * into ev;
  insert into wishes (event_id, source, path, status, created_at) values (ev.id, 'event', 'zz/s1.mp4', 'uploading', old) returning id into w_old;
  insert into wishes (event_id, source, path, status) values (ev.id, 'event', 'zz/s2.mp4', 'uploading') returning id into w_new;
  insert into wishes (event_id, source, path, status, created_at) values (ev.id, 'event', 'zz/s3.mp4', 'uploading', old) returning id into w_nofile;
  insert into photos (event_id, path, status, created_at) values (ev.id, 'zz/s4.jpg', 'uploading', old) returning id into p_old;
  insert into storage.objects (bucket_id, name) values ('media', 'zz/s1.mp4'), ('media', 'zz/s2.mp4'), ('media', 'zz/s4.jpg');

  assert finish_stuck() = 2, 'old wish + old photo with files';
  assert (select status from wishes where id = w_old) = 'visible', 'stuck wish with file: visible';
  assert (select status from photos where id = p_old) = 'pending', 'stuck photo with file: pending (still needs approval)';
  assert (select status from wishes where id = w_new) = 'uploading', 'recent send left alone';
  assert (select status from wishes where id = w_nofile) = 'uploading', 'no file: left alone';
  assert finish_stuck() = 0, 'second run changes nothing';

  perform finish_upload(w_old);  -- already live: no error
  perform finish_upload(p_old);
  begin perform finish_upload(w_nofile); failed := 'none'; exception when others then failed := sqlerrm; end;
  assert failed = 'not_found', 'no file: still not_found';

  update events set expired_at = now() where id = ev.id;
  update wishes set created_at = old where id = w_new;
  assert finish_stuck() = 0, 'expired event: skipped';

  assert not has_function_privilege('anon', 'finish_stuck(timestamptz)', 'execute'), 'anon cannot call finish_stuck';
  assert not has_function_privilege('anon', 'notify_admin(text)', 'execute'), 'anon cannot call notify_admin';
  raise notice 'stuck ok';
end $$;
rollback;
