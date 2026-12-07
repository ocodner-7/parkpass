-- The household allowance follows the address:
-- saving a location copies the council's monthly hours onto the household.

create or replace function public.set_household_allowance_from_council()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  update households
  set monthly_quota = (
    select monthly_quota_hours from councils where id = new.council_id
  )
  where id = new.household_id;
  return new;
end;
$$;

drop trigger if exists locations_set_allowance on public.locations;
create trigger locations_set_allowance
  after insert on public.locations
  for each row execute function public.set_household_allowance_from_council();

-- Bring existing households in line with their address.
update public.households h
set monthly_quota = c.monthly_quota_hours
from public.locations l
join public.councils c on c.id = l.council_id
where l.household_id = h.id;
