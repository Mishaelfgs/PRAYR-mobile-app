-- The day an entry is about, which can differ from the day it was typed.
alter table public.prayer_journal add column entry_date date;
update public.prayer_journal set entry_date = created_at::date;
alter table public.prayer_journal
  alter column entry_date set default current_date,
  alter column entry_date set not null;
grant insert (entry_date), update (entry_date) on public.prayer_journal to authenticated;
create index prayer_journal_user_date_idx on public.prayer_journal (user_id, entry_date desc, created_at desc);

-- Thirty entries at a time, newest first, that contain every word of the search.
create function public.search_journal(p_search text, p_from date, p_to date, p_offset integer)
returns json
language sql stable security invoker set search_path = ''
as $$
  select coalesce(json_agg(entry), '[]'::json)
  from (
    select j.*
    from public.prayer_journal j
    where j.user_id = (select auth.uid())
      and (p_from is null or j.entry_date >= p_from)
      and (p_to is null or j.entry_date <= p_to)
      and not exists (
        select 1
        from regexp_split_to_table(btrim(lower(coalesce(p_search, ''))), '\s+') as word
        where position(word in lower(j.title || ' ' || j.content || ' ' || coalesce(j.mood, ''))) = 0
      )
    order by j.entry_date desc, j.created_at desc, j.id
    limit 30 offset greatest(p_offset, 0)
  ) entry
$$;

-- Prayers per local calendar day. Counted here because the API returns at most 1000 rows.
create function public.get_activity(p_timezone text)
returns json
language sql stable security invoker set search_path = ''
as $$
  select coalesce(json_agg(d order by d.day), '[]'::json)
  from (
    select to_char(s.completed_at at time zone p_timezone, 'YYYY-MM-DD') as day, count(*)::integer as count
    from public.prayer_sessions s
    where s.user_id = (select auth.uid())
    group by 1
  ) d
$$;

revoke all on function public.search_journal(text, date, date, integer) from public, anon, authenticated;
revoke all on function public.get_activity(text) from public, anon, authenticated;
grant execute on function public.search_journal(text, date, date, integer) to authenticated;
grant execute on function public.get_activity(text) to authenticated;
