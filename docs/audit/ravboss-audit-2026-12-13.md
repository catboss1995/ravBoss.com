# ravBoss.com 盤點報告與 Task 1「修復建置與部署」方案

- 日期：2026-12-13
- 盤點對象：GitHub `catboss1995/ravBoss.com`
  - `main`：b5e4bc1（2025-10-01，最後一次 commit）
  - `master`：8845165（2025-09-25）
  - `gh-pages`：49bbf86（2025-10-01，Actions 部署 b5e4bc1 的產物）
- 範圍：只讀盤點與提方案。沒有 push、沒有開 PR、沒有建立 branch/tag，也沒有改 GitHub 設定。修復是在暫存資料夾的一份複本裡試做的，修補檔存在 `docs/audit/task1-build-fix.patch`（還沒套用到 repo，也沒有 commit）。
- 對照文件：`C:\obsidian01\obsidian01\ravboss-website-rebuild-plan.md`（以下簡稱「計畫書」）

---

## 0. 先講結論

1. **計畫書列的部署問題，有一半是看 `master` 寫的。** 「frontend 沒有 package.json、Actions 進 `frontend` 跑 `npm ci`、快取路徑指向 `frontend/package-lock.json`、發布 `frontend/dist`」這些，在 `master` 上都是真的。`main` 在 2025-09-30 的 commit 659a7dc 已經改成在根目錄執行 `npm ci`、`npm run build` 並發布 `./dist`。**現在的 `main` 在乾淨環境下 `npm ci && npm run build` 會成功**（本機實測結果在 §4.5），而且 gh-pages 有 2025-10-01 的成功部署。
2. **真正還沒解決的部署問題**有五個：
   - Vite 沒有用到 `frontend/public`，所以 `404.html` 從來沒有進到產物裡。
   - 路由用 hash 模式，網址長成 `/#/about`，直接開 `/ravBoss.com/about` 會看到 GitHub 的 404 頁。
   - `base` 寫死成 `/ravBoss.com/`，之後改用自訂網域時會整站壞掉。
   - 沒有 CNAME。
   - **`ravboss.com` 的 DNS 現在不是指向 GitHub Pages**：它解析到 207.58.174.179，HTTPS 回 401 Unauthorized。GitHub Pages 的設定是 `cname: null`。
3. **`/api` 在 GitHub Pages 上不會讓頁面空白，但會顯示假資料。** 每個頁面在 `axios.get('/api/...')` 失敗（404）後，都會改用寫死在元件裡的「模擬資料」，所以公開站現在顯示的作品、商品、日誌和公告，全部是程式裡寫死的範例內容。
4. **安全問題比計畫書寫的更多**：
   - 後端的作品集、公告、委託三組路由，新增、修改、刪除都**不用驗證**。
   - `/api/auth/register` 對外開放。
   - JWT 有寫死的預設 secret。
   - 前端 Login 頁把測試帳密直接顯示在畫面上。
   - 預設管理員密碼出現在 5 個檔案裡（§2 第 8 點）。
   - 我沒找到後端曾經部署上線的證據（沒有 Procfile 或雲端設定，只有本機用的 pm2 設定 `ecosystem.config.js`）。
5. 計畫書說「Repo 內只有一張 Logo」，這只適用於 `master`。**`main` 有 35 張圖**，其中至少十幾張是 Fezā 自己的作品（§3）。

---

## 1. 現況盤點（main）

### 1.1 目錄與建置結構

```
/ (repo 根目錄)
├─ package.json          ← 唯一的前端 package（name: ravboss-frontend）
├─ package-lock.json
├─ vite.config.js        ← root 是 repo 根目錄，outDir: dist
├─ index.html            ← Vite 入口，載入 /frontend/src/main.js
├─ config/images.js      ← 被 Portfolio.vue 用 ../../../config/images.js 引用（在 frontend 外面）
├─ frontend/
│  ├─ public/            ← ⚠ Vite 沒有用到（publicDir 預設是 ./public，這個資料夾不存在）
│  │   ├─ 404.html, index.html（舊入口，已經沒用）, 6 張 webp（跟 src/assets 重複）
│  └─ src/  App.vue, main.js, router/, views/, components/, services/, styles/, assets/
├─ backend/              ← Express + Mongoose，有自己的 package.json
├─ .github/workflows/deploy.yml
├─ ecosystem.config.js   ← pm2 設定（cwd ./backend, PORT 5000）
└─ *.bat                 ← Windows 本機啟動腳本
```

- `package.json:4` 的 `homepage` 指向 `https://catboss1995.github.io/ravBoss.com`。這是 CRA 留下的欄位，Vite 不會讀。
- `package.json:11` 有 `deploy: gh-pages -d dist`，跟 Actions 是兩套部署方式。`gh-pages` 這個套件同時列在 dependencies（:22）和 devDependencies（:26）。
- 用不到或放錯的依賴：
  - `react-icons`（:17）：React 的套件，卻在 Vue 元件 `frontend/src/views/News.vue:202,206` 裡當成元件註冊。這樣在 Vue 裡沒辦法正確渲染，是一個 bug。
  - `tilt.js`（:18）：jQuery 外掛，程式裡沒有用到。
  - vanilla-tilt：npm 版（`App.vue:102`）和 CDN 版（`index.html:12`）都載入了。

