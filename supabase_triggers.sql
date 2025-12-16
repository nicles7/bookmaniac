-- ==============================================================================
-- 1. TRIGGER FOR AUTOMATIC PROFILE CREATION
-- ==============================================================================
-- This ensures that every time a new user is created (whether via Email, Google, or any other provider),
-- a corresponding row is added to the 'profiles' table.

-- Function to handle the new user insertion
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$ language plpgsql security definer;

-- Trigger to call the function on insert into auth.users
create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ==============================================================================
-- DONE
-- ==============================================================================
