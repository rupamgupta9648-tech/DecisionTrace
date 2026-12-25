create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  role text not null default 'Member',
  workspace_name text not null default 'My Workspace',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.meetings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  meeting_date date not null,
  transcript text not null default '',
  summary text not null default '',
  participants text[] not null default '{}',
  status text not null default 'Reviewed'
    check (status in ('Reviewed', 'Needs review')),
  idempotency_key uuid,
  legacy_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  unique (user_id, idempotency_key),
  unique (user_id, legacy_id)
);

create table public.decisions (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 300),
  description text not null default '',
  rationale text not null default '',
  source_quote text,
  source_speaker text,
  source_timestamp text,
  status text not null default 'Proposed'
    check (status in ('Proposed', 'Approved', 'Revised', 'Superseded')),
  owner text not null default 'Unassigned',
  approved_by text,
  confidence text not null default 'Medium'
    check (confidence in ('High', 'Medium', 'Low')),
  source_type text not null default 'unknown'
    check (source_type in ('explicit', 'inferred', 'unknown')),
  alternatives text[] not null default '{}',
  supporting_quotes jsonb not null default '[]'::jsonb,
  version_history jsonb not null default '[]'::jsonb,
  deadline date,
  legacy_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  unique (user_id, legacy_id),
  foreign key (meeting_id, user_id)
    references public.meetings (id, user_id) on delete cascade
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  decision_id uuid references public.decisions (id) on delete set null,
  meeting_id uuid references public.meetings (id) on delete set null,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 500),
  description text not null default '',
  owner text not null default 'Unassigned',
  status text not null default 'To do'
    check (status in ('To do', 'In progress', 'Completed')),
  due_date date,
  idempotency_key uuid,
  legacy_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, idempotency_key),
  unique (user_id, legacy_id)
);

create table public.decision_events (
  id uuid primary key default gen_random_uuid(),
  decision_id uuid not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  event_type text not null
    check (event_type in ('created', 'approved', 'revised', 'superseded')),
  title text not null,
  description text not null default '',
  actor text,
  legacy_id text,
  created_at timestamptz not null default now(),
  unique (user_id, legacy_id),
  foreign key (decision_id, user_id)
    references public.decisions (id, user_id) on delete cascade
);

create table public.workspace_imports (
  user_id uuid not null references auth.users (id) on delete cascade,
  import_id uuid not null,
  counts jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, import_id)
);

create index meetings_user_date_idx
  on public.meetings (user_id, meeting_date desc);
create index decisions_user_status_idx
  on public.decisions (user_id, status);
create index decisions_meeting_idx
  on public.decisions (meeting_id);
create index tasks_user_status_due_idx
  on public.tasks (user_id, status, due_date);
create index tasks_decision_idx
  on public.tasks (decision_id);
create index tasks_meeting_idx
  on public.tasks (meeting_id);
create index decision_events_user_created_idx
  on public.decision_events (user_id, created_at desc);
create index decision_events_decision_idx
  on public.decision_events (decision_id, created_at);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger meetings_set_updated_at
  before update on public.meetings
  for each row execute function public.set_updated_at();
create trigger decisions_set_updated_at
  before update on public.decisions
  for each row execute function public.set_updated_at();
create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, '')
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.create_profile_for_new_user();

create or replace function public.validate_task_ownership()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  decision_owner uuid;
  decision_meeting uuid;
  meeting_owner uuid;
begin
  if pg_trigger_depth() > 1 then
    -- Foreign-key cascades can temporarily clear a linked row before its parent is removed.
    return new;
  end if;

  if new.meeting_id is not null then
    select user_id into meeting_owner
    from public.meetings
    where id = new.meeting_id;
    if meeting_owner is distinct from new.user_id then
      raise exception 'Task meeting must belong to task owner';
    end if;
  end if;

  if new.decision_id is not null then
    select user_id, meeting_id into decision_owner, decision_meeting
    from public.decisions
    where id = new.decision_id;
    if decision_owner is distinct from new.user_id then
      raise exception 'Task decision must belong to task owner';
    end if;
    if new.meeting_id is not null and decision_meeting is distinct from new.meeting_id then
      raise exception 'Task meeting must match the linked decision';
    end if;
  end if;
  return new;