### 1.2 路由（`frontend/src/router/index.js`）

| 路徑 | 元件 | 主選單文字 | 資料來源 |
|---|---|---|---|
| `/` | Home.vue | 旅程起點（Logo） | announcementService（`/api/announcements` 失敗時改用預設公告） |
| `/portfolio` | Portfolio.vue（1014 行） | 冒險相簿 Portfolio | `/api/portfolio` 失敗時改用寫死資料 |
| `/work/:id` | WorkDetail.vue | – | `/api/portfolio/:id` 失敗時改用寫死的 mockWorks |
| `/commission` | Commission.vue | 委託鐵匠鋪 Commission | 前端表單，透過 **EmailJS** 寄信（不走 /api） |
| `/terms` | Terms.vue | 委託契約 Terms | 靜態內容 |
| `/news` | News.vue | 冒險日誌 Blog | `/api/posts` 失敗時改用寫死資料 |
| `/store` | Store.vue | 公會市集 Goods | `/api/store` 失敗時改用寫死的假商品 |
| `/about` | About.vue | 工會資訊 About | 靜態內容 |
| `/board` | Board.vue | 告示板 Board | announcementService，另外用 picsum／placeholder 抓隨機圖 |
| `/links` | Links.vue | 冒險者 Friends Links | 靜態內容（朋友與工作室名片） |
| `/login` | Login.vue | 主選單的入口已註解掉（`App.vue:78,85`） | 前端寫死的帳密比對 |
| `/dashboard` | Dashboard.vue（1504 行） | – | `requireAuth`：localStorage 有任何 token 就能進；資料由 `dataService` 存在 localStorage |
| `/:pathMatch(.*)*` | NotFound.vue | – | – |

- `router/index.js:27` 用的是 `createWebHashHistory`，網址長成 `https://catboss1995.github.io/ravBoss.com/#/about`。
- `router/index.js:17-24` 的守衛只看 localStorage 有沒有 token，任何人都可以自己塞一個 token 進到 /dashboard。不過資料只存在這個人自己的瀏覽器裡，影響不到別人。

### 1.3 元件與服務

- `components/EditPortfolioModal.vue`、`components/Links.vue`：**沒有被任何地方引用**。Dashboard 裡另外內嵌了一份。
- `services/api.js`（557 行，含 localStorage 備援）：**沒有被任何地方 import**，是死碼。
- `services/dataService.js`：Dashboard 專用，把預設資料塞進 localStorage。
- `services/announcementService.js`：Home 和 Board 共用。
- `services/imageManager.js`、`services/mockData.js`、`views/Dashboard-backup.vue`：空檔或幾乎是空檔。`views/Dashboard.vue.backup` 是備份檔。
- `scripts/cardHover.js`：只被沒人引用的 `components/Links.vue` 引用。
- 同一批作品資料寫了三份，分別在 `Portfolio.vue`（:351 起，以及 :589 起的作品詳情）、`WorkDetail.vue:263,289` 和 `dataService.js:8` 起。

### 1.4 樣式

- `frontend/src/style.scss` 是全域樣式，`styles/_variables.scss` 放變數，每個頁面各有一支 scss（about、board、commission、dashboard、home、links、login、navbar、news、pages、portfolio、store、terms、work-detail，另外還有 anBtn、anSpark 動態按鈕和 `dashboard-additions.css`）。
- `styles/SCSS使用說明.md` 有寫用法說明。
- Font Awesome 6.4 從 cdnjs 載入（`index.html:10`）。

### 1.5 API 呼叫點（前端）

| 檔案:行 | 呼叫 | 失敗時 |
|---|---|---|
| `views/Portfolio.vue:346` | GET `/api/portfolio` | 寫死的作品清單 |
| `views/Portfolio.vue:589` | GET `/api/portfolio/:id` | 寫死的作品詳情 |
| `views/WorkDetail.vue:258,284` | GET `/api/portfolio`、`/api/portfolio/:id` | mockWorks |
| `views/Store.vue:79` | GET `/api/store` | 寫死的假商品 |
| `views/News.vue:282` | GET `/api/posts` | 寫死的假文章 |
| `services/announcementService.js:110` | GET `/api/announcements`（Home、Board 會用到） | defaultAnnouncements（:18） |
| `services/api.js:8` 起 | 整套 CRUD | **沒人 import，不會執行** |
| `views/Commission.vue:450-455,590-602` | EmailJS（`cdn.jsdelivr.net/npm/@emailjs/browser@3`） | 跳 alert 顯示錯誤 |

`Board.vue:113`、`Commission.vue:394` 有 import axios，但沒有實際呼叫。

### 1.6 後端結構（`backend/`）

