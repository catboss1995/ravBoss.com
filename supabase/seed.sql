-- ravBoss.com 初始內容（只匯入舊站裡 Fezā 自己的作品與可用文字）
--
-- * 圖片檔在 supabase/seed/media/，用 `npm run seed:media` 上傳到 Storage 的 media bucket，
--   路徑和這裡的 image_path 一致（seed/works/*.webp、seed/partners/*）。
-- * 舊站寫死的假文章、假商品、假公告一律不匯入；那些頁面在後台新增內容前會顯示空狀態。
-- * 授權未確認的作品：license_status = 'pending'、is_published = false（資料庫也擋住它們上架）。
--   主人在後台確認授權後，改授權狀態再上架即可。
-- * 商會夥伴是真實的第三方，圖片與連結要先問過對方，所以除了主人自己的名片之外都先不上架。
-- * 年份、尺寸、媒材只保留舊資料裡看起來是真實填寫的值，其他留空讓主人補。
--
-- 可以重複執行：固定 id + on conflict do nothing，不會覆蓋後台改過的內容。

-- ---------------------------------------------------------------------------
-- 作品
-- ---------------------------------------------------------------------------

insert into public.works
  (id, title, image_path, gallery, category, tags, year, medium, dimensions, description, process,
   license_status, is_featured, is_published, sort_order)
values
  (1, '森林中的萊菲', 'seed/works/c.webp',
   '[{"type":"youtube","url":"https://youtu.be/GoS0W3mMUUg","title":"創作過程影片"},
     {"type":"image","url":"seed/works/sk01.webp","title":"草稿階段"},
     {"type":"image","url":"seed/works/cl01.webp","title":"上色階段"}]',
   '場景插畫', '{委託,場景}', 2022, 'Adobe Photoshop、Clip Studio Paint', '3900×2364 px',
   '這張圖是由萊菲委託，我的第一幅場景作品。享受森林時光的萊菲與小松鼠們。',
   '開始溝通沒有花很多時間，經過多次擬稿我選了最好的構圖，最終完成了這個充滿奇幻氛圍的插畫作品。',
   'pending', true, false, 10),

  (2, '寶藏菲爾', 'seed/works/flll.webp',
   '[{"type":"youtube","url":"https://youtu.be/3CYFQPE8iBA","title":"創作過程影片"},
     {"type":"image","url":"seed/works/sk02.webp","title":"草稿階段"},
     {"type":"image","url":"seed/works/cl02.webp","title":"上色階段"},
     {"type":"image","url":"seed/works/dlc02-1.webp","title":"服裝設定"},
     {"type":"image","url":"seed/works/dlc02-2.webp","title":"服裝設定"}]',
   '人物插畫', '{委託,角色}', null, 'Clip Studio Paint', null,
   'RPG 世界裡的大盜菲爾與他的祕寶。',
   '溝通上委託人選擇了盜賊與寶箱的題材，看著財寶金山我邊畫邊羨慕。',
   'pending', true, false, 20),

  (3, '弓箭手小麥', 'seed/works/hand.webp', '[]',
   '手繪', '{手繪}', 2024, '鉛筆、針筆、麥克筆', 'A5 紙本',
   '手繪弓箭手小麥。', null,
   'pending', false, false, 30),

  (4, '龐克兔兔', 'seed/works/sketch.webp', '[]',
   '隨筆/塗鴉/梗圖', '{贈圖,塗鴉}', null, 'Clip Studio Paint', null,
   '隨手畫北極家的兔子。', '贈圖',
   'pending', false, false, 40),

  (5, '痞痞潮潮ㄉ羊跟鹿', 'seed/works/kalu.webp',
   '[{"type":"youtube","url":"https://youtu.be/Ggeu1xIXGsk","title":"創作過程影片"}]',
   '場景插畫', '{贈圖,城市}', null, 'Clip Studio Paint', null,
   '咖鹿與羊在城市一角的夜生活。', '贈圖',
   'pending', false, false, 50),

  (6, '師徒', 'seed/works/character_ligh.webp', '[]',
   '人物插畫', '{原創}', null, 'Clip Studio Paint', null,
   '離別也是另一種開始。', '原創',
   'original', true, true, 60),

  (7, '出發冒險新世界', 'seed/works/sceneB.webp', '[]',
   '場景插畫', '{投稿,冒險}', 2024, 'Clip Studio Paint', null,
   '2024 獸與地下城主題投稿。', null,
   'pending', false, false, 70),

  (8, 'HEYYEYAAEYAAAEYAEYAA', 'seed/works/iyaya.webp',
   '[{"type":"youtube","url":"https://youtu.be/ZZ5LpwO-An4","title":"梗的影片"}]',
   '隨筆/塗鴉/梗圖', '{二創,梗圖}', null, 'Clip Studio Paint', null,
   '經典迷因永流傳。', '二創',
   'pending', false, false, 80),

  (9, 'No money no commission.', 'seed/works/money01.webp',
   '[{"type":"image","url":"seed/works/money02.webp","title":"差分"}]',
   '隨筆/塗鴉/梗圖', '{梗圖,差分}', null, 'Clip Studio Paint', null,
   '有差分的梗圖。', null,
   'pending', false, false, 90)
on conflict (id) do nothing;

select setval(pg_get_serial_sequence('public.works', 'id'), greatest((select max(id) from public.works), 1));

-- ---------------------------------------------------------------------------
-- 商會夥伴（舊 Links 頁）
-- 已拿掉：example.com 網址、疑似假的 facebook 帳號、「有選單樣板」佔位名片、舊 aol 信箱。
-- ---------------------------------------------------------------------------

insert into public.partners
  (id, name, subtitle, tagline, avatar_path, links, ad_title, ad_url, ad_image_path, is_published, sort_order)
values
  (1, '連璽臻', '迷因烏鴉', '前端 / UIUX 設計 / 插畫',
   'https://catboss1995.github.io/resume-portfolio/assets/profile-fEj_plNt.jpg',
   '[{"label":"電子履歷","url":"https://lihi.cc/P1SXc"}]',
   null, null, null, true, 10),

  (2, '田甜甜老師', '北商前端講師', '網頁前端課程招生中！',
   null,
   '[{"label":"教學資源網站","url":"https://tutorial.jumpdesign.tw/"},
     {"label":"課程","url":"https://www.ntubimdbirc.tw/course/20250313I002"}]',
   '前端課程熱烈招生中', 'https://www.ntubimdbirc.tw/course/20250313I002', 'seed/partners/ads01.jpg',
   false, 20),

  (3, '雜貓窩萬事屋', '北極魔法工作室', '項圈、石頭與魔法',
   'seed/partners/logo02.jpg',
   '[{"label":"蝦皮","url":"https://shopee.tw/zimgela"},
     {"label":"臉書","url":"https://www.facebook.com/cats06"}]',
   '雜貓窩萬事屋專頁', 'https://www.facebook.com/cats06', 'seed/partners/ads02.jpg',
   false, 30),

  (4, 'Sylvain Mark 同羽工作室', '願寶石的祝福常伴美好的生活！', '#銀 #輕珠寶 #首飾 #訂製 #彫金',
   'seed/partners/logo03.jpg',
   '[{"label":"Instagram","url":"https://www.instagram.com/sylvain.mark/"},
     {"label":"Threads","url":"https://www.threads.com/@sylvain.mark"},
     {"label":"Facebook","url":"https://www.facebook.com/SylvainMark"}]',
   null, null, null, false, 40),

  (5, '諾葉🦊', '亮亮光狐狸', '療癒系繪師／手作小物',
   'seed/partners/logo04.jpg',
   '[{"label":"微光手作坊","url":"https://www.threads.com/@tiny.light.foxy"},
     {"label":"Instagram","url":"https://www.instagram.com/noyeh1109"}]',
   null, null, null, false, 50),

  (6, '神川紀也', 'Akiya Kamikawa', '精選神速高品質繪師',
   'seed/partners/avatar.webp',
   '[{"label":"網頁","url":"https://portaly.cc/AkiyaKamikawa"},
     {"label":"Facebook","url":"https://www.facebook.com/Akiya.Love.Izaya/"},
     {"label":"X","url":"https://x.com/AkiyaKamikawaX"}]',
   null, null, 'seed/partners/ads06.jpg', false, 60)
on conflict (id) do nothing;

select setval(pg_get_serial_sequence('public.partners', 'id'), greatest((select max(id) from public.partners), 1));

-- ---------------------------------------------------------------------------
-- 鐵匠鋪：價目（舊委託頁的參考價格）與狀態
-- 委託先設為「暫停」，等主人建好 Google 表單、在後台填網址後再開。
-- ---------------------------------------------------------------------------

insert into public.commission_prices (id, name, price_min, price_max, note, is_published, sort_order)
values
  (1, '頭像／大頭貼', 800, 1500, null, true, 10),
  (2, '半身角色', 1500, 3000, null, true, 20),
  (3, '全身角色', 2500, 5000, null, true, 30),
  (4, '精細插畫', 4000, 8000, null, true, 40),
  (5, '商業用途', null, null, '另加 50% 費用（販售、贊助、廣告等營利用途）', true, 50)
on conflict (id) do nothing;

select setval(pg_get_serial_sequence('public.commission_prices', 'id'), greatest((select max(id) from public.commission_prices), 1));

update public.commission_settings
   set status_note = coalesce(status_note, '目前暫停接案，開放時會在這裡與社群公告。')
 where id = 1;
