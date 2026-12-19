# 澄懷｜宋韻線上典藏展廳

使用 React、Vite、Express、Three.js 與 Node.js 內建 SQLite 的 JavaScript 專案。已保留原始 exhibition.db、uploads 圖片及三區場景配置。

## Windows CMD 啟動

使用 Node.js 24 以上版本及 npm。你的 Node.js 26 環境可直接使用。

```bat
npm install
npm run dev
```

也可雙擊 `start.bat`，自動安裝相依套件並啟動。首次安裝需要網路。無須安裝 Java、Maven、Python 或 C++ 編譯工具。

- 展廳 http://localhost:5173/
- 後台 http://localhost:5173/admin

Vite 使用 5173，並將 `/api` 和 `/uploads` 代理至本機 Express 3001。按 Ctrl+C 可停止兩者。SQLite 直接存取根目錄的 `exhibition.db`，無須啟動獨立資料庫服務。請勿同時執行兩個展廳服務。

## 操作

三間展廳分別規劃 8、20、20 個展位。第一展間左右各四件。第二、三展間設置加寬的左右側廊，各有隔牆背面展板與外牆展板。

第二、三展間的展位編號依草圖配置，1–4 與 5–8 位於主展間左右，9–11 與 15–17 位於隔牆背面，12–14 與 18–20 位於側廊外牆。側廊由主展間前後的開口進出。尚未上架的展位顯示預留展板。牆面使用程式生成的灰色礦物紋理與法線、粗糙度貼圖。

策展後台的「展覽總說與中央介紹柱」可編輯入口總說與三座介紹柱的標題和內文。儲存後重新進入展廳即可載入更新。展品作者可留空。

在目錄按「前往」進入展位，使用 WASD 或方向鍵移動、滑鼠環顧、左鍵點擊作品或說明板，Esc 返回目錄。目錄的「鑑賞」可直接開啟詳情。詳情支援 1.5–4 倍放大鏡、滑鼠、觸控及方向鍵。

後台可新增、修改、刪除展品、調整展區與展位。每個展位可上傳最多兩張 JPG、PNG、WebP、GIF 圖片，每張上限 20 MB。第一張作為展板主圖，鑑賞視窗可切換照片。修改時不選圖片會保留原圖。刪除展品會保留上傳檔案。請備份 `exhibition.db` 與 `uploads`。

## 其他指令

```bat
npm test
npm run build
npm start
```

測試使用資料庫副本，不會修改原始館藏。Windows 上請先停止展廳服務再測試或備份資料庫。正式建置後的 `npm start` 由 Express 在 5173 提供頁面與 API。後台設計供本機使用，公開部署前應加入身分驗證與存取控制。

## 專案結構

- `src/gallery/` 保留 Three.js 場景、導覽與放大鏡，並提供 React 介面。
- `src/Admin.jsx` 為展品管理介面。
- `src/styles/` 與 `public/images/` 包含宋韻配色及山水圖樣。
- `server/` 包含 Express API、SQLite 存取與測試。
- `exhibition.db`、`uploads/` 為原始館藏資料與圖片。

展品以 sRGB 顯示，畫作材質略過場景色調映射與霧效。色彩仍受原圖與螢幕校色影響。網頁的宋體字型使用 Google Fonts，離線時採用系統字型。

## GitHub 與公開部署

本機仍使用 `npm run dev` 或 `start.bat`。GitHub 可保存程式碼、館藏資料及圖片。請先確認館藏圖片的公開授權，建議使用私人儲存庫。

在 GitHub 建立空白儲存庫後，於專案目錄執行（替換網址）

```powershell
git init
git add .
git status
git commit -m "Initial exhibition project"
git branch -M main
git remote add origin https://github.com/你的帳號/儲存庫名稱.git
git push -u origin main
```

請在提交前檢查 `git status`。根目錄的 `exhibition.db` 與 `uploads/` 是首次部署的館藏種子資料，會納入版本。備份與提交前請停止本機服務，避免資料庫寫入中複製。不要提交密碼或環境設定。

### Render 部署

1. 將專案推送到 GitHub，於 Render 建立 Blueprint 並選擇此儲存庫。
2. 使用專案內的 `render.yaml`。持久磁碟可能需要付費方案。
3. 設定強密碼環境變數 `ADMIN_PASSWORD`。後台登入帳號為 `admin`，使用 Render 的 HTTPS 網址。
4. 部署完成後開啟網站網址，後台位於 `/admin`。

首次啟動會將館藏資料與圖片複製到 `DATA_DIR` 指定的持久磁碟。重新部署會保留雲端後台的修改。請另行備份磁碟上的資料庫及圖片。後續 GitHub 種子資料更新不會覆蓋既有雲端資料。

GitHub Pages 僅支援靜態內容，完整展覽需要可執行 Node.js 的主機。此專案使用 Node.js 24 以上版本。雲端服務尚需實際部署驗證。