- `server.js`：Express，用了 helmet、cors（全開）、morgan。MongoDB 連不上時也會繼續跑（:22-38）。掛載 `/api/auth`、`/api/posts`、`/api/portfolio`、`/api/commission`、`/api/store`、`/api/announcements`（:61-66）。
- `models/`：Announcement、Commission、Portfolio、Post、User（bcrypt）。
- `routes/store.js` 只有 8 行，是空殼。
- `services/memoryStore.js`：MongoDB 不在時改用記憶體資料，內含預設管理員。
- `scripts/create-admin.js`、`test-login.js`、`test-apis.js`：開發腳本。
- 連接埠設定不一致：`server.js:9` 預設是 3000；`.env.example:3` 和 `ecosystem.config.js:13` 是 5000；Vite proxy 指向 3000（`vite.config.js:13`）。
- 沒有任何雲端部署設定。GitHub Pages 只放靜態檔，所以公開站從來沒有連過這個後端。

### 1.7 部署設定

| 項目 | 現況 | 位置 |
|---|---|---|
| Actions 觸發 | push 到 `master` 或 `main` | `.github/workflows/deploy.yml:5` |
| 安裝與建置 | 根目錄 `npm ci`、`npm run build`（Node 20） | `deploy.yml:22-26` |
| 發布 | `peaceiris/actions-gh-pages@v3` 發布 `./dist` 到 `gh-pages` | `deploy.yml:28-32` |
| Actions 版本 | checkout@v3、setup-node@v3、peaceiris@v3，都是舊版 | 同上 |
| Vite base | 寫死 `'/ravBoss.com/'` | `vite.config.js:8` |
| outDir | `dist`（根目錄） | `vite.config.js:19` |
| publicDir | 沒設定，預設是 `./public`（**不存在**），所以 `frontend/public/*` 都不會進產物 | `vite.config.js` |
| SPA 404 | `frontend/public/404.html` 有寫，但①沒進產物；②就算進了，它導向的是 `/`，不是 `/ravBoss.com/` | `frontend/public/404.html:11` |
| 重新導向 hack | `index.html:13-24`（`?p=`）、`main.js:11-28`（sessionStorage）兩套。hash 路由用不到它們，兩套也沒有接在一起 | – |
| GitHub Pages 設定 | `build_type: legacy`、來源 `gh-pages` 的 `/`、`cname: null`、`https_enforced: true`，網址 `https://catboss1995.github.io/ravBoss.com/` | `gh api repos/.../pages` |
| CNAME | repo 和 gh-pages 都沒有 | – |
| ravboss.com DNS | A 207.58.174.179、AAAA 2604:9a00:1:107:…，**不是** GitHub Pages 的 185.199.108-111.153。`https://ravboss.com` 回 `401 Unauthorized` | `nslookup` / `curl -I` |
| 線上實測 | `/ravBoss.com/` 回 200；`/ravBoss.com/about` 回 **404**（GitHub 預設 404 頁）；`/api/portfolio` 回 404 | `curl` |
| Actions 執行紀錄 | API 查到 `total_count: 0`（紀錄可能已經過期或被刪掉）。gh-pages 上有 `deploy: <sha>` 的 commit，可以證明 2025-09/10 有成功部署過 | – |

---

## 2. 計畫書問題逐條驗證

