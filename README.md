[![cn](https://img.shields.io/badge/lang-cn-red.svg)](https://github.com/qinghaoh/chinese-era-explorer/blob/master/README.cn.md)

# Chinese Era Explorer

[Chinese Era Explorer](https://qinghaoh.github.io/chinese-era-explorer) is an interactive tool for exploring and learning about Chinese historical era names. This project aims to help users gain a better understanding of China's rich history by providing an intuitive interface and detailed information on the start and end times of various era names and the reigning emperors during those times.

## Features

This tool supports these searches:

- Search by era name, or part of it
- Convert a year of an era, e.g. `康熙十二年` to 1673
- Search by year range. For a single year, the results show the year of each era
- Search by dynasty/emperor
- Timeline of overlapping dynasties and eras. Drag to move, use Ctrl + scroll wheel to zoom, and click a year to list every era in use

Each search and each view of the timeline has its own link, which you can bookmark or share.

The conversion matches whole years. The Chinese year starts in January or February, so the last weeks of a year of an era can belong to the next year of the common era.

Welcome to explore and learn about the Chinese historical era names!

## Development

You need [Node.js](https://nodejs.org) 22 and [Yarn](https://yarnpkg.com/getting-started/install).

```sh
yarn install
yarn dev
```

Then open http://localhost:5173/chinese-era-explorer/.

`yarn test` runs all the checks. They also run on every pull request, and merging to `master` deploys the site.

## Updating the data

The JSON files in `src/data` are generated, so do not edit them directly. Edit the CSV files in `scripts/data` instead (for the dynasties in the `*_others.csv` files, also `scripts/other_dynasties.csv`), then run:

```sh
python scripts/convert_data.py
```

The font files only have the characters that the site uses. If you change the data, add an avatar or edit a text on the site, also regenerate the fonts and images:

```sh
pip install pillow fonttools brotli numpy
python scripts/optimize_assets.py
```

To add an avatar, first save it as a PNG in `src/assets/avatars`, named after the emperor's `id` in `src/data/emperors.json`, e.g. `明-朱元璋.png`.

## Data sources

- The era names are adapted from [中国年号列表](https://zh.wikipedia.org/wiki/%E4%B8%AD%E5%9B%BD%E5%B9%B4%E5%8F%B7%E5%88%97%E8%A1%A8) on Chinese Wikipedia, with corrections and changes to the structure. The Wikipedia text and the data adapted from it are available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- The elements (德運) of the dynasties are based on [五德終始說](https://zh.wikipedia.org/wiki/%E4%BA%94%E5%BE%B7%E7%B5%82%E5%A7%8B%E8%AA%AA) on Chinese Wikipedia, 羅新《王化與山險》 (2019) and 劉浦江《正統與華夷：中國傳統政治文化研究》 (2017).

## Fonts and images

- The painting is [Streams and Mountains Without End (溪山無盡圖)](https://clevelandart.org/art/1953.126), c. 1100–1150, at the Cleveland Museum of Art, released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- [Yuji Boku](https://github.com/Kinutafontfactory/Yuji) and [Noto Serif TC](https://github.com/notofonts/noto-cjk) are licensed under the SIL Open Font License 1.1. The licenses are in `scripts/fonts/licenses`.

## Copyright

© 2024–2026 qinghaoh. All rights reserved. This applies to the code only; the data, fonts and images have their own terms.
