create or replace function reading_private.apply_reading_change(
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
      -- Only a reviewed choice may move a live copy between shelves with
      -- replacement details. A deletion still needs an explicit restore.
      when 'resolve' then
        update public.reading_copies
          set state = change->>'state', position = (change->>'position')::integer,
              book = change->'book', revision = head
          where reader_id = owner_id and id = copy_id and revision < head
            and state in ('reading','finished') and change->>'state' in ('reading','finished')
            and state <> change->>'state';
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