| # | 計畫書說法 | 判定 | 證據 |
|---|---|---|---|
| 1a | frontend 目錄沒有自己的 package.json | **屬實，但不是問題本身**。`main` 只有根目錄一個 package，Actions 也是在根目錄執行，所以這個設計本身沒錯。 | `git ls-files` 只有 `/package.json` 和 `backend/package.json` |
| 1b | Actions 進 `frontend` 跑 `npm ci`，快取指向 `frontend/package-lock.json` | **在 main 上不屬實（已修好）**；**在 master 上屬實**。 | master：`.github/workflows/deploy.yml:19-20,22-30`；main 在 659a7dc（2025-09-30）改成 `deploy.yml:22-26` |
| 2 | Vite 輸出到根目錄 `dist`，部署卻發布 `frontend/dist` | **在 main 上不屬實**（`vite.config.js:19` 是 `dist`，`deploy.yml:32` 是 `./dist`，兩邊一致）。**在 master 上屬實**：master 的 `vite.config.js:19` 輸出到 `../dist`（也就是 repo 的上一層），但 deploy.yml:36 發布 `./frontend/dist`，三個路徑都不一樣。 | 同左 |
| 2b | （計畫書沒列）`frontend/public` 沒被 Vite 用到 | **新發現，屬實** | `vite.config.js` 沒有 `publicDir`；gh-pages 產物裡沒有 404.html，也沒有 public 的 webp |
| 3 | `/api` 在 GitHub Pages 上會壞，頁面空白或永遠在載入 | **部分屬實**。頁面**不會**空白，因為每個 catch 都改用寫死的模擬資料，結果是公開站**全部顯示假資料**。真正會壞的是 Login 和 Dashboard 所代表的「後台管理」，不過那些改動只存在單一瀏覽器的 localStorage。 | §1.5 表格；`curl https://catboss1995.github.io/api/portfolio` 回 404 |
| 4 | Repo 內只有一張 Logo | **在 main 上不屬實**（35 張圖，見 §3）；**在 master 上屬實**（只有 `frontend/src/assets/LOGO-s.png`）。 | `git ls-tree` |
| 5a | 電話是範例號碼 | **在 main 上不屬實**（main 裡找不到電話號碼）；**在 master 上屬實**：`frontend/src/views/Terms.vue:82`（+886-123-…）。 | grep |
| 5b | 社群連結多半是 `ravboss` 或 `example.com` | **部分屬實**。About 頁的社群連結都長得像真實帳號（`About.vue:38-70`：Plurk、Bluesky、Instagram、ArtStation、Discord、DeviantArt），要請主人確認是不是**目前**在用的帳號。範例或假資料出現在：`Links.vue:177`（techblog.example.com）、`:178`（facebook.com/techcreator，疑似假帳號）、`:144`（已註解的 calendly.com/example）、`:235`（via.placeholder 頭像）、`:243-249`（一張名片的所有連結都指向同一個 threads 帳號，像是佔位資料）；`dataService.js:164,174,184,194`（ming@、hua@、jay@、mei@example.com 假委託人）；`Commission.vue:598`（no-reply@example.com 當成 reply_to 的預設值）；`api.js:65`、`Login.vue:73`（admin@ravboss.com）。master 另外還有 `Links.vue:139,144`（example.com/creators、/designers）。 | grep |
| 6 | 奇幻命名蓋住定位 | 屬實（這是設計判斷）。主選單只有奇幻名稱加小字英文（`App.vue:21-76`），About 頁的標題是「烏鴉/貓大」（`About.vue:11`），站內沒有出現「Fezā」。 | – |
| 7 | 維護成本過高（MongoDB、JWT、後台、商店、公告） | 屬實。另外 Dashboard 只是一個 localStorage 編輯器，沒有真的寫到後端。 | `Dashboard.vue:540,702-1061` |
| 8 | 公開 repo 有預設管理員憑證 | **屬實，而且不只一處**。依規定只列檔名和行號，不抄密碼：<br>• `backend/scripts/create-admin.js:24-26`（建立 admin，密碼寫死在 :26）<br>• `backend/test-login.js:18-20,30,35`<br>• `backend/services/memoryStore.js:81-84,193`（:193 讓寫死的密碼對任何使用者都能登入，等於萬用密碼）<br>• `frontend/src/views/Login.vue:40`（**直接顯示在公開登入頁上**）、`:66,90,93`<br>• `frontend/src/services/api.js:61,77`<br>master 也有相同的 `create-admin.js` 和 `test-login.js`。 | grep |
| 9 | （計畫書沒列）其他安全問題 | **新發現**：<br>• `backend/routes/auth.js:6`、`backend/routes/posts.js:17`：JWT_SECRET 沒設定時會用寫死的預設字串<br>• `backend/routes/portfolio.js:74,85,102`、`announcements.js:35,46,63`、`commission.js:34,45,62`：新增、修改、刪除**都沒有驗證**<br>• `backend/routes/auth.js:9`：`/register` 對外開放<br>• `backend/server.js:17`：cors 全開<br>• `backend/server.js:28-29`：mongoose 7 已經不需要的舊選項<br>• `Commission.vue:402-404,455`：EmailJS 的 service、template、public key 和收件信箱都寫在前端。EmailJS 的 public key 本來就是公開的，但建議到 EmailJS 後台開啟網域白名單和頻率限制，避免被濫用來發垃圾信 | grep |
| 10 | （計畫書沒列）其他會壞的外部依賴 | `config/images.js:4` 的 CDN_BASE 指向 `cdn.jsdelivr.net/gh/catboss1995/ravBoss.com@main/images`，**repo 裡沒有 `images/` 目錄**，所以分類圖和作品圖一定 404，然後掉到 `via.placeholder.com`（:66）。via.placeholder.com 這個服務本身也已經不穩定或停止了。`Board.vue:238-242,267` 用 picsum 和 via.placeholder 抓隨機圖。 | – |
| 11 | （計畫書沒列）程式 bug | • `News.vue:202,206`：React 的 icon 當成 Vue 元件<br>• `dataService.js:14-15` 等：圖片路徑寫成 `/assets/c.webp`，但建置後的檔名有 hash 而且要加 base，所以 Dashboard 的預設圖片都會壞<br>• `api.js:43` 的 `location.href='/login'` 會跳出 base（不過 api.js 沒人用） | – |

### master 分支是什麼、跟 main 差在哪

- **master**：9 個 commit，全部在 2025-09-25 的 02:55 到 10:11 之間，第一個是「Initial commit: Vue + Vite frontend and Node.js + Express backend with MongoDB」。這是專案最早的雛形，內容有：
  - 一套純 HTML 的 `pages/*.html` 和 `pages/styles.css`（about、announcements、commission、index、links、portfolio、store、terms、work_detail、404），看起來是改用 Vue 之前的靜態版。
  - 早期的 Vue 頁面（同一批 view 名稱，但內容比較短），只有一張 Logo 圖。
  - `vite.config.js` 用 `NODE_ENV` 切換 base，outDir 是 `../dist`。
  - Actions 進 `frontend` 執行（計畫書第 1、2 點的問題來源）。
  - 跟 main 一樣的 `backend/`（少了 `test-apis.js` 和 `services/memoryStore.js`）。