end;
$$;

create trigger tasks_validate_ownership
  before insert or update of decision_id, meeting_id, user_id on public.tasks
  for each row execute function public.validate_task_ownership();

create or replace function public.record_decision_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  resolved_actor text;
  resolved_type text;
begin
  select nullif(full_name, '') into resolved_actor
  from public.profiles
  where id = new.user_id;

  if tg_op = 'INSERT' then
    resolved_type := case when new.status = 'Approved' then 'approved' else 'created' end;
    if jsonb_array_length(coalesce(new.version_history, '[]'::jsonb)) = 0 then
      update public.decisions
      set version_history = jsonb_build_array(jsonb_build_object(
        'version', 'v1.0',
        'date', current_date::text,
        'author', coalesce(resolved_actor, 'Workspace member'),
        'note', 'Recorded from a reviewed meeting.',
        'status', new.status
      ))
      where id = new.id;
    end if;
    insert into public.decision_events
      (decision_id, user_id, event_type, title, description, actor)
    values (
      new.id,
      new.user_id,
      resolved_type,
      'Decision ' || lower(new.status) || ': ' || new.title,
      'Recorded from a reviewed meeting.',
      resolved_actor
    );
  elsif old.status is distinct from new.status then
    resolved_type := case new.status
      when 'Approved' then 'approved'
      when 'Superseded' then 'superseded'
      when 'Revised' then 'revised'
      else 'created'
    end;
    insert into public.decision_events
      (decision_id, user_id, event_type, title, description, actor)
    values (
      new.id,
      new.user_id,
      resolved_type,
      'Decision ' || lower(new.status) || ': ' || new.title,
      'Status updated from ' || old.status || ' to ' || new.status || '.',
      resolved_actor
    );
    update public.decisions
    set version_history = coalesce(old.version_history, '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
      'version', 'v' || (jsonb_array_length(coalesce(old.version_history, '[]'::jsonb)) + 1)::text || '.0',
      'date', current_date::text,
      'author', coalesce(resolved_actor, 'Workspace member'),
      'note', 'Status updated from ' || old.status || ' to ' || new.status || '.',
      'status', new.status
    ))
    where id = new.id;
  end if;
  return new;
end;
$$;

create trigger decisions_record_event
  after insert or update of status on public.decisions
  for each row execute function public.record_decision_event();

alter table public.profiles enable row level security;
alter table public.meetings enable row level security;
alter table public.decisions enable row level security;
alter table public.tasks enable row level security;
alter table public.decision_events enable row level security;
alter table public.workspace_imports enable row level security;

create policy "Users can read their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Users can manage their own meetings"
  on public.meetings for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Users can manage their own decisions"
  on public.decisions for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Users can manage their own tasks"
  on public.tasks for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Users can read their own decision events"
  on public.decision_events for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can read their own import history"
  on public.workspace_imports for select to authenticated
  using ((select auth.uid()) = user_id);

revoke insert, update, delete on public.profiles from authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, role, workspace_name) on public.profiles to authenticated;
grant select, insert, update, delete on public.meetings to authenticated;
grant select, insert, update, delete on public.decisions to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
grant select on public.decision_events, public.workspace_imports to authenticated;
grant all on public.profiles, public.meetings, public.decisions, public.tasks,
  public.decision_events, public.workspace_imports to service_role;
grant usage on schema public to authenticated, service_role;

