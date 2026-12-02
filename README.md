# 沿海六里遷村消息站

靜態網站，直接用 GitHub Pages 發布（不需要建置步驟）。

- `index.html`、`archive.html`、`about.html`：三個頁面
- `app.js`：讀取 `data/` 裡的 JSON 並顯示；官方連結卡是否到期由瀏覽器依台灣日期判斷
- `style.css`：樣式（手機優先，支援深色模式）
- `data/`：每週六凌晨 4 點由排程更新的資料檔
  - `meta.json`：最後更新日期
  - `timeline.json`：8 個固定節點，只更新 `status`（done / current / upcoming）、`date_text`、`sources`
  - `news.json`：消息；首頁顯示最新 10 則，其餘在過往紀錄
  - `official_links.json`：官方連結卡；`expires` 為 null 表示長期有效
  - `related_links.json`：相關連結；`group` 為 site 或 local，`type` 為 site / fb / ig

本機預覽：`python3 -m http.server`，再開 http://localhost:8000
