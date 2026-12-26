# RavBoss.com

貓大 Fezā 的個人作品網站。Vue 3 + Vite 靜態站，部署在 Cloudflare Pages：<https://ravboss.tw/>

## 架構

- **公開站**：`frontend/src`，history 路由，push 到 `main` 後由 Cloudflare Pages 自動建置部署（指令 `npm run build`、輸出 `dist`）；GitHub Actions 負責測試。
- **內容**：存在 Supabase（Postgres、Auth、Storage）。前端用 supabase-js 和 anon key 直接讀取，權限由資料庫 RLS 把關。
- **後台**：`/admin`，用 Supabase Auth 的 Email 登入連結登入，只有管理員能新增、編輯、刪除、排序、上下架和上傳圖片。
- **委託表單**：Google 表單和試算表，網址可以在後台設定。

舊的 Express/MongoDB 後端和職訓版 Dashboard 已經移除，保存在 archive tag `archive/training-2025-10`。

## 開發

```sh
npm ci
cp .env.example .env.local   # 填 VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY（不填也能跑，會顯示空狀態）
npm run dev                  # http://localhost:5173/
npm test                     # 單元與元件測試，以及用 PGlite 驗證 migration 和 RLS
npm run build                # 產出 dist/
```

## Supabase

- `supabase/migrations/`：資料表、RLS、Storage bucket 與權限
- `supabase/seed.sql`、`supabase/seed/media/`：初始內容與圖片（`npm run seed:media` 上傳）
- 設定步驟：[docs/supabase-setup.md](docs/supabase-setup.md)
