# FixFlow｜現代化報修系統

一個以 GitHub + Supabase 為核心的報修管理系統 MVP。前端目前可直接以靜態網站展示，`app.js` 內建 demo 資料；接入 Supabase 時，使用 `supabase-schema.sql` 建立資料表與 RLS。

## 本機預覽

直接用瀏覽器開啟 `index.html` 即可預覽；也可以在 GitHub Pages 部署此專案。

## Supabase 設定

1. 在 Supabase 建立新專案。
2. 開啟 SQL Editor，執行 `supabase-schema.sql`。
3. 設定 Auth 使用 Email 或 Google 登入。
4. 複製 `supabase-config.example.js` 為 `supabase-config.js`，填入 Supabase API 值，並在 `index.html` 的 Supabase CDN 前加入 `<script src="supabase-config.js"></script>`。

目前畫面使用 demo 資料，下一步可將 `app.js` 的讀寫替換為 `supabase.from('tickets')` 查詢，並用 Realtime 監聽報修單更新。

## GitHub Pages

將此資料夾推送至 GitHub repository，至 Settings → Pages → Deploy from branch → `main` / root，即可部署。此專案不需要建置步驟。
