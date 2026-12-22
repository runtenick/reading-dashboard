-- The pilot grants sync to every signed-in, non-anonymous reader. Keep this
-- decision separate from the ownership checks and from the user's identity.
create function public.can_sync() returns boolean
language sql stable security invoker set search_path = '' as $$
  select auth.uid() is not null
    and not coalesce((auth.jwt()->>'is_anonymous')::boolean, false)
$$;
revoke all on function public.can_sync() from public, anon, authenticated;
grant execute on function public.can_sync() to authenticated;

create schema reading_private;
revoke all on schema reading_private from public, anon, authenticated;
grant usage on schema reading_private to authenticated;

create table public.reading_libraries (
  reader_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null default 0 check (revision >= 0),
  milestone_cm integer not null default 0
    check (milestone_cm in (0,10,15,25,40,60,85,120,170,200,250,305,400,550,1000))
);

-- Keep the app's book format (without id). Never store the reader, revision
-- or copy ID inside the document. A deleted copy retains only its identity and revision.
create table public.reading_copies (
  reader_id uuid not null references public.reading_libraries on delete cascade,
  id uuid not null,
  revision bigint not null check (revision > 0),
  state text not null check (state in ('reading','finished','deleted')),
  position integer check (position >= 0),
  book jsonb,
  primary key (reader_id, id),
  check (case when state = 'deleted' then book is null and position is null
         else book is not null and position is not null and jsonb_typeof(book) = 'object' end),
  check (book is null or (
    book - array['title','pages','currentPage','percent','startDate','endDate','mark','active',
                 'author','series','volume','isbn','goodreadsId','goodreadsTitle','rating','manual','design'] = '{}'
    and jsonb_typeof(book->'title') = 'string' and length(btrim(book->>'title')) between 1 and 120
    and (book->'pages' = 'null' or (jsonb_typeof(book->'pages') = 'number'
      and book->>'pages' ~ '^[0-9]+$' and (book->>'pages')::integer between 1 and 10000))
    and (book - 'pages') = jsonb_strip_nulls(book - 'pages')
  ) is true),
  check (case state
    when 'reading' then (
      not book ? 'endDate' and (book ? 'currentPage') <> (book ? 'percent')
      and case when book ? 'currentPage' then
        jsonb_typeof(book->'currentPage') = 'number' and book->>'currentPage' ~ '^[0-9]+$'
        and (book->>'currentPage')::integer between 0 and (book->>'pages')::integer
      else jsonb_typeof(book->'percent') = 'number' and (book->>'percent')::numeric between 0 and 100
        and (book->>'percent')::numeric = round((book->>'percent')::numeric, 2) end
    ) is true
    when 'finished' then not book ?| array['currentPage','percent','active','mark']
    else true end),
  check (not book ? 'startDate' or (book->>'startDate' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
    and (book->>'startDate')::date is not null)),
  check (not book ? 'endDate' or (book->>'endDate' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
    and (book->>'endDate')::date is not null)),
  check ((book->>'startDate')::date <= (book->>'endDate')::date),
  check (not book ? 'author' or (jsonb_typeof(book->'author') = 'string' and btrim(book->>'author') <> '')),
  check (not book ? 'series' or (jsonb_typeof(book->'series') = 'string' and length(btrim(book->>'series')) between 1 and 80)),
  check (not book ? 'volume' or (book ? 'series' and jsonb_typeof(book->'volume') = 'string'
    and book->>'volume' ~ '^[0-9]+([.][0-9]+)?$')),
  check (not book ? 'isbn' or (jsonb_typeof(book->'isbn') = 'string'
    and book->>'isbn' ~ '^([0-9]{9}[0-9X]|[0-9]{13})$')),
  check (not book ? 'goodreadsId' or (jsonb_typeof(book->'goodreadsId') = 'string'
    and book->>'goodreadsId' ~ '^[1-9][0-9]*$')),
  check (not book ? 'goodreadsTitle' or (jsonb_typeof(book->'goodreadsTitle') = 'string'
    and btrim(book->>'goodreadsTitle') <> '')),
  check (jsonb_typeof(book->'manual') = 'boolean'),
  check (jsonb_typeof(book->'active') = 'boolean'),
  check (jsonb_typeof(book->'mark') = 'number' and book->>'mark' ~ '^[0-9]+$'),
  check (not book ? 'rating' or (jsonb_typeof(book->'rating')='number'
    and (book->>'rating')::numeric > 0 and (book->>'rating')::numeric <= 5)),
  check (not book ? 'design' or (
    book->'design'->>'color' in ('Ember','Violet','Honey','Lagoon','Ocean','Moss','Rose','Midnight')
    and book->'design'->>'symbol' in ('Orbit','Peak','Flame','Waves','Star','Leaf','Moon','Crystal')
    and book->'design'->>'accent' in ('Gold','Ivory','Mint','Peach','Sky')
    and book->'design'->>'type' in ('Pixel','Serif','Bold')
    and book->'design'->>'pattern' in ('Hills','Stars','Diamonds','Plain')
    and book->'design'->>'trim' in ('Bands','Gilt','Simple')
  ) is true)
);
create index reading_changes on public.reading_copies (reader_id, revision, id);

-- Only a fingerprint and the original acknowledgement survive a retry or deletion.
create table reading_private.receipts (
  reader_id uuid not null references public.reading_libraries on delete cascade,
  operation_id uuid not null,
  fingerprint bytea not null,
  revision bigint not null,
  primary key (reader_id, operation_id)
);