- **main**：38 個 commit，從 2025-09-25 到 2025-10-01，**跟 master 沒有共同祖先**（`git merge-base` 找不到）。看起來是在另一個資料夾重新 `git init` 後推上來的。跟 master 比：
  - 108 個檔案有差異（+13,883 / −1,526 行）
  - 刪掉了 `pages/`
  - 加了 35 張圖、Dashboard、dataService 和 memoryStore
  - 修好了 Actions 的路徑
  - 路由改用 hash 模式
- **gh-pages**：Actions 的部署產物，最後一次是 2025-10-01 對應 main 的 b5e4bc1。裡面只有 `index.html`、`assets/` 和 `.nojekyll`，**沒有 404.html，也沒有 CNAME**。
- 判斷：master 沒有 main 以外的獨特價值，唯一的例外是 `pages/` 那套純 HTML 版。可以封存起來，不需要合併。

---

## 3. 可重用資產與必須移除的範例資料

### 3.1 可以重用（請主人確認版權和授權）

**圖片（`frontend/src/assets/`）：看起來是 Fezā 的作品或角色**

| 檔案 | 大小 | 目前用途、推測內容 |
|---|---|---|
| c.webp | 504 KB | 「森林中的萊菲」 |
| character_ligh.webp | 456 KB | 角色圖 |
| sceneB.webp | 376 KB | 場景插畫 |
| flll.webp | 112 KB | 「寶藏菲爾」 |
| kalu.webp、iyaya.webp | 160 / 60 KB | 角色 |
| cl01.webp、cl02.webp | 108 / 100 KB | 角色或線稿 |
| sk01.webp、sk02.webp、sketch.webp | 144 / 68 / 156 KB | 草稿、隨筆 |
| dlc02-1.webp、dlc02-2.webp | 56 / 248 KB | 系列作品 |
| hand.webp | 156 KB | 手繪 |
| money01.webp、money02.webp | 224 / 244 KB | 作品或商品圖（`money02.jpg` 1.4 MB 是沒用到的重複檔） |
| aln.webp、all.webp | 52 / 32 KB | 分類封面 |
| me.png | **2.5 MB** | About 頁的自畫像或形象圖，要壓縮 |
| avatar.webp | 8 KB | 頭像 |
| LOGO-s.png | 20 KB | Logo，目前也拿來當 favicon |
| 12.png、announcements/1110.jpg | 228 / 484 KB | 公告用圖（1110.jpg 沒被引用） |

**可能不是 Fezā 的素材，要確認來源**

- `fantasy-river-scene.jpg`（3.6 MB）：首頁主視覺，看起來像通用奇幻素材。計畫書要求改用自己的代表作。
- `woodBk01.png`、`woodBk02.png`（2.2 / 2.8 MB）：木紋背景。
- `ads01.jpg`、`ads02.jpg`、`ads06.jpg`、`logo02.jpg`、`logo03.jpg`、`logo04.jpg`：朋友和工作室的廣告圖或 Logo（Links 頁用）。屬於第三方素材，要先確認還能不能用。

**程式與內容**

- `Terms.vue`（381 行）：委託契約內容，包括流程、範圍、付款、修改等章節。可以整理成 Task 5 的 Markdown 素材。
- `Commission.vue`：需求表單的欄位設計（角色名稱、種族、外觀、衣著、尺寸、用途、商用、預算、截稿日）和 `prepareFormSummary()`（:526 起），可以直接拿來用在 Task 5 的「需求摘要」。
- `Portfolio.vue` 的作品資料結構（title、category、tags、software、dimensions、gallery 和 YouTube 創作過程影片，見 :665、682、750、788 的 youtu.be 連結）可以轉成 Task 2 的作品 JSON schema 雛形。
- About 頁的自我介紹和社群連結（`About.vue:11-70`）。
- Links 頁的朋友和工作室名片（雜貓窩萬事屋、Sylvain Mark 同羽工作室、田甜甜老師等）。這些是真實的人，是否保留由主人決定。
- 奇幻命名對照表（`App.vue:21-76`），可以改成副標。
- 視覺元件：`styles/anBtn.scss`、`anSpark.scss`（按鈕動態）、vanilla-tilt 卡片傾斜（`App.vue:147`）、`scripts/cardHover.js`。

### 3.2 必須移除或替換

