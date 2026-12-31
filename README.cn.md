[![en](https://img.shields.io/badge/lang-en-red.svg)](https://github.com/qinghaoh/chinese-era-explorer/blob/master/README.md)

# 中國年號查詢

[中國年號查詢](https://qinghaoh.github.io/chinese-era-explorer)是一個用於探索和學習中國歷史年號的交互式工具。這個項目旨在幫助用戶更好地了解中國豐富的歷史，通過直觀的界面和詳細的信息展示各個年號的起止時間和當時的君主。

## 功能

該工具支持以下搜索方式:

- 按年號搜索，可只輸入部分文字
- 換算年號紀年，例如 `康熙十二年` 為公元1673年
- 按年份範圍搜索。如果只搜索某一年，結果會顯示該年是各年號的第幾年
- 按朝代/君主搜索
- 時間軸，對照同時並存的朝代和年號。可拖動、按住 Ctrl 並滾動滾輪縮放，點擊某一年可列出當年使用的所有年號

每次搜索和時間軸的每個範圍都有獨立的鏈接，方便收藏或分享。

換算以整年對應。農曆新年在公曆一月或二月，因此年號紀年的歲末可能已經是公曆的下一年。

歡迎探索和學習中國歷史年號！

## 開發

需要安裝 [Node.js](https://nodejs.org) 22 和 [Yarn](https://yarnpkg.com/getting-started/install)。

```sh
yarn install
yarn dev
```

然後打開 http://localhost:5173/chinese-era-explorer/。

`yarn test` 會運行所有檢查。每個 pull request 也會自動運行這些檢查，合併到 `master` 後會自動部署網站。

## 更新數據

`src/data` 中的 JSON 文件是自動生成的，請勿直接修改。請修改 `scripts/data` 中的 CSV 文件（`*_others.csv` 中君主所屬的朝代在 `scripts/other_dynasties.csv` 中），然後運行：

```sh
python scripts/convert_data.py
```

字體文件只包含網站用到的字。如果修改了數據、新增了頭像或改動了網站上的文字，還需要重新生成字體和圖片：

```sh
pip install pillow fonttools brotli numpy
python scripts/optimize_assets.py
```

新增頭像時，請先將 PNG 圖片保存到 `src/assets/avatars`，並以該君主在 `src/data/emperors.json` 中的 `id` 命名，例如 `明-朱元璋.png`。

## 數據來源

- 年號數據改編自中文維基百科的[中国年号列表](https://zh.wikipedia.org/wiki/%E4%B8%AD%E5%9B%BD%E5%B9%B4%E5%8F%B7%E5%88%97%E8%A1%A8)，並作了更正和結構調整。維基百科的文字及由其改編的數據以 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.zh-hant) 授權條款提供。
- 各朝代的德運參考了中文維基百科的[五德終始說](https://zh.wikipedia.org/wiki/%E4%BA%94%E5%BE%B7%E7%B5%82%E5%A7%8B%E8%AA%AA)、羅新《王化與山險》（2019）和劉浦江《正統與華夷：中國傳統政治文化研究》（2017）。

## 字體和圖片

- 畫作為克利夫蘭藝術博物館藏[《溪山無盡圖》](https://clevelandart.org/art/1953.126)（約1100–1150年），以 [CC0](https://creativecommons.org/publicdomain/zero/1.0/) 釋出。
- [Yuji Boku](https://github.com/Kinutafontfactory/Yuji) 和 [Noto Serif TC](https://github.com/notofonts/noto-cjk) 以 SIL Open Font License 1.1 授權，授權條款全文在 `scripts/fonts/licenses` 中。

## 版權

© 2024–2026 qinghaoh。保留所有權利。此聲明僅適用於代碼；數據、字體和圖片適用各自的授權條款。
