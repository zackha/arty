begin;

-- 1. billing kolonlarını organizations tablosuna ekle
alter table public.organizations
add column if not exists paddle_customer_id text,
add column if not exists paddle_subscription_id text,
add column if not exists paddle_subscription_status text,
add column if not exists paddle_plan text,
add column if not exists paddle_price_id text,
add column if not exists paddle_seats integer,
add column if not exists paddle_next_billed_at timestamptz;

-- 2. paddle_subscription_id unique constraint (yoksa ekle)
do $$ begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'organizations_paddle_subscription_id_key'
  ) then
    alter table public.organizations
      add constraint organizations_paddle_subscription_id_key
      unique (paddle_subscription_id);
  end if;
end $$;

-- 3. get_workspace fonksiyonunu billing alanlarını döndürecek şekilde güncelle
create or replace function public.get_workspace () returns table (organization jsonb, users jsonb) language sql stable security definer
set
  search_path = public as $$
  select
    (
      select jsonb_build_object(
        'id',                        o.id,
        'name',                      o.name,
        'logo_path',                 o.logo_path,
        'created_at',                o.created_at,
        'inbound_email_token',       o.inbound_email_token,
        'paddle_customer_id',        o.paddle_customer_id,
        'paddle_subscription_id',    o.paddle_subscription_id,
        'paddle_subscription_status', o.paddle_subscription_status,
        'paddle_plan',               o.paddle_plan,
        'paddle_seats',              o.paddle_seats,
        'paddle_next_billed_at',     o.paddle_next_billed_at
      )
      from public.organizations o
      where o.id = public.get_current_org_id()
    ),
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'auth_user_id', u.auth_user_id,
            'first_name',   u.first_name,
            'last_name',    u.last_name,
            'email',        u.email,
            'role',         u.role,
            'avatar_path',  u.avatar_path,
            'description',  u.description,
            'last_seen_at', u.last_seen_at,
            'created_at',   u.created_at
          ) order by u.created_at
        )
        from public.users u
        where u.org_id = public.get_current_org_id()
      ),
      '[]'::jsonb
    );
$$;

commit;
