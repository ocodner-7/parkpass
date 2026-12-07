-- One address per household: the database refuses a second location.
create unique index if not exists locations_one_per_household
  on public.locations (household_id);
