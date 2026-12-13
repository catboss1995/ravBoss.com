# Supabase 內容後台設定步驟

網站架構：

- 公開站仍然是 GitHub Pages 上的 Vue 靜態站，用 supabase-js 直接讀 Supabase。
- 內容（作品、日誌、商品、公告、夥伴、委託狀態與價目）存在 Supabase Postgres；圖片存在 Supabase Storage 的 `media` bucket。
- 後台在 `https://catboss1995.github.io/ravBoss.com/admin`，用「信箱＋密碼」登入。忘記密碼時，可以改寄 Email 登入連結（magic link）登入，再到「帳號設定」重設密碼。
- 權限全部由資料庫的 RLS 把關：訪客只能讀「已上架」的內容；只有管理員能新增、修改、刪除、上傳圖片。
- 委託表單改用 Google 表單和試算表，不存進 Supabase。

整個設定約需 20 分鐘，依序做下面 8 步。

> **兩種 key 不要搞混**
> - **anon key**（新版介面叫 publishable key，開頭是 `sb_publishable_`，或是很長的 `eyJ…`）：可以公開，放進 GitHub 給網站用。
> - **service_role key**（新版叫 secret key，開頭是 `sb_secret_`）：權限最高，會略過所有 RLS。**只能**在自己電腦上暫時用來上傳初始圖片（第 4 步），不要貼進 GitHub、不要寫進任何檔案、不要傳給別人。網站如果偵測到這種 key，會拒絕連線。

---

## 1. 建立 Supabase 專案

1. 到 <https://supabase.com> 用 GitHub 帳號登入，按 **New project**。
2. Name 填 `ravboss`。Database Password 按 Generate 產生後存進密碼管理器（日常用不到，但要留著）。Region 選 **Northeast Asia (Tokyo)** 或 **Southeast Asia (Singapore)**。
3. 建立畫面的 **Security／Data access** 區塊有三個選項（介面文字可能略有不同），照這樣設：
   - **Enable Data API**：**要勾**。網站和後台都透過它讀寫資料。
   - **Grant API access to new tables automatically**（也可能叫 Automatically expose new tables and functions）：**勾不勾都可以，建議維持預設不勾**。migration 會自己明確授權需要的表，不靠這個選項。
   - **Enable automatic RLS**（自動幫新表開 RLS）：**勾不勾都可以**。migration 會自己為每張表開 RLS 並設定規則。
4. 等專案建好，大約 1 到 2 分鐘。

## 2. 建立資料表與權限（migration）

**方法 A：用網頁（建議）**

1. 左側選單點 **SQL Editor** → **New query**。
2. 打開 repo 裡的 `supabase/migrations/20261213000000_content_schema.sql`，全部複製貼上，按 **Run**。看到 `Success. No rows returned` 就完成了。
3. 再開一個 New query，貼上 `supabase/migrations/20261213000100_explicit_grants.sql`，按 **Run**。這支會明確授權 API 存取，所以不論建專案時有沒有勾「Grant API access to new tables automatically」都能正常運作。
4. 再開一個 New query，貼上 `supabase/migrations/20261214000000_restore_design_fields.sql`，按 **Run**。這支加上恢復原版設計需要的欄位（作品完成日期、製作時間、精選日誌、名片背景圖、布告小字）和「相簿分類」表（冒險相簿上方的分類圖卡）。
5. 這三支 SQL 都可以重複執行，跑第二次不會出錯，也不會刪資料。

> **已經跑過舊版 SQL 的人**：只要在 SQL Editor 再貼下面這段（也就是 `20261213000100_explicit_grants.sql` 的內容），按 **Run** 就好，不用重跑其他步驟，資料也不會受影響。可以重複執行。
>
> ```sql
> grant usage on schema public to anon, authenticated;
>
> grant select on table
>   public.works, public.posts, public.products, public.announcements, public.partners,
>   public.commission_prices, public.commission_settings
>   to anon, authenticated;
>
> grant insert, update, delete on table
>   public.works, public.posts, public.products, public.announcements, public.partners,
>   public.commission_prices
>   to authenticated;
>
> grant update on table public.commission_settings to authenticated;
>
> grant select on table public.admin_emails to authenticated;
> revoke all on table public.admin_emails from anon;
>
> grant usage, select on sequence
>   public.works_id_seq, public.posts_id_seq, public.products_id_seq, public.announcements_id_seq,
>   public.partners_id_seq, public.commission_prices_id_seq
>   to authenticated;
>
> grant execute on function public.is_admin() to anon, authenticated;
> ```
>
> 這些授權只是讓 API 碰得到這些表；誰能讀哪幾列、誰能寫，仍然由 RLS 決定：訪客只讀得到已上架的資料，只有管理員能寫入。

