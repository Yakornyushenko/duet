begin;

-- Immutable registration evidence. The timestamp is assigned on the server, not by the app.
create table public.registration_consents (
  user_id uuid primary key references auth.users(id) on delete cascade,
  terms_version text not null,
  privacy_version text not null,
  accepted_at timestamptz not null default now()
);

alter table public.registration_consents enable row level security;
revoke all on public.registration_consents from public, anon, authenticated;
grant select on public.registration_consents to authenticated;

create policy registration_consents_read_own
on public.registration_consents for select to authenticated
using (user_id = (select auth.uid()));

create function public.record_registration_consent()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Keep these versions in sync with src/config/legal.ts. A signup with the
  -- previous app version must not create an account without accepting terms.
  if new.raw_user_meta_data ->> 'terms_accepted' is distinct from 'true'
     or new.raw_user_meta_data ->> 'privacy_accepted' is distinct from 'true'
     or new.raw_user_meta_data ->> 'terms_version' is distinct from '2026-11-29'
     or new.raw_user_meta_data ->> 'privacy_version' is distinct from '2026-11-29'
  then
    raise exception 'Registration requires acceptance of the current terms and privacy policy'
      using errcode = '23514';
  end if;

  insert into public.registration_consents (user_id, terms_version, privacy_version)
  values (
    new.id,
    new.raw_user_meta_data ->> 'terms_version',
    new.raw_user_meta_data ->> 'privacy_version'
  );
  return new;
end;
$$;

revoke all on function public.record_registration_consent() from public, anon, authenticated;

create trigger on_auth_user_record_registration_consent
after insert on auth.users
for each row execute function public.record_registration_consent();

commit;
