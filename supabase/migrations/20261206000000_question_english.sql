begin;

alter table public.profiles add column preferred_language text not null default 'ru'
  check (preferred_language in ('ru', 'en'));
alter table public.daily_questions add column body_en text;

update public.daily_questions set body_en = translations.english
from (values
  ('Какой обычный день со мной тебе особенно запомнился?', 'Which ordinary day with me stands out in your memory?'),
  ('Какая моя небольшая привычка помогает тебе чувствовать заботу?', 'What little habit of mine makes you feel cared for?'),
  ('Какую небольшую традицию ты хочешь создать вместе?', 'What little tradition would you like us to start together?'),
  ('В какой момент дня тебе особенно хочется побыть вдвоём?', 'At what point in the day do you most want some time together, just the two of us?'),
  ('Как мне показать, что я слушаю тебя внимательно?', 'How can I show you that I am really listening?'),
  ('Какое наше совместное занятие даёт тебе больше всего энергии?', 'What do we do together that gives you the most energy?'),
  ('Чему тебе хотелось бы научиться вместе со мной?', 'What would you like us to learn together?'),
  ('Какой мой поступок за последнее время вызвал у тебя улыбку?', 'What have I done recently that made you smile?'),
  ('Что помогает тебе отдохнуть рядом со мной после трудного дня?', 'What helps you unwind with me after a hard day?'),
  ('Каким ты представляешь наш идеальный свободный вечер?', 'What would our perfect free evening look like to you?'),
  ('Какое место тебе хочется однажды показать мне и почему?', 'What place would you like to show me someday, and why?'),
  ('О чём тебе хотелось бы чаще разговаривать со мной?', 'What would you like us to talk about more often?'),
  ('Какая наша общая маленькая победа особенно важна для тебя?', 'Which of our little victories means the most to you?'),
  ('Как мне бережно дать тебе пространство, когда хочется побыть одному?', 'How can I give you space when you need time to yourself?'),
  ('Какой знак внимания без подарков особенно приятен тебе?', 'What gesture of affection, apart from gifts, means the most to you?'),
  ('Что нового о тебе мне было бы интересно узнать сейчас?', 'What is something new about you that you would like me to know?'),
  ('Какие прикосновения помогают тебе чувствовать нежность и близость?', 'What kinds of touch make you feel tenderness and closeness?'),
  ('Как тебе комфортнее говорить мне о своих желаниях в интимной близости?', 'What makes it easier for you to talk to me about what you want during intimacy?'),
  ('Как мне дать понять, что отказ от близости не меняет моего отношения к тебе?', 'How can I show you that saying no to intimacy does not change how I feel about you?'),
  ('Какая обстановка помогает тебе расслабиться перед интимной близостью?', 'What kind of setting helps you relax before intimacy?')
) as translations(russian, english)
where public.daily_questions.body = translations.russian;

create or replace function public.daily_question_history(p_before date default null) returns jsonb
language plpgsql security definer set search_path=public as $$
declare workspace uuid; result jsonb; more boolean;
begin
  select couple_id into workspace from public.couple_members where user_id=auth.uid();
  if workspace is null then raise exception 'Нет пары'; end if;
  select count(*)>20 into more from (select 1 from public.couple_daily_questions
    where couple_id=workspace and (p_before is null or day<p_before) order by day desc limit 21) x;
  select coalesce(jsonb_agg(row order by day desc),'[]') into result from (
    select d.day,jsonb_build_object('id',d.id,'day',d.day,
      'body',case when d.cancelled then 'Личный вопрос отменён' else d.body end,
      'body_en',case when d.cancelled then 'Intimate question cancelled' else q.body_en end,
      'intimate',d.intimate,'revealed',d.revealed,'skipped',d.skipped,'cancelled',d.cancelled,
      'answered_count',(select count(*) from public.daily_question_answers a where a.question_id=d.id),
      'answers',coalesce((select jsonb_agg(jsonb_build_object('user_id',a.user_id,'name',p.display_name,'body',a.body))
        from public.daily_question_answers a join public.profiles p on p.id=a.user_id
        where a.question_id=d.id and (a.user_id=auth.uid() or d.revealed) and not d.cancelled),'[]')) row
    from public.couple_daily_questions d left join public.daily_questions q on q.id=d.question_id
    where d.couple_id=workspace and (p_before is null or d.day<p_before)
    order by d.day desc limit 20
  ) r;
  return jsonb_build_object('questions',result,'has_more',more);
end $$;

create or replace function public.daily_question_detail(p_id uuid) returns jsonb
language sql security definer set search_path=public as $$
  select jsonb_build_object('id',d.id,'day',d.day,
    'body',case when d.cancelled then 'Личный вопрос отменён' else d.body end,
    'body_en',case when d.cancelled then 'Intimate question cancelled' else q.body_en end,
    'intimate',d.intimate,'revealed',d.revealed,'skipped',d.skipped,'cancelled',d.cancelled,
    'answered_count',(select count(*) from public.daily_question_answers a where a.question_id=d.id),
    'answers',coalesce((select jsonb_agg(jsonb_build_object('user_id',a.user_id,'name',p.display_name,'body',a.body))
      from public.daily_question_answers a join public.profiles p on p.id=a.user_id
      where a.question_id=d.id and (a.user_id=auth.uid() or d.revealed) and not d.cancelled),'[]'))
  from public.couple_daily_questions d left join public.daily_questions q on q.id=d.question_id
  where d.id=p_id and exists(select 1 from public.couple_members m where m.couple_id=d.couple_id and m.user_id=auth.uid());
$$;

create function public.set_app_language(p_language text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or p_language not in ('ru', 'en') then
    raise exception 'Invalid language';
  end if;
  update public.profiles set preferred_language = p_language where id = auth.uid();
end $$;
revoke all on function public.set_app_language(text) from public, anon, authenticated;
grant execute on function public.set_app_language(text) to authenticated;

create or replace function public.daily_question_delivery(p_id uuid, p_user uuid) returns text
language sql security definer set search_path = public as $$
  select case
    when d.intimate then case when profile.preferred_language = 'en'
      then 'You have a new intimate question' else 'Для вас новый личный вопрос' end
    when profile.preferred_language = 'en' then coalesce(q.body_en, d.body)
    else d.body end
  from public.couple_daily_questions d
  join public.daily_questions q on q.id = d.question_id
  join public.profiles profile on profile.id = p_user
  join public.question_schedule s on s.couple_id = d.couple_id
  where d.id = p_id and not d.skipped and not d.cancelled and not d.revealed
    and d.day = (now() at time zone s.timezone)::date
    and (now() at time zone s.timezone)::time >= s.at_time
    and exists(select 1 from public.couple_members m join public.question_preferences p on p.user_id = m.user_id
      where m.couple_id = d.couple_id and m.user_id = p_user and p.push_enabled)
    and (select count(*) from public.couple_members m join public.question_preferences p on p.user_id = m.user_id
      where m.couple_id = d.couple_id and p.enabled and (not d.intimate or (p.intimate and p.adult_confirmed))) = 2
    and not exists(select 1 from public.daily_question_answers a where a.question_id = d.id and a.user_id = p_user);
$$;
revoke all on function public.daily_question_delivery(uuid,uuid) from public, anon, authenticated;
grant execute on function public.daily_question_delivery(uuid,uuid) to service_role;

commit;
