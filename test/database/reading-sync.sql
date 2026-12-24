-- Run as postgres on a test database. Each call below runs as a Data API role.
begin;
set local plpgsql.check_asserts = on;
insert into auth.users (id) values
  ('00000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000002');

do $test$
declare
  a constant uuid := '00000000-0000-4000-8000-000000000001';
  b constant uuid := '00000000-0000-4000-8000-000000000002';
  first_op constant uuid := '20000000-0000-4000-8000-000000000001';
  resolution_op uuid;
  finish_op constant uuid := '20000000-0000-4000-8000-000000000002';
  first_copy constant uuid := '10000000-0000-4000-8000-000000000001';
  books constant jsonb := '[
    {"id":"10000000-0000-4000-8000-000000000001","action":"save","state":"reading","position":1,
     "book":{"title":"Sample","pages":null,"percent":32.75,"startDate":"2026-01-02","mark":2,"active":true,
             "author":"Example","series":"Series","volume":"1.5","goodreadsId":"321","rating":4,
             "design":{"color":"Ocean","symbol":"Peak","accent":"Mint","type":"Pixel","pattern":"Plain","trim":"Gilt"}}},
    {"id":"10000000-0000-4000-8000-000000000002","action":"save","state":"reading","position":0,
     "book":{"title":"Sample","pages":320,"currentPage":72}}
  ]';
  finish constant jsonb := '[{"id":"10000000-0000-4000-8000-000000000001","action":"finish","position":0,"endDate":"2026-01-05"}]';
  removal constant jsonb := '[{"id":"10000000-0000-4000-8000-000000000001","action":"delete"}]';
  reader uuid;
  other_reader uuid;
  attempt text;
  invalid jsonb;
  change jsonb;
  rev bigint;
