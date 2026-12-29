-- Изпълнете веднъж в SQL Editor на проекта GradeCalc.
begin;

create table if not exists public.gradecalc_books (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  revision integer not null check (revision >= 1),
  book jsonb not null check (jsonb_typeof(book) = 'object')
);

alter table public.gradecalc_books enable row level security;
revoke all on public.gradecalc_books from public, anon, authenticated;
grant select, insert, update (book, revision) on public.gradecalc_books to authenticated;

drop policy if exists read_own_book on public.gradecalc_books;
create policy read_own_book on public.gradecalc_books for select to authenticated
  using (owner_id = (select auth.uid()));
drop policy if exists create_own_book on public.gradecalc_books;
create policy create_own_book on public.gradecalc_books for insert to authenticated
  with check (owner_id = (select auth.uid()));
drop policy if exists update_own_book on public.gradecalc_books;
create policy update_own_book on public.gradecalc_books for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

commit;