alter table public.reading_libraries enable row level security;
alter table public.reading_copies enable row level security;
alter table reading_private.receipts enable row level security;
revoke all on public.reading_libraries, public.reading_copies, reading_private.receipts
  from public, anon, authenticated;
grant select on public.reading_libraries, public.reading_copies to authenticated;
create policy own_library on public.reading_libraries for select to authenticated
  using (reader_id = (select auth.uid()) and (select public.can_sync()));
create policy own_copies on public.reading_copies for select to authenticated
  using (reader_id = (select auth.uid()) and (select public.can_sync()));

-- This is the only writer. Check the session even for calls directly into this
-- schema. Never use a supplied reader ID to select a target for a write.
create function reading_private.apply_reading_change(
  p_reader uuid, p_operation uuid, p_base_revision bigint, p_changes jsonb, p_milestone_cm integer
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  owner_id constant uuid := auth.uid();
  head bigint;
  receipt reading_private.receipts%rowtype;
  fingerprint bytea;
  change jsonb;
  copy_id uuid;
begin
  if owner_id is null or owner_id is distinct from p_reader or not public.can_sync() then
    raise insufficient_privilege using message = 'Sync access denied';
  end if;
  if p_operation is null or p_base_revision is null or p_base_revision < 0
      or jsonb_typeof(p_changes) is distinct from 'array'
      or (p_changes = '[]' and p_milestone_cm is null) then
    raise invalid_parameter_value using message = 'Invalid reading change';
  end if;

  -- Serialize writes for one reader, including concurrent first writes.
  insert into public.reading_libraries (reader_id) values (owner_id) on conflict do nothing;
  select revision into head from public.reading_libraries where reader_id = owner_id for update;

  fingerprint := sha256(convert_to(jsonb_build_array(p_base_revision, p_changes, p_milestone_cm)::text, 'UTF8'));
  select * into receipt from reading_private.receipts
    where reader_id = owner_id and operation_id = p_operation;
  if found then
    if receipt.fingerprint <> fingerprint then
      raise sqlstate 'PT409' using message = 'Operation ID already used for another change';
    end if;
    return receipt.revision;
  end if;
  if head <> p_base_revision then
    raise sqlstate 'PT409' using message = 'Stale library revision';
  end if;

  head := head + 1;
  for change in select value from jsonb_array_elements(p_changes) loop
    copy_id := (change->>'id')::uuid;
    if copy_id is null or change ?| array['reader_id','revision'] then
      raise invalid_parameter_value using message = 'Invalid copy change';
    end if;
    case change->>'action'
      when 'save', 'restore' then
        if (change->>'state' in ('reading','finished')) is not true then
          raise invalid_parameter_value using message = 'Invalid copy state';
        end if;
        if change->>'action' = 'restore' then
          update public.reading_copies
            set state = change->>'state', position = (change->>'position')::integer,
                book = change->'book', revision = head
            where reader_id = owner_id and id = copy_id and state = 'deleted' and revision < head;
        else
          insert into public.reading_copies as c (reader_id,id,state,position,book,revision)
            values (owner_id, copy_id, change->>'state', (change->>'position')::integer, change->'book', head)
            on conflict (reader_id,id) do update
              set position = excluded.position, book = excluded.book, revision = excluded.revision
              where c.state = excluded.state and c.revision < head;
        end if;
      when 'finish' then
        if change->>'endDate' is null then
          raise invalid_parameter_value using message = 'Missing finish date';
        end if;
        update public.reading_copies
          set state = 'finished', position = (change->>'position')::integer, revision = head,
              book = (book - array['currentPage','percent','active','mark','manual'])
                || jsonb_build_object('endDate', change->>'endDate')
          where reader_id = owner_id and id = copy_id and state = 'reading' and revision < head;
      when 'delete' then
        update public.reading_copies
          set state = 'deleted', position = null, book = null, revision = head
          where reader_id = owner_id and id = copy_id and state <> 'deleted' and revision < head;
      else
        raise invalid_parameter_value using message = 'Unknown copy action';
    end case;
    if not found then
      raise sqlstate 'PT409' using message = 'Copy state conflict or duplicate ID in batch';
    end if;
  end loop;

  if p_milestone_cm = 0 and exists (
    select from public.reading_copies where reader_id = owner_id and state = 'finished'
  ) then
    raise sqlstate 'PT409' using message = 'Reset requires an empty finished stack';
  end if;
  update public.reading_libraries set revision = head,
    milestone_cm = case when p_milestone_cm = 0 then 0 else greatest(milestone_cm, p_milestone_cm) end
    where reader_id = owner_id;
  insert into reading_private.receipts values (owner_id, p_operation, fingerprint, head);
  return head;
end
$$;

create function public.apply_reading_change(
  p_reader uuid, p_operation uuid, p_base_revision bigint, p_changes jsonb, p_milestone_cm integer default null
) returns bigint language sql security invoker set search_path = '' as $$
  select reading_private.apply_reading_change(p_reader, p_operation, p_base_revision, p_changes, p_milestone_cm)
$$;

revoke all on function public.apply_reading_change(uuid,uuid,bigint,jsonb,integer),
  reading_private.apply_reading_change(uuid,uuid,bigint,jsonb,integer) from public, anon, authenticated;
grant execute on function public.apply_reading_change(uuid,uuid,bigint,jsonb,integer),
  reading_private.apply_reading_change(uuid,uuid,bigint,jsonb,integer) to authenticated;
