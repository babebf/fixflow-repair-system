# FixFlow｜現代化報修系統

FixFlow 是以 GitHub Pages、Supabase Database、Supabase Auth 與 Realtime 建立的報修管理系統。

## 已完成的功能

- 公開使用者新增報修：姓名、電話、地址、位置、優先級與問題描述
- Supabase tickets 真實讀寫
- 報修列表搜尋與狀態篩選
- 報修詳情與聯絡資料
- 管理員／維修人員更新報修狀態
- 管理員查看團隊成員並修改角色
- Supabase Auth Email／密碼登入
- tickets Realtime 更新
- GitHub Pages 靜態部署

## Supabase 設定

1. 在 Supabase SQL Editor 執行 `supabase-schema.sql`。
2. 建立 Auth 使用者。
3. 在 `public.profiles` 將使用者角色設定為 `admin` 或 `technician`。
4. 將 `supabase-config.example.js` 複製為 `supabase-config.js`，填入 Project URL 與 publishable key。

`supabase-schema.sql` 可重複執行，會保留既有報修資料。不要把 secret/service-role key 放入前端。

## 本機預覽

直接開啟 `index.html`，或使用任何靜態檔案伺服器：

```powershell
python -m http.server 8765
```

## GitHub Pages

Settings → Pages → Deploy from branch → `main` / root。專案不需要建置步驟。
