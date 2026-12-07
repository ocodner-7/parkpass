-- Paid hours with a monthly cap.
-- Hours start at 0 each month and can be bought up to the council allowance,
-- never beyond it.

-- 1. Monthly reset: balance and usage both go back to 0.
select cron.schedule('reset-monthly-hours', '0 0 1 * *', 'update public.households
    set hours_balance = 0, quota_used_this_month = 0');

-- 2. New households start at 0 hours.
CREATE OR REPLACE FUNCTION public.create_household(household_name text)
 RETURNS households
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  new_household public.households;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  if exists (select 1 from household_members where user_id = auth.uid()) then
    raise exception 'You already belong to a household';
  end if;

  insert into households (name, hours_balance, quota_used_this_month)
  values (trim(household_name), 0, 0)
  returning * into new_household;

  insert into household_members (household_id, user_id, role)
  values (new_household.id, auth.uid(), 'OWNER');

  return new_household;
end;
$function$;

-- 3. Buying hours is refused if it would exceed the monthly allowance.
CREATE OR REPLACE FUNCTION public.purchase_hours(p_location_id uuid, p_hours integer)
 RETURNS purchases
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_household_id uuid;
  v_price int;
  v_purchase public.purchases;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  if not (p_hours = any (array[5, 10, 20, 50])) then
    raise exception 'Choose one of the available bundles';
  end if;

  select household_id into v_household_id
  from household_members where user_id = auth.uid();
  if v_household_id is null then
    raise exception 'You are not in a household';
  end if;

  select c.price_per_hour into v_price
  from locations l join councils c on c.id = l.council_id
  where l.id = p_location_id and l.household_id = v_household_id;
  if v_price is null then
    raise exception 'Location not found';
  end if;

  update households
  set hours_balance = hours_balance + p_hours
  where id = v_household_id
    and quota_used_this_month + hours_balance + p_hours <= monthly_quota;

  if not found then
    raise exception 'That would take you over your monthly allowance.';
  end if;

  insert into purchases (household_id, hours_purchased, price_paid_pence)
  values (v_household_id, p_hours, p_hours * v_price)
  returning * into v_purchase;

  return v_purchase;
end;
$function$;

-- Only signed-in users can call these.
revoke execute on function public.create_household(text) from public, anon;
grant execute on function public.create_household(text) to authenticated;
revoke execute on function public.purchase_hours(uuid, integer) from public, anon;
grant execute on function public.purchase_hours(uuid, integer) to authenticated;
