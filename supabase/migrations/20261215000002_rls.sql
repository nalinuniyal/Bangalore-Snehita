-- Row-level security. Public reads only see published (or explicitly demo) content.
-- Writes to catalogue tables are restricted to staff (admin_users). Users own their personal data.

create or replace function is_staff(min_role app_role default 'editor') returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from admin_users a
    where a.user_id = auth.uid()
      and (case a.role when 'admin' then 4 when 'editor' then 3 when 'moderator' then 2 when 'contributor' then 1 else 0 end)
       >= (case min_role when 'admin' then 4 when 'editor' then 3 when 'moderator' then 2 when 'contributor' then 1 else 0 end)
  );
$$;

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' and tablename not like 'spatial_ref_sys'
  loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;

-- profiles & preferences: owner only (no public exposure of personal data)
create policy "own profile read" on profiles for select using (id = auth.uid() or is_staff('moderator'));
create policy "own profile update" on profiles for update using (id = auth.uid());
create policy "own prefs all" on user_preferences for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- admin_users: staff can read, only admins manage
create policy "staff read admins" on admin_users for select using (is_staff('moderator'));
create policy "admins manage admins" on admin_users for all using (is_staff('admin')) with check (is_staff('admin'));

-- public catalogue: read everything published/demo; staff can do everything
create policy "public read nb" on neighbourhoods for select using (true);
create policy "staff write nb" on neighbourhoods for all using (is_staff()) with check (is_staff());
create policy "public read cats" on business_categories for select using (true);
create policy "staff write cats" on business_categories for all using (is_staff()) with check (is_staff());
create policy "public read sources" on content_sources for select using (true);
create policy "staff write sources" on content_sources for all using (is_staff()) with check (is_staff());

create policy "public read businesses" on businesses for select using (status = 'published' or is_demo or is_staff('contributor'));
create policy "staff write businesses" on businesses for all using (is_staff()) with check (is_staff());

create policy "public read bcl" on business_category_links for select using (true);
create policy "staff write bcl" on business_category_links for all using (is_staff()) with check (is_staff());
create policy "public read bsrc" on business_sources for select using (true);
create policy "staff write bsrc" on business_sources for all using (is_staff()) with check (is_staff());
create policy "public read hours" on business_hours for select using (true);
create policy "staff write hours" on business_hours for all using (is_staff()) with check (is_staff());
create policy "public read menus" on menus for select using (true);
create policy "staff write menus" on menus for all using (is_staff()) with check (is_staff());
create policy "public read items" on menu_items for select using (true);
create policy "staff write items" on menu_items for all using (is_staff()) with check (is_staff());
create policy "public read sigrec" on signature_recommendations for select using (true);
create policy "staff write sigrec" on signature_recommendations for all using (is_staff()) with check (is_staff());

-- tips: anyone reads published; signed-in users submit (lands in review); staff moderate
create policy "read tips" on business_insider_tips for select using (status = 'published' or provenance = 'demo' or author_id = auth.uid() or is_staff('moderator'));
create policy "submit tips" on business_insider_tips for insert with check (auth.uid() is not null and author_id = auth.uid() and status = 'review' and provenance = 'community');
create policy "moderate tips" on business_insider_tips for update using (is_staff('moderator'));
create policy "delete tips" on business_insider_tips for delete using (is_staff('moderator') or author_id = auth.uid());

-- events
create policy "public read event cats" on event_categories for select using (true);
create policy "staff write event cats" on event_categories for all using (is_staff()) with check (is_staff());
create policy "public read events" on events for select using (status = 'published' or is_staff('contributor'));
create policy "staff write events" on events for all using (is_staff()) with check (is_staff());

-- snapshots: written by the server (service role bypasses RLS); readable by staff
create policy "staff read traffic" on traffic_snapshots for select using (is_staff('moderator'));
create policy "staff read weather" on weather_snapshots for select using (is_staff('moderator'));

-- community
create policy "read posts" on community_posts for select using (not is_hidden or author_id = auth.uid() or is_staff('moderator'));
create policy "create posts" on community_posts for insert with check (author_id = auth.uid());
create policy "edit own posts" on community_posts for update using (author_id = auth.uid() or is_staff('moderator'));
create policy "delete own posts" on community_posts for delete using (author_id = auth.uid() or is_staff('moderator'));
create policy "read comments" on community_comments for select using (not is_hidden or author_id = auth.uid() or is_staff('moderator'));
create policy "create comments" on community_comments for insert with check (author_id = auth.uid());
create policy "edit own comments" on community_comments for update using (author_id = auth.uid() or is_staff('moderator'));
create policy "delete own comments" on community_comments for delete using (author_id = auth.uid() or is_staff('moderator'));
create policy "read reviews" on community_reviews for select using (not is_hidden or author_id = auth.uid() or is_staff('moderator'));
create policy "create reviews" on community_reviews for insert with check (author_id = auth.uid());
create policy "edit own reviews" on community_reviews for update using (author_id = auth.uid() or is_staff('moderator'));
create policy "delete own reviews" on community_reviews for delete using (author_id = auth.uid() or is_staff('moderator'));

-- personal data: owner only
create policy "own saved" on saved_places for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own itineraries" on itineraries for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "public itineraries read" on itineraries for select using (is_public);
create policy "own stops" on itinerary_stops for all
  using (exists (select 1 from itineraries i where i.id = itinerary_id and i.user_id = auth.uid()))
  with check (exists (select 1 from itineraries i where i.id = itinerary_id and i.user_id = auth.uid()));
create policy "public stops read" on itinerary_stops for select using (exists (select 1 from itineraries i where i.id = itinerary_id and i.is_public));
create policy "own notifications" on notifications for select using (user_id = auth.uid());
create policy "mark own notifications" on notifications for update using (user_id = auth.uid());

-- trust & moderation
create policy "staff read dvl" on data_verification_logs for select using (is_staff('contributor'));
create policy "staff write dvl" on data_verification_logs for insert with check (is_staff() and actor_id = auth.uid());
create policy "file reports" on reports for insert with check (reporter_id = auth.uid() or reporter_id is null);
create policy "own reports read" on reports for select using (reporter_id = auth.uid() or is_staff('moderator'));
create policy "moderate reports" on reports for update using (is_staff('moderator'));
create policy "staff read audit" on audit_logs for select using (is_staff('admin'));
-- audit_logs inserts come from the server with the service role (bypasses RLS) or via trigger below.

-- automatic audit trail for catalogue changes
create or replace function audit_change() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into audit_logs (actor_id, action, entity_type, entity_id, diff)
  values (auth.uid(), tg_op, tg_table_name, coalesce(new.id, old.id)::text,
          case when tg_op = 'DELETE' then to_jsonb(old) else jsonb_build_object('new', to_jsonb(new)) end);
  return coalesce(new, old);
end $$;

create trigger businesses_audit after insert or update or delete on businesses for each row execute function audit_change();
create trigger menu_items_audit after insert or update or delete on menu_items for each row execute function audit_change();
create trigger events_audit after insert or update or delete on events for each row execute function audit_change();
create trigger neighbourhoods_audit after insert or update or delete on neighbourhoods for each row execute function audit_change();
