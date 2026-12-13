-- 明確授權：不依賴 Supabase「Grant API access to new tables automatically／Automatically expose
-- new tables」選項。這個選項沒勾時，新表不會自動授權給 anon / authenticated，Data API 就讀不到。
--
-- 這裡只給「能碰到這張表」的權限，真正誰能讀哪幾列、誰能寫，仍然由各表的 RLS policy 決定：
--   * anon：只有 select（RLS 只放行已上架的列）
--   * authenticated：select / insert / update / delete（RLS 只放行管理員寫入）
--
-- 可以重複執行。已經跑過舊版 20261213000000_content_schema.sql 的專案，只要在 SQL Editor 再貼這支即可。

grant usage on schema public to anon, authenticated;

-- 內容表
grant select on table
  public.works, public.posts, public.products, public.announcements, public.partners,
  public.commission_prices, public.commission_settings
  to anon, authenticated;

grant insert, update, delete on table
  public.works, public.posts, public.products, public.announcements, public.partners,
  public.commission_prices
  to authenticated;

-- 委託設定只有一列：只能改，不能新增或刪除
grant update on table public.commission_settings to authenticated;

-- 管理員名單：只有登入者可以查（RLS 只讓管理員看到），匿名完全不能碰
grant select on table public.admin_emails to authenticated;
revoke all on table public.admin_emails from anon;

-- identity 欄位背後的 sequence（新增資料時用；Postgres 對 identity 本來就不檢查，這裡保險起見一併給）
grant usage, select on sequence
  public.works_id_seq, public.posts_id_seq, public.products_id_seq, public.announcements_id_seq,
  public.partners_id_seq, public.commission_prices_id_seq
  to authenticated;

-- RLS 判斷用的函式
grant execute on function public.is_admin() to anon, authenticated;
