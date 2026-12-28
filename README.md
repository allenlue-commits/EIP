# 速簽 FlowSign 官方形象網站

純靜態網站（HTML / CSS / JS，無框架、無外部 CDN 依賴，圖片以 SVG / CSS 呈現），
可直接放到 GitHub Pages 或任何靜態主機，也可本機開啟 `index.html` 預覽。

## 結構

```
index.html          繁中頁（根目錄；同時是四語產生器的母版）
zh-Hans/index.html  简体中文頁（產生器產出，勿手改）
en/index.html       English 頁（產生器產出，勿手改）
ja/index.html       日本語頁（產生器產出，勿手改）
css/style.css       樣式（響應式 RWD、捲動進場動畫、hover 效果）
js/i18n.js          四語字典（繁體中文 / 简体中文 / English / 日本語）
js/main.js          語言選單（跳到對應語言頁）、Demo 按鈕、表單送出、動畫
scripts/check-i18n.mjs        四語字典鍵齊全檢查
scripts/generate-lang-pages.mjs  由母版＋字典產生四語頁與 sitemap.xml
```

## 介面示意

主視覺與三大核心卡內的介面示意，依速簽 FlowSign 實際介面以 HTML/CSS 重現
（左側樹狀選單分組圖示、頂欄授權標示、首頁工作台卡片、淺藍主題 `#38bdf8`、
Element small 密度），不是截圖、不用外部圖片；示意標籤四語跟著語言切換，
原文取自產品四語字典。之後要換真截圖時，把圖片檔手動放進倉庫（例如 `img/`）
再改 `index.html` 主視覺區塊即可（圖片為二進位，需手動放入）。

## 改 Demo 網址

Demo 網站網址決定後，改 `js/main.js` 最上方的常數即可，全站 Demo 按鈕自動連過去：

```js
const DEMO_URL = "https://demo.example.com"; // 目前為 "#"（尚未推出，點擊顯示提示）
```

## 啟用聯絡詢價表單（Formspree）

表單透過 [Formspree](https://formspree.io) 寄送，不需要自己架後端：

1. 到 https://formspree.io 用自己的信箱註冊帳號。
2. 建立一個表單（New Form），收件信箱填要收詢價的信箱。
3. 複製取得的 endpoint（格式 `https://formspree.io/f/xxxx`）。
4. 貼進 `js/main.js` 最上方的常數：

```js
const FORM_ENDPOINT = "https://formspree.io/f/xxxx";
```

設定後，訪客送出詢價會寄到你的信箱，Formspree 後台也會保留紀錄。
未設定（空字串）時，送出會顯示四語「表單尚未啟用」提示，不會假裝送出成功。

## 改文案 / 新增語言文字

文案都在 `js/i18n.js`，每個鍵四語都要有。改完跑檢查再重新產生四語頁：

```bash
node scripts/check-i18n.mjs
node scripts/generate-lang-pages.mjs
```

檢查會驗證四語鍵集合完全相同、無空值，且 `index.html` 用到的鍵都存在。
產生器由根目錄 `index.html`（繁中母版）＋字典產出 `zh-Hans/`、`en/`、`ja/`
三頁與 `sitemap.xml`，每頁各自有該語言的 title、description、canonical、
og:locale 與 FAQ 結構化資料，四頁 hreflang 互指；可重跑，不會重複插入。
版面結構要改時改母版 `index.html`，再跑產生器，不要手改三個語言頁。
四語網址：

- 繁體中文 `https://allenlue-commits.github.io/EIP/`
- 简体中文 `https://allenlue-commits.github.io/EIP/zh-Hans/`
- English `https://allenlue-commits.github.io/EIP/en/`
- 日本語 `https://allenlue-commits.github.io/EIP/ja/`

## 部署

把整個目錄內容放到靜態主機即可（GitHub Pages：倉庫 Settings → Pages → 選 main 分支根目錄）。

## SEO

- `sitemap.xml`（倉庫根目錄）：四語四個 URL（根目錄繁中＋`zh-Hans/`、
  `en/`、`ja/`），每筆含 hreflang 互指；由產生器產出。
- `robots.txt`（倉庫根目錄）：允許全部爬取，並指向 sitemap 絕對網址。
- 每頁 head 內有該語言的 canonical、hreflang 互指、Open Graph
  （og:locale 對應語言）、Twitter 卡片、theme-color，以及 JSON-LD
  結構化資料（SoftwareApplication＋FAQPage，FAQ 為該語言問答原文）。
- 搜尋引擎登錄時提交的 sitemap 網址：
  `https://allenlue-commits.github.io/EIP/sitemap.xml`
  （Google Search Console／Bing Webmaster Tools 皆填此網址）。
- 搬到 `flowsign.inascity.com` 時，以下網域要一起改，改完重新提交 sitemap：
  1. `scripts/generate-lang-pages.mjs` 的 `BASE` 常數（canonical、hreflang、
     og:url、JSON-LD url 與 sitemap 都由此產生，改完跑產生器）
  2. `index.html` 母版的 og:image／twitter:image（產生器不改這兩個）
  3. `robots.txt` 的 Sitemap 網址