begin
  set local role anon;
  begin
    perform public.apply_reading_change(a, first_op, 0, books);
    raise exception 'anonymous write succeeded';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from public.reading_copies;
    raise exception 'anonymous read succeeded';
  exception when insufficient_privilege then null;
  end;

  foreach attempt in array array[
    'insert into public.reading_copies(reader_id,id) values ($1,gen_random_uuid())',
    'update public.reading_copies set position=42 where reader_id=$1',
    'delete from public.reading_copies where reader_id=$1'
  ] loop
    begin
      execute attempt using a;
      raise exception 'anonymous access succeeded: %', attempt;
    exception when insufficient_privilege then null;
    end;
  end loop;
  set local role authenticated;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', a, 'is_anonymous', true)::text, true);
  assert not public.can_sync();
  begin
    perform public.apply_reading_change(a, first_op, 0, books);
    raise exception 'anonymous auth user wrote data';
  exception when insufficient_privilege then null;
  end;

  -- Use the same copy and operation IDs in two independent libraries.
  foreach reader in array array[a,b] loop
    perform set_config('request.jwt.claims', jsonb_build_object('sub', reader, 'role', 'authenticated')::text, true);
    assert public.can_sync();
    assert (select count(*) = 0 from public.reading_copies);
    rev := public.apply_reading_change(reader, first_op, 0, books, 25);
    assert rev = 1;
    assert public.apply_reading_change(reader, first_op, 0, books, 25) = rev;
    assert (select count(*) = 2 and bool_and(reader_id = reader) from public.reading_copies);
    assert (select count(*) = 1 and min(milestone_cm) = 25 from public.reading_libraries);
  end loop;

  foreach reader in array array[a,b] loop
    other_reader := case when reader = a then b else a end;
    perform set_config('request.jwt.claims', jsonb_build_object('sub', reader, 'role', 'authenticated')::text, true);
    assert not exists (select from public.reading_copies where reader_id = other_reader);
    assert not exists (select from public.reading_libraries where reader_id = other_reader);
    foreach attempt in array array[
      'insert into public.reading_copies(reader_id,id) values ($1,gen_random_uuid())',
      'update public.reading_copies set position=42 where reader_id=$1',
      'delete from public.reading_copies where reader_id=$1',
      'update public.reading_libraries set revision=100 where reader_id=$1',
      'delete from public.reading_libraries where reader_id=$1',
      'select * from reading_private.receipts'
    ] loop
      begin
        execute attempt using other_reader;
        raise exception 'direct access succeeded: %', attempt;
      exception when insufficient_privilege then null;
      end;
    end loop;
    foreach change in array array[books, finish, removal] loop
      begin
        perform public.apply_reading_change(other_reader, gen_random_uuid(), 1, change);
        raise exception 'cross-account write succeeded';
      exception when insufficient_privilege then null;
      end;
    end loop;
    begin
      update public.reading_copies set revision=42 where reader_id=reader;
      raise exception 'direct revision write succeeded';
    exception when insufficient_privilege then null;
    end;
  end loop;

  perform set_config('request.jwt.claims', jsonb_build_object('sub', a, 'role', 'authenticated')::text, true);
  begin
    perform public.apply_reading_change(a, first_op, 1, removal);
    raise exception 'reused operation id with different input';
  exception when sqlstate 'PT409' then null;
  end;
  begin
    perform public.apply_reading_change(a, gen_random_uuid(), 1,
      finish || jsonb_build_array(jsonb_set(books->1, '{book,currentPage}', '321')));
    raise exception 'invalid progress accepted';
  exception when check_violation then null;
  end;
  assert (select revision = 1 from public.reading_libraries), 'partial batch committed';

  foreach invalid in array array[
    '{"percent":100.01}', '{"currentPage":12}', '{"endDate":"2026-01-03"}',
    '{"pages":0}', '{"title":""}', '{"author":42}', '{"design":{}}',
    '{"isbn":"invalid"}', '{"volume":"Part 2"}', '{"active":"yes"}', '{"rating":6}'
  ]::jsonb[] loop
    begin
      perform public.apply_reading_change(a, gen_random_uuid(), 1,
        jsonb_build_array(jsonb_set(books->0, '{book}', (books->0->'book') || invalid)));
      raise exception 'invalid book accepted: %', invalid;
    exception when check_violation then null;
    end;
  end loop;
  rev := public.apply_reading_change(a, finish_op, 1, finish, 40);
  assert rev = 2;
  assert public.apply_reading_change(a, finish_op, 1, finish, 40) = 2;
  assert (select count(*) = 1 from public.reading_copies where state = 'finished');
  assert (select book = ((books->0->'book') - array['percent','active','mark']) || '{"endDate":"2026-01-05"}'::jsonb
          and revision = 2 and position = 0 from public.reading_copies where id = first_copy);
  begin
    perform public.apply_reading_change(a, gen_random_uuid(), 1, books);
    raise exception 'stale save accepted';
  exception when sqlstate 'PT409' then null;
  end;
  begin
    perform public.apply_reading_change(a, gen_random_uuid(), 2, finish);
    raise exception 'second finish accepted';
  exception when sqlstate 'PT409' then null;
  end;

  begin
    perform public.apply_reading_change(a, gen_random_uuid(), 2, '[]', 0);
    raise exception 'reset left a finished book behind';
  exception when sqlstate 'PT409' then null;
  end;

  rev := public.apply_reading_change(a, gen_random_uuid(), 2, removal);
  assert rev = 3;
  assert public.apply_reading_change(a, finish_op, 1, finish, 40) = 2;
  assert public.apply_reading_change(a, first_op, 0, books, 25) = 1;
  begin
    perform public.apply_reading_change(a, gen_random_uuid(), 3, books);
    raise exception 'save revived deleted copy';
  exception when sqlstate 'PT409' then null;
  end;
  assert (select state='deleted' and revision=3 and book is null from public.reading_copies where id=first_copy);
  assert (select revision=3 and milestone_cm=40 from public.reading_libraries);
  assert (select count(*)=1 from public.reading_copies where state='reading' and book->>'currentPage'='72');

  change := jsonb_build_array(jsonb_set(books->0, '{action}', '"resolve"'));
  begin
    perform public.apply_reading_change(a, gen_random_uuid(), 3, change);
    raise exception 'resolve revived deletion';
  exception when sqlstate 'PT409' then null;
  end;

  -- Restore needs the latest revision and an explicit choice. A reset preserves bookmarks.
  rev := public.apply_reading_change(a, gen_random_uuid(), 3,
    '[{"id":"10000000-0000-4000-8000-000000000001","action":"restore","state":"finished","position":0,
       "book":{"title":"Sample","pages":null,"endDate":"2026-01-05"}}]', 15);
  assert rev=4 and (select milestone_cm=40 from public.reading_libraries);
  rev := public.apply_reading_change(a, gen_random_uuid(), 4, removal, 0);
  assert (select milestone_cm=0 from public.reading_libraries);
  rev := public.apply_reading_change(a, gen_random_uuid(), 5,
    jsonb_build_array(jsonb_set(books->1, '{book,currentPage}', '51')));
  assert rev=6 and (select count(*)=1 from public.reading_copies
    where revision>5 and state='reading' and book->>'currentPage'='51');
  begin
    perform public.apply_reading_change(a, gen_random_uuid(), 5, jsonb_build_array(books->1));
    raise exception 'stale progress overwrote a correction';
  exception when sqlstate 'PT409' then null;
  end;
  assert (select book->>'currentPage'='51' from public.reading_copies where state='reading');

  rev := public.apply_reading_change(a, gen_random_uuid(), 6,
    jsonb_build_array(jsonb_set(books->0, '{action}', '"restore"')));
  assert public.apply_reading_change(a, gen_random_uuid(), rev, finish) = 8;
  resolution_op := gen_random_uuid();
  assert public.apply_reading_change(a, resolution_op, 8, change) = 9;
  assert public.apply_reading_change(a, resolution_op, 8, change) = 9;
  assert (select count(*)=1 from public.reading_copies where id=first_copy
    and state='reading' and book=books->0->'book' and revision=9);
  begin
    perform public.apply_reading_change(a, gen_random_uuid(), 8, finish);
    raise exception 'stale finish overwrote resolution';
  exception when sqlstate 'PT409' then null;
  end;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', b, 'role', 'authenticated')::text, true);
  assert (select revision=1 and milestone_cm=25 from public.reading_libraries);
  assert (select book->>'percent'='32.75' and revision=1 from public.reading_copies where id=first_copy);
end
$test$;
rollback;