**方法 B：用 Supabase CLI**（會用終端機的話）

```sh
npx supabase login
npx supabase init            # 只是產生 supabase/config.toml；問要不要產生 VS Code 設定可以選 N
npx supabase link --project-ref <專案代號>   # 專案網址 https://<專案代號>.supabase.co
npx supabase db push
```

## 3. 匯入初始內容（seed）

1. 在 SQL Editor 開一個新的 query，把 `supabase/seed.sql` 全部貼上，按 **Run**。
2. 匯入的內容：
   - **9 件作品**，來自舊站裡你自己的圖。只有「師徒」（原創）設成上架；其他作品是委託圖、贈圖或二創，授權狀態先標成「授權確認中」，**沒有上架**。資料庫會擋住授權未確認的作品上架；確認授權後，在後台改授權狀態，就能上架。
   - **6 張商會夥伴名片**：只有你自己的名片上架，其他 5 張是真實的第三方，先不上架，請問過對方再上架。舊資料裡的 example.com 網址、疑似假的 Facebook 帳號、樣板名片和舊 aol 信箱都已經拿掉。
   - **5 個委託價目**：舊委託頁的參考價格。
   - **委託狀態**：設成「暫停」，等第 7 步做好 Google 表單再開。
   - 舊站寫死的假文章、假商品、假公告**一律不匯入**，這些頁面會顯示「還沒有內容」，等你從後台新增。
3. seed 也可以重複執行，不會覆蓋你在後台改過的內容。

## 4. 上傳初始圖片

seed 裡的作品和夥伴圖片放在 repo 的 `supabase/seed/media/`，要上傳到 Storage 才看得到。在自己電腦的 repo 資料夾用 PowerShell 執行：

```powershell
npm ci
$env:SUPABASE_URL = "https://<專案代號>.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY = "<Project Settings → API Keys 裡的 service_role / secret key>"
npm run seed:media
Remove-Item Env:SUPABASE_SERVICE_ROLE_KEY   # 用完立刻清掉
```

每個檔案會印一行 `✓ seed/works/c.webp`，最後印「完成。」就成功了。

不想用終端機的話，也可以在 **Storage → media** 手動建立資料夾 `seed/works`、`seed/partners`，再把 `supabase/seed/media/works/*`、`supabase/seed/media/partners/*` 拖進去。檔名必須和原本一樣。

## 5. 設定登入與管理員

### 5-1. 設定登入連結要回到哪裡

**Authentication → URL Configuration**：

- **Site URL**：`https://catboss1995.github.io/ravBoss.com/`
- **Redirect URLs** 按 Add URL，加入下面兩個：
  - `https://catboss1995.github.io/ravBoss.com/admin`
  - `http://localhost:5173/ravBoss.com/admin`（本機開發用；不會在本機開發可以不加）

之後改用自訂網域（例如 `https://ravboss.com`）時，要把新網址的 `/admin` 也加進來。

### 5-2. 建立管理員帳號

**Authentication → Users → Add user → Create new user**：

- Email：填你要當管理員的信箱
- Password：可以先隨便產生一組長密碼（不用記），第一次用登入連結進後台後，再到「帳號設定」換成自己的密碼（第 8 步）。也可以直接在這裡填你要用的密碼（至少 8 個字元）
- 勾選 **Auto Confirm User**

### 5-3. 把信箱加進管理員名單

到 **SQL Editor** 執行下面這段，把信箱換成你的（**這段只在 Supabase 裡執行，不要把信箱寫進 repo**）：

```sql
insert into public.admin_emails (email, note)
values (lower('把這裡換成你的管理員信箱'), '站主')
on conflict (email) do nothing;

-- 確認：應該會看到你的信箱
select email, created_at from public.admin_emails;
```

另一種做法是把帳號的 `app_metadata.role` 設成 `admin`，效果一樣，兩種擇一即可：

```sql
update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'
 where email = lower('把這裡換成你的管理員信箱');
```

要移除管理員，就 `delete from public.admin_emails where email = '…';`。

### 5-4. 關閉公開註冊（建議）

**Authentication → Sign In / Providers**（舊介面在 Providers → Email）：