create or replace function public.save_reviewed_meeting(
  p_user_id uuid,
  p_idempotency_key uuid,
  p_title text,
  p_meeting_date date,
  p_transcript text,
  p_summary text,
  p_participants text[],
  p_decisions jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  saved_meeting_id uuid;
  decision_item jsonb;
  action_item jsonb;
  saved_decision_id uuid;
  decision_status text;
  task_status text;
begin
  insert into public.meetings
    (user_id, idempotency_key, title, meeting_date, transcript, summary, participants)
  values
    (p_user_id, p_idempotency_key, p_title, p_meeting_date, p_transcript, p_summary, coalesce(p_participants, '{}'))
  on conflict (user_id, idempotency_key) do nothing
  returning id into saved_meeting_id;

  if saved_meeting_id is null then
    select id into saved_meeting_id
    from public.meetings
    where user_id = p_user_id and idempotency_key = p_idempotency_key;
    return saved_meeting_id;
  end if;

  for decision_item in
    select value from jsonb_array_elements(coalesce(p_decisions, '[]'::jsonb))
  loop
    decision_status := case decision_item ->> 'status'
      when 'Approved' then 'Approved'
      when 'Revised' then 'Revised'
      when 'Superseded' then 'Superseded'
      else 'Proposed'
    end;

    insert into public.decisions
      (meeting_id, user_id, title, description, rationale, source_quote,
       source_speaker, source_timestamp, status, owner, confidence, source_type,
       alternatives, supporting_quotes, version_history, deadline)
    values
      (saved_meeting_id, p_user_id,
       decision_item ->> 'title',
       coalesce(decision_item ->> 'summary', ''),
       coalesce(decision_item ->> 'reasoning', ''),
       nullif(decision_item ->> 'source_quote', ''),
       nullif(decision_item ->> 'source_speaker', ''),
       nullif(decision_item ->> 'source_timestamp', ''),
       decision_status,
       coalesce(nullif(decision_item ->> 'owner', ''), 'Unassigned'),
       case decision_item ->> 'confidence'
         when 'High' then 'High'
         when 'Low' then 'Low'
         else 'Medium'
       end,
       case decision_item ->> 'source_type'
         when 'explicit' then 'explicit'
         when 'inferred' then 'inferred'
         else 'unknown'
       end,
       coalesce(array(select jsonb_array_elements_text(decision_item -> 'alternatives')), '{}'),
       coalesce(decision_item -> 'supporting_quotes', '[]'::jsonb),
       coalesce(decision_item -> 'version_history', '[]'::jsonb),
       nullif(decision_item ->> 'deadline', '')::date)
    returning id into saved_decision_id;

    for action_item in
      select value from jsonb_array_elements(coalesce(decision_item -> 'action_items', '[]'::jsonb))
    loop
      task_status := case action_item ->> 'status'
        when 'Completed' then 'Completed'
        when 'In progress' then 'In progress'
        else 'To do'
      end;
      insert into public.tasks
        (decision_id, meeting_id, user_id, title, owner, status, due_date)
      values
        (saved_decision_id, saved_meeting_id, p_user_id,
         action_item ->> 'title',
         coalesce(nullif(action_item ->> 'owner', ''), 'Unassigned'),
         task_status,
         nullif(action_item ->> 'due_date', '')::date);
    end loop;
  end loop;

  return saved_meeting_id;
end;
$$;

create or replace function public.import_legacy_workspace(
  p_user_id uuid,
  p_import_id uuid,
  p_workspace jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  import_counts jsonb;
  inserted_meeting_count integer := 0;
  inserted_decision_count integer := 0;
  inserted_task_count integer := 0;
  inserted_event_count integer := 0;
  skipped_decision_count integer := 0;
  skipped_task_count integer := 0;
  meeting_item jsonb;
  decision_item jsonb;
  task_item jsonb;
  timeline_item jsonb;
  meeting_uuid uuid;
  decision_uuid uuid;
  mapped_status text;
  mapped_task_status text;
  affected integer;
begin
  insert into public.workspace_imports (user_id, import_id)
  values (p_user_id, p_import_id)
  on conflict do nothing;
  get diagnostics affected = row_count;

  if affected = 0 then
    select counts into import_counts
    from public.workspace_imports
    where user_id = p_user_id and import_id = p_import_id;
    return coalesce(import_counts, '{}'::jsonb) || jsonb_build_object('already_imported', true);
  end if;

  for meeting_item in
    select value from jsonb_array_elements(coalesce(p_workspace -> 'meetings', '[]'::jsonb))
  loop
    if coalesce((meeting_item ->> 'isSample')::boolean, false) then
      continue;
    end if;
    insert into public.meetings
      (user_id, legacy_id, title, meeting_date, transcript, summary, participants, status)
    values
      (p_user_id,
       coalesce(nullif(meeting_item ->> 'id', ''), 'legacy-meeting-' || gen_random_uuid()::text),
       coalesce(nullif(meeting_item ->> 'title', ''), 'Imported meeting'),
       coalesce(nullif(meeting_item ->> 'date', '')::date, current_date),
       coalesce(meeting_item ->> 'transcript', ''),
       coalesce(meeting_item ->> 'summary', ''),
       coalesce(array(select jsonb_array_elements_text(coalesce(meeting_item -> 'participants', '[]'::jsonb))), '{}'),
       case meeting_item ->> 'status' when 'Needs review' then 'Needs review' else 'Reviewed' end)
    on conflict (user_id, legacy_id) do nothing
    returning id into meeting_uuid;
    get diagnostics affected = row_count;
    if affected = 1 then
      inserted_meeting_count := inserted_meeting_count + 1;
    end if;
  end loop;

  for decision_item in
    select value from jsonb_array_elements(coalesce(p_workspace -> 'decisions', '[]'::jsonb))
  loop
    if coalesce((decision_item ->> 'isSample')::boolean, false) then
      continue;
    end if;
    select id into meeting_uuid
    from public.meetings
    where user_id = p_user_id and legacy_id = decision_item ->> 'meetingId';
    if meeting_uuid is null then
      skipped_decision_count := skipped_decision_count + 1;
      continue;
    end if;

    mapped_status := case decision_item ->> 'status'
      when 'Approved' then 'Approved'
      when 'Revised' then 'Revised'
      when 'Superseded' then 'Superseded'
      else 'Proposed'
    end;
    insert into public.decisions
      (meeting_id, user_id, legacy_id, title, description, rationale, source_quote,
       source_speaker, source_timestamp, status, owner, approved_by, confidence,
       source_type, alternatives, supporting_quotes, version_history, deadline)
    values
      (meeting_uuid, p_user_id,
       coalesce(nullif(decision_item ->> 'id', ''), 'legacy-decision-' || gen_random_uuid()::text),
       coalesce(nullif(decision_item ->> 'title', ''), 'Imported decision'),
       coalesce(decision_item ->> 'summary', ''),
       coalesce(decision_item ->> 'reasoning', ''),
       nullif(decision_item ->> 'evidenceQuote', ''),
       nullif(decision_item ->> 'evidenceSpeaker', ''),
       nullif(decision_item ->> 'evidenceTimestamp', ''),
       mapped_status,
       coalesce(nullif(decision_item ->> 'owner', ''), 'Unassigned'),
       nullif(decision_item ->> 'approvedBy', ''),
       case decision_item ->> 'confidence'
         when 'High' then 'High'
         when 'Low' then 'Low'
         else 'Medium'
       end,
       case decision_item ->> 'sourceType'
         when 'explicit' then 'explicit'
         when 'inferred' then 'inferred'
         else 'unknown'
       end,
       coalesce(array(select jsonb_array_elements_text(coalesce(decision_item -> 'alternatives', '[]'::jsonb))), '{}'),
       coalesce(decision_item -> 'supportingQuotes', '[]'::jsonb),
       coalesce(decision_item -> 'versions', '[]'::jsonb),
       nullif(decision_item ->> 'deadline', '')::date)
    on conflict (user_id, legacy_id) do nothing
    returning id into decision_uuid;
    get diagnostics affected = row_count;
    if affected = 1 then
      inserted_decision_count := inserted_decision_count + 1;
    else
      select id into decision_uuid
      from public.decisions
      where user_id = p_user_id and legacy_id = decision_item ->> 'id';
    end if;
  end loop;

  for task_item in
    select value from jsonb_array_elements(coalesce(p_workspace -> 'actions', '[]'::jsonb))
  loop
    if coalesce((task_item ->> 'isSample')::boolean, false) then
      continue;
    end if;
    meeting_uuid := null;
    decision_uuid := null;
    if nullif(task_item ->> 'meetingId', '') is not null then
      select id into meeting_uuid
      from public.meetings
      where user_id = p_user_id and legacy_id = task_item ->> 'meetingId';
    end if;
    if nullif(task_item ->> 'decisionId', '') is not null then
      select id into decision_uuid
      from public.decisions
      where user_id = p_user_id and legacy_id = task_item ->> 'decisionId';
    end if;
    if nullif(task_item ->> 'meetingId', '') is not null and meeting_uuid is null then
      skipped_task_count := skipped_task_count + 1;
      continue;
    end if;
    if decision_uuid is not null then
      select meeting_id into meeting_uuid
      from public.decisions
      where id = decision_uuid and user_id = p_user_id;
    end if;
    mapped_task_status := case task_item ->> 'status'
      when 'Completed' then 'Completed'
      when 'In progress' then 'In progress'
      else 'To do'
    end;
    insert into public.tasks
      (decision_id, meeting_id, user_id, legacy_id, title, description, owner, status, due_date)
    values
      (decision_uuid, meeting_uuid, p_user_id,
       coalesce(nullif(task_item ->> 'id', ''), 'legacy-task-' || gen_random_uuid()::text),
       coalesce(nullif(task_item ->> 'title', ''), 'Imported task'),
       coalesce(task_item ->> 'description', ''),
       coalesce(nullif(task_item ->> 'owner', ''), 'Unassigned'),
       mapped_task_status,
       nullif(task_item ->> 'dueDate', '')::date)
    on conflict (user_id, legacy_id) do nothing;
    get diagnostics affected = row_count;
    if affected = 1 then
      inserted_task_count := inserted_task_count + 1;
    end if;
  end loop;

  for timeline_item in
    select value from jsonb_array_elements(coalesce(p_workspace -> 'timeline', '[]'::jsonb))
  loop
    if coalesce((timeline_item ->> 'isSample')::boolean, false) then
      continue;
    end if;
    select id into decision_uuid
    from public.decisions
    where user_id = p_user_id and legacy_id = timeline_item ->> 'decisionId';
    if decision_uuid is null then
      continue;
    end if;
    insert into public.decision_events
      (decision_id, user_id, event_type, title, description, actor, legacy_id, created_at)
    values
      (decision_uuid, p_user_id,
       timeline_item ->> 'type',
       coalesce(nullif(timeline_item ->> 'title', ''), 'Imported decision event'),
       coalesce(timeline_item ->> 'description', ''),
       nullif(timeline_item ->> 'actor', ''),
       timeline_item ->> 'id',
       coalesce(nullif(timeline_item ->> 'date', '')::date::timestamp at time zone 'UTC', now()))
    on conflict (user_id, legacy_id) do nothing;
    get diagnostics affected = row_count;
    if affected = 1 then
      inserted_event_count := inserted_event_count + 1;
    end if;
  end loop;

  import_counts := jsonb_build_object(
    'meetings', inserted_meeting_count,
    'decisions', inserted_decision_count,
    'tasks', inserted_task_count,
    'timeline_events', inserted_event_count,
    'skipped_decisions', skipped_decision_count,
    'skipped_tasks', skipped_task_count,
    'already_imported', false
  );
  update public.workspace_imports
  set counts = import_counts
  where user_id = p_user_id and import_id = p_import_id;
  return import_counts;
end;
$$;

revoke all on function public.save_reviewed_meeting(uuid, uuid, text, date, text, text, text[], jsonb) from public, anon, authenticated;
revoke all on function public.import_legacy_workspace(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.save_reviewed_meeting(uuid, uuid, text, date, text, text, text[], jsonb) to service_role;
grant execute on function public.import_legacy_workspace(uuid, uuid, jsonb) to service_role;