| 類別 | 位置 |
|---|---|
| 假作品、假文章、假商品、假公告（寫死在元件裡的模擬資料） | `Portfolio.vue:351` 起和 :589 起、`WorkDetail.vue:263,289`、`Store.vue:84` 起（例如「奇幻冒險畫冊 NT$800」）、`News.vue:288` 起（例如 views: 1250 這類假瀏覽數）、`announcementService.js:18` 起、`dataService.js` 全檔 |
| example.com 和假委託人 | `dataService.js:164,174,184,194`、`Commission.vue:598`、`Links.vue:144,177,178` |
| 佔位圖服務 | `config/images.js:4,66`、`Board.vue:238-242,267`、`Links.vue:235` |
| 預設帳密與假登入 | `Login.vue:40,66-93`、`api.js:61-77`、`backend/scripts/create-admin.js`、`backend/test-login.js`、`backend/services/memoryStore.js:81-84,193` |
| 死碼與備份 | `services/api.js`、`services/imageManager.js`、`services/mockData.js`、`views/Dashboard-backup.vue`、`views/Dashboard.vue.backup`、`components/EditPortfolioModal.vue`、`components/Links.vue`、`frontend/public/index.html`、`frontend/public/*.webp`（跟 assets 重複）、`assets/money02.jpg`、`assets/woodBk01.png` |
| 公開站不需要的功能（第一版） | `/login`、`/dashboard` 路由、`backend/` 整個目錄（封存後再從 main 移除） |
| 開發雜項 | `.github/chatmodes/01.chatmode.md`、`*.bat`、`bat使用說明.md`、`ecosystem.config.js`（隨後端一起封存） |

---

## 4. Task 1 修復方案

### 4.1 原則

- **維持「根目錄單一 package、原始碼放在 `frontend/src`」的結構**。這個結構現在已經能正常建置，搬目錄只會增加 diff，對結果沒有好處。只要把 Vite 該讀的資料夾設定清楚就好。
- 改用 history 模式的正式路徑（`/about`、`/portfolio`），讓 Task 7 可以做 SEO 和分享預覽。舊的 `/#/xxx` 連結在進站時自動轉成新路徑。
- 部署路徑用一個環境變數切換，同一份程式就能支援 `github.io/ravBoss.com/` 和自訂網域 `/`。

### 4.2 要改的檔案（已在複本裡試做，修補檔：`docs/audit/task1-build-fix.patch`）

| 檔案 | 改法 |
|---|---|
| `vite.config.js` | `base: process.env.SITE_BASE \|\| '/ravBoss.com/'`；加上 `publicDir: 'frontend/public'`；`emptyOutDir: true`；拿掉沒有作用的 `rollupOptions.manualChunks: undefined`。 |
| `index.html` | favicon 改成 `/frontend/src/assets/LOGO-s.png`，Vite 會加 hash 和 base（原本是相對路徑 `./frontend/...`，type 也標錯成 svg）。拿掉重複的 vanilla-tilt CDN。拿掉沒有作用的 `?p=` hack，換成「`#/xxx` 轉成 `BASE/xxx`」的相容腳本，用 `%BASE_URL%`，建置時由 Vite 代入。 |
| `frontend/src/router/index.js` | `createWebHashHistory` 改成 `createWebHistory(import.meta.env.BASE_URL)`。 |
| `frontend/src/main.js` | 刪掉 sessionStorage 重新導向的 hack（:11-28）。 |
| `scripts/spa-fallback.mjs`（新增） | 建置後把 `dist/index.html` 複製到 `dist/<route>/index.html`（about、portfolio、commission、board、store、links、terms、news），讓這些路徑回 **200**。同時複製成 `dist/404.html`，未知路徑或 `/work/:id` 會由 Vue Router 接手，顯示 NotFound 頁或作品頁。 |
| `package.json` | `build: vite build && node scripts/spa-fallback.mjs`；拿掉 `deploy` 腳本、`homepage`、重複的 `gh-pages`、`react-icons`、`tilt.js`；加上 `engines.node >=20`。同步更新 `package-lock.json`。 |
| `frontend/src/views/News.vue` | 把 React 的 `GiScrollUnfurled` 換成 Font Awesome 的 `<i class="fas fa-scroll">`（不然拿掉 react-icons 後建置會失敗）。 |
| `frontend/src/services/api.js:43` | 改成 `import.meta.env.BASE_URL + 'login'`（這支檔案 Task 2 會整個刪掉，這裡只是暫時修正）。 |
| `frontend/public/404.html`、`frontend/public/index.html` | 刪除。404.html 由 spa-fallback 產生，index.html 是舊入口。 |
| `frontend/public/CNAME`（**等主人決定網域後才加**） | 內容是 `ravboss.com`。publicDir 設好後，這個檔會自動進 `dist/`。 |
| `.github/workflows/deploy.yml`（**只提方案，沒有改**） | 見 §4.3。 |

> 修補檔用 `git apply docs/audit/task1-build-fix.patch` 就能套用（以 main b5e4bc1 為基準）。§3.2 列的假資料這一步**不處理**，那是 Task 2 的範圍。

### 4.3 GitHub Actions 建議（需要主人到 Settings 操作，所以這次沒有改）

**方案 A（建議）：改用 GitHub 官方的 Pages Actions**

前提：主人要到 Settings → Pages 把 Source 改成「GitHub Actions」。改完後，`gh-pages` 分支就只剩歷史紀錄的用途。