- 關掉 **Allow new users to sign up**。後台登入表單本來就不會幫陌生人建立帳號，關掉註冊後，別人連直接呼叫 API 註冊都不行。
- **Email** provider 保持開啟（密碼登入和登入連結都需要它）。
- 同一頁的 **Minimum password length** 建議改成 `8`，和後台的檢查一致（Supabase 預設是 6）。
- **Secure password change**（變更密碼前要求最近登入過）可開可不開。開啟時，如果距離上次登入太久，後台變更密碼會提示「請先登出，再用登入連結重新登入後立刻變更密碼」，照做即可。

> 備註：就算有人註冊成功，只要信箱不在名單裡，他也讀不到未上架內容、改不了任何資料，因為資料庫會檢查。
>
> Supabase 內建的寄信服務每小時只能寄幾封信，後台登入夠用。如果常收不到信，可以到 **Authentication → Emails → SMTP Settings** 改用自己的寄信服務。

## 6. 讓 GitHub Pages 網站連上 Supabase

1. Supabase **Project Settings → API Keys**（或 Data API）複製兩個值：
   - **Project URL**：`https://<專案代號>.supabase.co`
   - **anon / publishable key**
2. 到 GitHub repo **Settings → Secrets and variables → Actions**，切到 **Variables** 分頁，按 **New repository variable**，新增兩個變數：

   | Name | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | Project URL |
   | `VITE_SUPABASE_ANON_KEY` | anon / publishable key |

   anon key 本來就會出現在網站的 JavaScript 裡，放 Variables 就可以。如果比較習慣放 **Secrets**，用同樣的名字也行，workflow 兩邊都會讀。
3. 到 **Actions → Deploy to GitHub Pages → Run workflow** 重新部署一次（之後每次 push 到 main 都會自動部署）。
4. 沒設定這兩個變數時，網站一樣建置得起來，只是每頁都會顯示「內容準備中」，後台會顯示設定說明。

本機開發：把 `.env.example` 複製成 `.env.local`，填入同樣兩個值，再執行 `npm run dev`。`.env.local` 不會被 commit。

## 7. 建立委託 Google 表單

1. 到 <https://forms.google.com> 建立表單。下面是建議的欄位，從舊網站的委託表單整理而來，可以自己增減：
   - 基本：委託人暱稱、Email（或在設定裡開啟「收集電子郵件地址」）、社群聯絡方式與帳號
   - 委託內容：委託類型（頭像、半身、全身、三視圖、情境插畫、表情貼圖、Live2D 立繪、Logo、其他）、內容敘述
   - 角色設定：角色名稱、性別、種族、年齡、身高、外觀特徵、衣著、個性、氣氛或背景、差分需求、參考圖連結（或用「檔案上傳」題型，填表人需要登入 Google）
   - 規格用途：尺寸、使用用途、是否營利使用
   - 時程：截稿日期、公開時間、公開時要標註什麼、能不能直播製作
   - 預算與付款：金額預算、匯款方式
   - 條款確認：已閱讀委託流程、修改次數、授權範圍（核取方塊，設為必填）
2. **回覆**分頁 → **連結至試算表**，回覆會自動存進 Google 試算表。
3. **回覆**分頁 → 右上角 ⋮ → **取得新回覆的電子郵件通知**，新委託就會寄到你的 Google 帳號信箱。
4. 按右上角 **傳送** → 連結圖示 → 複製網址：
   - 只想顯示「開啟委託表單」按鈕：短網址（forms.gle）或完整網址都可以。
   - 想把表單直接嵌在委託頁裡：取消勾選「縮短網址」，複製完整的 `https://docs.google.com/forms/d/e/…/viewform` 網址。

## 8. 在後台開放委託

1. 打開 `https://catboss1995.github.io/ravBoss.com/admin`。
   - 已經有密碼：輸入管理員信箱和密碼，按「登入」。
   - 還沒設定密碼（或忘記密碼）：按下方的小連結「忘記密碼？寄登入連結給我」，輸入管理員信箱，按「寄登入連結」，再到信箱點連結（請用同一個瀏覽器開），會回到後台並自動登入。
2. **第一次登入請先設定密碼**：到 **帳號設定** 分頁，在「設定／變更密碼」輸入新密碼兩次（至少 8 個字元），按「更新密碼」。之後就能直接用信箱＋密碼登入，不用每次收信。建議讓瀏覽器或密碼管理工具記住這組密碼。
3. **委託鐵匠鋪**分頁：貼上 Google 表單網址，視需要勾選「內嵌」，勾選「開放委託」，填狀態說明（例如「目前排單 3 位」），按儲存。
4. 打開公開的委託頁確認狀態、價目和表單都正確。

