-- Create Books Table
create table if not exists books (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  author text,
  content jsonb not null, -- Storing text[] as jsonb
  created_at timestamptz default now()
);

-- Create Reading Progress Table
create table if not exists reading_progress (
  user_id uuid references auth.users(id) on delete cascade not null,
  book_id uuid references books(id) on delete cascade not null,
  current_chunk_index int default 0,
  last_read_at timestamptz default now(),
  primary key (user_id, book_id)
);

-- Create Daily Analytics Table
create table if not exists daily_analytics (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  date date default current_date not null,
  minutes_listened int default 0,
  pages_read int default 0,
  unique(user_id, date)
);

-- Enable RLS
alter table books enable row level security;
alter table reading_progress enable row level security;
alter table daily_analytics enable row level security;

-- Policies for Books
create policy "Users can insert their own books"
  on books for insert
  with check (auth.uid() = user_id);

create policy "Users can view their own books"
  on books for select
  using (auth.uid() = user_id);

create policy "Users can delete their own books"
  on books for delete
  using (auth.uid() = user_id);

-- Policies for Reading Progress
create policy "Users can manage their reading progress"
  on reading_progress for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Policies for Daily Analytics
create policy "Users can view their analytics"
  on daily_analytics for select
  using (auth.uid() = user_id);

create policy "Users can update their analytics"
  on daily_analytics for update
  using (auth.uid() = user_id);

create policy "Users can insert their analytics"
  on daily_analytics for insert
  with check (auth.uid() = user_id);