```yaml
name: Deploy to GitHub Pages
on:
  push:
    branches: [main]          # 拿掉 master
  pull_request:               # PR 只建置、不部署
  workflow_dispatch:
permissions:
  contents: read
  pages: write
  id-token: write
concurrency:
  group: pages
  cancel-in-progress: true
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm            # 預設讀根目錄的 package-lock.json
      - run: npm ci
      - run: npm run build
        env:
          SITE_BASE: /ravBoss.com/   # 改用自訂網域後改成 /
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
  deploy:
    if: github.event_name != 'pull_request'
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

**方案 B（不用改 Settings）**：保留 `peaceiris/actions-gh-pages`，升到 `@v4`。觸發只留 `main`，加上 `cache: npm`。改用自訂網域時加 `cname: ravboss.com`，或直接在 `frontend/public/CNAME` 放一個檔案。

這兩個方案都要拿掉 `master` 觸發，免得之後誤推 master 蓋掉正式站。

### 4.4 驗收方式

1. **乾淨環境建置**：`git clone` 後執行 `rm -rf node_modules dist && npm ci && npm run build`，要成功，而且 `dist/` 裡要有 `index.html`、`404.html`、每個路由的 `index.html` 和 `assets/`。CI 跑一次 PR 建置，要是綠燈。
2. **專案頁 base**（`/ravBoss.com/`）：`dist/index.html` 裡的 JS、CSS 和 favicon 都要以 `/ravBoss.com/assets/` 開頭。
3. **自訂網域 base**：`SITE_BASE=/ npm run build` 產出的資源路徑要以 `/assets/` 開頭；`dist/CNAME` 要存在（決定網域後）。
4. **SPA 重新整理**：在部署預覽上直接開或重新整理 `/about`、`/portfolio`、`/commission`、`/terms`、`/news`、`/store`、`/board`、`/links`，都要回 200 並顯示正確頁面。`/work/3` 要顯示作品頁（HTTP 狀態是 404，但內容正確，見 §4.6 已知限制）。
5. **404**：`/no-such-page` 要顯示站內的 NotFound 頁，不是 GitHub 預設的 404 頁。
6. **舊連結相容**：`/#/commission` 要自動轉到 `/commission`。
7. **主控台**：除了預期中的 `/api/*` 404（Task 2 會移除），不應該有其他錯誤。

### 4.5 本機試做結果

環境：Windows 11、Node v26.14.0、npm 11.21.3（CI 用 Node 20）。驗證是在 `git archive HEAD` 匯出的乾淨複本裡做的，沒有動到 repo 工作區或 `D:\ravBoss.com`。

**A. 現況 main（b5e4bc1），完全沒改**

```
npm ci      → 成功
npm run build → ✓ built in 1.35s
  dist/index.html 1.18 kB
  dist/assets/index-354a6194.js 329.60 kB │ gzip 120.20 kB
  dist/assets/index-1cb42a68.css 91.93 kB │ gzip 15.23 kB
  另外有 8 則「dynamically imported … also statically imported」警告（不影響建置）
  dist 裡沒有 404.html、CNAME 和 public/ 的檔案
```

**B. 套用修補後（同一份乾淨複本，先 `rm -rf node_modules dist`）**

```
npm ci      → added 78 packages（成功；react-icons、tilt.js、gh-pages 已移除）
npm run build → ✓ built in 1.01s
  dist/assets/index-66d52daa.js 316.80 kB │ gzip 114.28 kB（少了約 13 kB）
  spa-fallback: 8 個路由 + 404.html
SITE_BASE=/ npm run build → 資源路徑 /assets/...，hash 轉換腳本 base = '/'
```

**C. 模擬 GitHub Pages 加上無頭瀏覽器（Edge headless）實測**

我寫了一支小型靜態伺服器，照 GitHub Pages 的規則運作：先找檔案，再找目錄下的 `index.html`，都沒有就回 `404.html` 並帶 404 狀態。

| URL | HTTP | 瀏覽器渲染結果 |
|---|---|---|
| `/ravBoss.com/` | 200 | 首頁「旅程起點 Journey Start」 |
| `/ravBoss.com/about/` | 200 | 「關於 About the Artist」 |
| `/ravBoss.com/work/3` | 404 | 作品頁「弓箭手小麥」 |
| `/ravBoss.com/no-such-page` | 404 | 站內 NotFound「頁面未找到」 |
| `/ravBoss.com/#/commission` | 200 | 自動轉到委託頁 |
| （base `/`）`/terms` | 200 | 「契約卷軸」 |
| （base `/`）`/zzz` | 404 | 站內 NotFound |

對照組：線上現況的 `https://catboss1995.github.io/ravBoss.com/about` 回 GitHub 預設的 404 頁。

**還沒驗證的部分**：真正的 GitHub Pages 和 Actions 部署預覽。這需要 push，依規定不能做。合併前要在 PR 或預覽環境上再跑一次 §4.4。

### 4.6 已知限制與後續