---

## 後台怎麼用

| 分頁 | 管理的內容 | 備註 |
|---|---|---|
| 冒險相簿 | 作品：標題、主圖、分類、標籤、年份、媒材、尺寸、完成日期、製作時間、說明、創作過程、相關圖片／YouTube 影片、授權狀態、精選、上架 | 「授權確認中」或「不公開」的作品不能上架。勾「精選」會顯示在首頁 |
| 相簿分類 | 冒險相簿上方的分類圖卡：名稱、分類圖、排序 | 名稱要和作品的「分類」一字不差。「全部」沒放圖時用網站內建的插圖。刪除分類或換圖不會刪掉 Storage 裡的圖（分類圖常沿用作品圖） |
| 冒險日誌 | 文章：標題、封面、分類、標籤、摘要、內文、發布時間、精選 | 內文是純文字，空一行就是新段落。勾「精選」的第一篇會變成日誌頁最上方的大卡 |
| 公會市集 | 商品：名稱、圖片、價格、分類、說明、外部購買連結 | 不做購物車和金流，按鈕直接連到外部平台 |
| 布告總覽 | 公告：標題、摘要、內文、分類、標籤、圖片、連結、布告右下角小字、重要（置頂）、發布時間 | 首頁布告欄顯示最新 9 則 |
| 商會夥伴 | 名片：名稱、小標、介紹、頭像、名片背景圖、多個連結、宣傳區塊 | 第三方內容請先取得同意 |
| 委託鐵匠鋪 | 開放狀態、狀態說明、Google 表單網址、是否內嵌，以及價目項目 | 開放前必須先填表單網址 |
| 帳號設定 | 設定／變更自己的登入密碼 | 新密碼要輸入兩次、至少 8 個字元 |

- **↑ ↓**：調整在公開頁的排列順序。
- **上架／下架**：只想暫時不公開時用這個，資料和圖片都會保留。
- **刪除**：會一起刪掉這筆資料在 Storage 裡的圖片，無法復原。
- 圖片限 JPG、PNG、WebP、GIF、AVIF，單張 10 MB 以內。建議先轉成 WebP、長邊 2000px 左右再上傳，網站會比較快。
- 手機也能操作：分頁可以左右滑動，編輯畫面會全螢幕顯示。

## 疑難排解

- **忘記密碼**：登入頁按「忘記密碼？寄登入連結給我」，用信裡的連結登入後，到 **帳號設定** 設定新密碼。
- **顯示「信箱或密碼不正確」**：為了不讓別人試出哪些信箱是管理員，不管是信箱打錯、密碼錯，還是這個帳號還沒設定過密碼，都只會顯示這一句。確定信箱沒打錯的話，改用登入連結登入再重設密碼。
- **顯示「嘗試次數太多」**：Supabase 會限制短時間內的登入和寄信次數，等幾分鐘再試。
- **點登入連結後回到後台，但還是要求登入**：確認第 5-1 步的 Redirect URLs 有加 `…/ravBoss.com/admin`，並且用寄信時同一個瀏覽器開連結（登入流程會用到那個瀏覽器存的驗證碼）。
- **顯示「沒有管理權限」**：該信箱不在 `admin_emails` 名單裡，或帳號尚未驗證信箱。照第 5-2、5-3 步檢查。
- **公開頁一直顯示「內容準備中」或後台出現 `permission denied`**：如果是 permission denied，代表 API 授權沒設好，請再跑一次第 2 步的 grant SQL。顯示「內容準備中」則可能是第 6 步的變數沒設定，或設定後還沒重新部署。也可能內容都還沒上架。
- **顯示「暫時連不上內容資料庫」**：Supabase 專案可能被暫停了。免費方案一週沒有任何請求會自動暫停，到 Supabase 後台按 Restore 就能恢復。
- **圖片破圖**：第 4 步的初始圖片沒上傳，或檔案路徑不一致。

## 本機驗證（給開發者）

- `npm test` 會用 PGlite（WASM 版 Postgres）實際執行 migration 和 seed，驗證 RLS 權限；也會跑元件測試。不需要 docker。
- `supabase/tests/supabase-stub.sql` 只是在一般 Postgres 上模擬 Supabase 的 `auth`、`storage` schema 和角色，**不要在真的 Supabase 專案執行**。
