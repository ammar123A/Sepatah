-- Demo wedding behind the website's sample links (/aina-hakim, /aina-hakim/tetamu).
-- Run in the Supabase SQL editor. Keeps the event id, theme artwork, frames and guestbook window.
update events set
  bride = 'Aina',
  groom = 'Hakim',
  event_date = '2027-03-27',
  starts_at = '2027-03-27 11:00+08',
  ends_at   = '2027-03-27 16:00+08',
  venue = 'Forest Valley Hall',
  address = 'Bandar Mahkota Cheras, 43200 Cheras, Selangor',
  published = true,
  rsvp = true,
  content = content || jsonb_build_object(
    'hosts', E'Encik Rahman bin Yusof\n&\nPuan Noraini binti Ismail',
    'aturcara', jsonb_build_array(
      jsonb_build_object('time', '11:00', 'item', 'Ketibaan tetamu'),
      jsonb_build_object('time', '12:30', 'item', 'Ketibaan pengantin'),
      jsonb_build_object('time', '13:00', 'item', 'Jamuan makan'),
      jsonb_build_object('time', '14:30', 'item', 'Sesi bergambar'),
      jsonb_build_object('time', '16:00', 'item', 'Majlis bersurai')),
    'contacts', jsonb_build_array(
      jsonb_build_object('name', 'Encik Rahman (bapa pengantin)', 'phone', '60123456789'),
      jsonb_build_object('name', 'Puan Noraini (ibu pengantin)', 'phone', '60123456780')),
    'music_path', '')
where slug = 'aina-hakim'
returning slug, bride, groom, event_date, window_start, window_end;