- `/work/:id` 這種動態路徑會回 HTTP 404 狀態，畫面正常，但搜尋引擎不會收錄。Task 4 和 Task 7 可以在建置時依照作品 JSON 產生 `work/<id>/index.html`（spa-fallback 改成讀內容檔），或改用 vite-ssg 預渲染，順便處理每頁不同的 Open Graph。
- spa-fallback 裡的路由清單是寫死的。Task 2 有了內容模型和移除 Login/Dashboard 後，要跟 router 同步，或改成從 router 匯出清單。
- Vite 4 已經停止維護，可以另外排一個小任務升到 Vite 5 或 6、plugin-vue 5（需要 Node 18 以上）。不建議在 Task 1 一起做，免得混在一起。
- 建置時那 8 則警告，是因為 Portfolio.vue 同時用動態和靜態方式 import 同一批圖片，Task 4 重寫作品集時順便清掉。
- 後端（`backend/`）在 Task 1 不處理。公開站本來就沒有連它；封存後在 Task 2 從 main 移除。

---

## 5. 封存舊版的建議做法（只建議，沒有執行）

建議用**標註過的 tag**，不用 branch。tag 不會被誤推、誤合併，也不會出現在分支清單裡。

| 對象 | 建議名稱 | 指向 | 說明 |
|---|---|---|---|
| main 職訓最終版 | `archive/training-2025-10` | main b5e4bc1 | 含後端、Dashboard 和所有圖片的完整版本 |
| master 最早雛形 | `archive/master-prototype-2025-09` | master 8845165 | 含 `pages/` 純 HTML 版 |
| 目前上線的產物 | `archive/gh-pages-2025-10` | gh-pages 49bbf86 | 改用 Actions artifact 部署後，舊的 gh-pages 也有地方留存 |

建議的指令（**要等主人同意後才執行**）：

```sh
git tag -a archive/training-2025-10       b5e4bc1 -m "職訓版最終狀態（含 Express/MongoDB 後端）"
git tag -a archive/master-prototype-2025-09 8845165 -m "最早雛形（含 pages/ 純 HTML 版），與 main 無共同歷史"
git tag -a archive/gh-pages-2025-10       49bbf86 -m "2025-10-01 上線產物"
git push origin archive/training-2025-10 archive/master-prototype-2025-09 archive/gh-pages-2025-10
```

封存之後：

- 刪除遠端的 `master` 分支（`git push origin --delete master`），避免 Actions 被 master 的 push 觸發，也讓人不會搞混。
- 如果有改用方案 A，`gh-pages` 分支可以保留一陣子後再刪。
- 如果主人比較習慣用 branch，對應的名稱可以是 `archive/training-2025`、`archive/master-prototype`。
- 如果後端曾經在任何地方部署過，封存不能取代密碼和 JWT_SECRET 的輪換，要另外做。

---

## 6. 需要主人決定的事

1. **正式網域**：`ravboss.com` 現在指向 207.58.174.179，HTTPS 回 401，不是 GitHub Pages。這個網域還是主人的嗎？在哪裡註冊、DNS 由誰管？要繼續用 `ravboss.com`、改用 `www.ravboss.com`，還是先維持 `catboss1995.github.io/ravBoss.com`？這會決定 `SITE_BASE` 和 CNAME 要怎麼設。
2. **部署方式**：方案 A 要到 Settings 把 Pages Source 改成 GitHub Actions；方案 B 繼續推到 gh-pages 分支。要選哪一個？也可以考慮之後改用 Cloudflare Pages。
3. **網址格式**：同不同意從 `/#/about` 改成 `/about`？我建議改，舊的 hash 連結會自動轉過去。
4. **封存**：同不同意建立 §5 的三個 archive tag，以及刪除遠端的 `master` 分支？
5. **後端**：確認後端從來沒有部署到公開主機。如果部署過，要輪換密碼和 JWT secret，並關掉那台主機。
6. **EmailJS**：委託表單要繼續用 EmailJS 寄到 `catboss1995@aol.com` 嗎？這個信箱還在用嗎？如果繼續用，請到 EmailJS 後台設定網域白名單。也可以改用 Google 表單或其他表單服務。
7. **社群帳號**：About 頁的 Plurk、Bluesky、Instagram（fishbosscat）、ArtStation、Discord、DeviantArt 是不是目前在用的帳號？要不要加 Threads 或 Facebook？
8. **Links 頁的朋友與工作室**：這些是真實的第三方。第一版要保留、改成「合作夥伴」，還是先拿掉？
9. **圖片版權**：`fantasy-river-scene.jpg`（首頁主視覺）和木紋背景是哪裡來的？§3.1 列的作品圖是不是都能公開？有沒有未授權的委託圖？
10. **Task 1 的落地方式**：修補檔要由誰、在哪個分支套用？依照計畫書，要等 Fezā 確認後才能合併到 main。

---

### 附件

- `docs/audit/task1-build-fix.patch`：Task 1 試做修補（以 main b5e4bc1 為基準，用 `git apply` 套用）。
- 本報告：`docs/audit/ravboss-audit-2026-12-13.md`。

兩個檔案都只放在這個工作區（`catboss1995/ravboss-audit` worktree），還沒 commit，也沒有 push。
