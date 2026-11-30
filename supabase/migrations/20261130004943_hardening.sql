-- Security advisor fixes: pin search_path on every app function, and move citext out of public.
do $$ declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'app' and p.prokind = 'f' loop
    execute format('alter function %s set search_path = public, app, extensions', f);
  end loop;
end $$;

alter extension citext set schema extensions;
