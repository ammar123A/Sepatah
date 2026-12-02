-- Runnable check for booking leads. Paste into the SQL editor; changes are rolled back.
-- Prints "leads ok" on success, raises an assertion error otherwise.
begin;
do $$
declare
  d date := current_date + 4000; -- far out, so no real booking sits on it
  l leads;
  procedure_err text;
begin
  delete from leads where created_at > now() - interval '1 hour'; -- rolled back; keeps the rate limit from tripping on real leads

  assert not date_booked(d), 'free date';
  perform submit_lead('Aina', '012-345 6789', d, '11:00', '16:00', 'asas', 12, array['rsvp', 'frame'], 'Shah Alam', 300);
  select * into l from leads where event_date = d;
  assert l.status = 'new' and l.frames is null, 'asas lead saved without frames';
  assert l.addons = array['rsvp'], 'asas keeps rsvp, drops extra frames';
  assert l.start_time = '11:00' and l.end_time = '16:00', 'hours saved';
  assert not date_booked(d), 'a new lead does not block the date';

  update leads set status = 'confirmed' where id = l.id;
  assert date_booked(d), 'a confirmed lead blocks the date';
  begin
    perform submit_lead('Other', '0199999999', d, null, null, 'kenangan', 2, '{}', 'KL', null);
    assert false, 'booked date should raise';
  exception when raise_exception then
    assert sqlerrm = 'booked', 'booked date raised ' || sqlerrm;
  end;

  insert into events (slug, bride, groom, event_date, window_start, window_end)
  values ('zz-lead', 'A', 'B', d + 1, now(), now() + interval '1 hour');
  assert date_booked(d + 1), 'an event blocks its date';

  foreach procedure_err in array array['bad_date', 'bad_time', 'bad_frames'] loop
    begin
      case procedure_err
        when 'bad_date' then perform submit_lead('X', '0188888888', current_date - 1, null, null, 'lengkap', 1, '{}', 'KL', null);
        when 'bad_time' then perform submit_lead('X', '0188888888', d + 5, '16:00', '11:00', 'asas', null, '{}', 'KL', null);
        when 'bad_frames' then perform submit_lead('X', '0188888888', d + 5, null, null, 'kenangan', 31, '{}', 'KL', null);
      end case;
      assert false, procedure_err || ' should raise';
    exception when raise_exception then
      assert sqlerrm = procedure_err, procedure_err || ' raised ' || sqlerrm;
    end;
  end loop;

  perform submit_lead('Aina', '+60 12-345 6789', d + 2, null, null, 'kenangan', 30, '{}', 'KL', null);
  perform submit_lead('Aina', '60123456789', d + 3, null, null, 'lengkap', 50, array['frame', 'rsvp'], 'KL', null);
  select * into l from leads where event_date = d + 3;
  assert l.frames = 50 and l.addons = array['frame'], 'lengkap: extra frames lift the cap, rsvp is dropped (included)';
  begin
    perform submit_lead('Aina', '0123456789', d + 4, null, null, 'kenangan', 1, '{}', 'KL', null);
    assert false, '4th lead from one phone in an hour should raise';
  exception when raise_exception then
    assert sqlerrm = 'rate_limited', 'rate limit raised ' || sqlerrm;
  end;

  raise notice 'leads ok';
end $$;
rollback;
