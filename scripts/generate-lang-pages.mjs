#!/usr/bin/env node
// 從 index.html（繁中母版）+ js/i18n.js 字典產生四語靜態頁與 sitemap.xml。
// 改文案改字典後跑一次即可，不用手改四份 HTML：
//   node scripts/generate-lang-pages.mjs
// 可重跑（冪等）：母版已含 hreflang / PAGE_LANG 時會先移除再重新產生。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SRC = process.argv[2] || ROOT // eip-website 目錄
const OUT = process.argv[3] || ROOT // 輸出目錄
const BASE = 'https://allenlue-commits.github.io/EIP/'
const LANGS = [
  { code: 'zh-Hant', dir: '', locale: 'zh_TW' },
  { code: 'zh-Hans', dir: 'zh-Hans/', locale: 'zh_CN' },
  { code: 'en', dir: 'en/', locale: 'en_US' },
  { code: 'ja', dir: 'ja/', locale: 'ja_JP' },
]

globalThis.window = {}
await import(path.join(SRC, 'js/i18n.js'))
const I18N = globalThis.window.I18N
// 母版正規化：移除先前產生插入的 hreflang 與 PAGE_LANG，確保重跑不重複
const master = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8')
  .replace(/<link rel="alternate" hreflang="[^"]*" href="[^"]*">\n?/g, '')
  .replace(/<script>window\.PAGE_LANG="[^"]*";<\/script>\n?/g, '')

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function hreflangLinks() {
  const lines = LANGS.map(l => `<link rel="alternate" hreflang="${l.code}" href="${BASE}${l.dir}">`)
  lines.push(`<link rel="alternate" hreflang="x-default" href="${BASE}">`)
  return lines.join('\n')
}

function jsonLd(lang, dict) {
  const url = BASE + lang.dir
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: dict.brand,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Windows, Linux',
        url,
        image: BASE + 'og-image.png',
        description: dict.metaDesc,
        inLanguage: lang.code,
        offers: [
          { '@type': 'Offer', name: dict.plan1Title, description: dict.plan1Text, price: '0', priceCurrency: 'TWD' },
          { '@type': 'Offer', name: dict.plan2Title, description: dict.plan2Text },
        ],
      },
      {
        '@type': 'FAQPage',
        inLanguage: lang.code,
        mainEntity: [1, 2, 3, 4, 5, 6].map(i => ({
          '@type': 'Question',
          name: dict[`faq${i}Q`],
          acceptedAnswer: { '@type': 'Answer', text: dict[`faq${i}A`] },
        })),
      },
    ],
  }, null, 2)
}

for (const lang of LANGS) {
  const dict = I18N[lang.code]
  const prefix = lang.dir ? '../' : ''
  let html = master

  // head：在地化
  html = html.replace(/<html lang="[^"]*">/, `<html lang="${lang.code}">`)
  html = html.replace(/<title>.*?<\/title>/, `<title>${esc(dict.metaTitle)}</title>`)
  html = html.replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(dict.metaDesc)}$2`)
  html = html.replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${BASE}${lang.dir}$2`)
  html = html.replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(dict.metaTitle)}$2`)
  html = html.replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(dict.metaDesc)}$2`)
  html = html.replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${BASE}${lang.dir}$2`)
  html = html.replace(/(<meta property="og:locale" content=")[^"]*(")/, `$1${lang.locale}$2`)
  html = html.replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${esc(dict.metaTitle)}$2`)
  html = html.replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${esc(dict.metaDesc)}$2`)
  html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">\n${jsonLd(lang, dict)}\n</script>`)
  // hreflang 互指（插在 canonical 後）
  html = html.replace(/(<link rel="canonical"[^>]*>)/, `$1\n${hreflangLinks()}`)
  // 頁面語言宣告，main.js 依此固定語言、選單改跳頁
  html = html.replace('</head>', `<script>window.PAGE_LANG="${lang.code}";</script>\n</head>`)

  // body 文字替換
  let missing = 0
  html = html.replace(/(<(\w+)[^>]*\bdata-i18n="([^"]+)"[^>]*>)[^<]*(<\/\2>)/g, (m, open, tag, key, close) => {
    if (!(key in dict)) { missing++; return m }
    return open + esc(dict[key]) + close
  })
  html = html.replace(/(<[^>]*\bdata-i18n-placeholder="([^"]+)"[^>]*\bplaceholder=")[^"]*(")/g,
    (m, pre, key, post) => pre + esc(dict[key] ?? key) + post)
  html = html.replace(/(<[^>]*\bdata-i18n-aria="([^"]+)"[^>]*\baria-label=")[^"]*(")/g,
    (m, pre, key, post) => pre + esc(dict[key] ?? key) + post)
  // placeholder / aria-label 屬性在 data-i18n-* 之前的寫法
  html = html.replace(/placeholder="[^"]*"([^>]*\bdata-i18n-placeholder="([^"]+)")/g,
    (m, rest, key) => `placeholder="${esc(dict[key] ?? key)}"${rest}`)

  // 資產相對路徑
  if (prefix) {
    html = html.replaceAll('href="css/', `href="${prefix}css/`)
    html = html.replaceAll('src="js/', `src="${prefix}js/`)
  }

  const outFile = path.join(OUT, lang.dir, 'index.html')
  fs.mkdirSync(path.dirname(outFile), { recursive: true })
  fs.writeFileSync(outFile, html)
  console.log(lang.code, '->', outFile, 'missing keys:', missing, 'bytes:', html.length)
}

// sitemap 四筆
const today = new Date().toISOString().slice(0, 10)
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${LANGS.map(l => `  <url>
    <loc>${BASE}${l.dir}</loc>
    <lastmod>${today}</lastmod>
${LANGS.map(a => `    <xhtml:link rel="alternate" hreflang="${a.code}" href="${BASE}${a.dir}"/>`).join('\n')}
    <xhtml:link rel="alternate" hreflang="x-default" href="${BASE}"/>
  </url>`).join('\n')}
</urlset>
`
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), sitemap)
console.log('sitemap.xml written')
