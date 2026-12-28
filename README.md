<div align="center">

<img src="./public/favicon/logo-dracula-180.png" width="96" height="96" alt="An Phước Study Blog Logo" />

# An Phước — Study Blog

Blog cá nhân và sổ tay kỹ thuật của **An Phước** — ghi chép lập trình, kiến trúc hệ thống, phần cứng PC và góc giải trí cá nhân.

**[Truy cập Study Blog](https://anphuoc2410.github.io/study-blog/)**

![Astro](https://img.shields.io/badge/Astro-7.3-orange?logo=astro&logoColor=white)
![Svelte](https://img.shields.io/badge/Svelte-5-FF3E00?logo=svelte&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22-339933?logo=node.js&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-11-F69220?logo=pnpm&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-purple.svg)](./LICENSE)

</div>

---

## Nội dung & chuyên mục

- **Bài viết kỹ thuật (`src/content/posts/`):** 39 bài viết và ghi chú học tập về **Java, Spring Boot, Hibernate, SQL, React, Frontend (FEE), DSA, System Design, Digital Worker / AI Agents**, cùng các bài trải nghiệm **Gaming Gear, build PC và Homelab**.
- **Các trang mở rộng đang bật:**
  - **Archive / Categories / Tags / Series** — phân loại và tra cứu bài viết theo chủ đề.
  - **Moments (`/dynamic/`)** — dòng trạng thái và ghi chú ngắn hằng ngày.
  - **Gallery (`/gallery/`)** — bộ sưu tập ảnh linh kiện PC cốt lõi, lưu trữ SSD NVMe & Mini PC, tản nhiệt/PSU và mạch điện tử.
  - **Projects (`/projects/`)** — tổng hợp dự án cá nhân, đồng bộ trực tiếp từ GitHub GraphQL API.
  - **Games (`/games/`)** — thư viện game lấy metadata từ Steam Storefront API kèm modal xem chi tiết.
  - **Movies (`/movies/`)** — danh sách phim đồng bộ từ TMDB v4 API.
  - **MyAnimeList (`/myanimelist/`)** — theo dõi anime và manga.
  - **Bookmarks (`/booknav/`), Friends (`/friends/`), Guestbook (`/guestbook/`), About (`/about/`), Sponsor (`/sponsor/`)**.
  - **Feeds & AI Discovery:** RSS (`/rss.xml`), Atom (`/atom.xml`), Sitemap và `/llms.txt`.

## Tính năng kỹ thuật

- **Astro 7 + Svelte 5 islands + Tailwind CSS 4:** static site tốc độ cao, tối thiểu JavaScript phía client, phối màu Dracula Purple (`hue: 275`), hỗ trợ Light / Dark / System mode.
- **Swup + Pagefind:** chuyển trang mượt mà và full-text search ngoại tuyến ngay trên trình duyệt.
- **Markdown / MDX nâng cao:**
  - Expressive Code (nút copy, đánh số dòng, language badge/logo, thu gọn khối code dài).
  - KaTeX cho công thức toán học và extension `mhchem`.
  - Mermaid và PlantUML hỗ trợ pan/zoom.
  - Callout/Admonition theo theme GitHub hoặc Obsidian.
  - Ảnh LQIP blur-up và Fancybox lightbox.
- **Bình luận Giscus:** tích hợp trực tiếp qua GitHub Discussions (`AnPhuoc2410/study-blog`).
- **Tối ưu hoá build pipeline:** tự động tạo cache GitHub card, LQIP (`src/constants/lqips.json`), ảnh OpenGraph (`/og/...`), dọn asset không dùng, subset font, minify inline script và đánh index Pagefind.

## Cài đặt & chạy local

### Yêu cầu môi trường

- **Node.js** `>= 22.23.0`
- **pnpm** `11` (`preinstall` bắt buộc dùng `pnpm`, không dùng `npm` hoặc `yarn`)

### Các bước chạy

```bash
# 1. Clone repo
git clone https://github.com/AnPhuoc2410/study-blog.git
cd study-blog

# 2. Cài dependency
pnpm install

# 3. Chạy dev server
pnpm dev
```

Mở trình duyệt tại `http://localhost:4321/study-blog/`.

> **Lưu ý về base path:** `astro.config.mjs` đặt mặc định `base: "/study-blog/"`. Có thể ghi đè khi chạy hoặc build bằng biến môi trường `BASE_PATH`.

## Biến môi trường

| Biến | Mô tả | Bắt buộc |
| :--- | :--- | :--- |
| `TMDB_READ_TOKEN` | Token đọc TMDB API v4 để lấy dữ liệu trang `/movies/` | Tuỳ chọn khi dev (cần khi build trang phim) |
| `GITHUB_TOKEN` | Token cho GitHub GraphQL API ở trang `/projects/` | Tự động có sẵn trong GitHub Actions |
| `BASE_PATH` | Đường dẫn gốc của site (mặc định `/study-blog/`) | Tuỳ chọn |

## Các lệnh thường dùng

| Lệnh | Chức năng |
| :--- | :--- |
| `pnpm dev` / `pnpm start` | Chạy Astro dev server tại `http://localhost:4321/study-blog/` |
| `pnpm build` | Chạy toàn bộ build pipeline (GitHub cards, LQIP, Astro build, prune asset, font subset, minify inline script, Pagefind) ra `dist/` |
| `pnpm preview` | Xem trước bản production build từ thư mục `dist/` |
| `pnpm check` | Kiểm tra diagnostics của Astro (`astro check`) |
| `pnpm type-check` | Kiểm tra TypeScript (`tsc --noEmit --isolatedDeclarations`) |
| `pnpm lint` | Kiểm tra và tự sửa lỗi an toàn với Biome trong `src/` và `scripts/` |
| `pnpm format` | Format code bằng Biome trong `src/` và `scripts/` |
| `pnpm lqips` | Tạo lại placeholder LQIP trong `src/constants/lqips.json` |
| `pnpm new-post <filename>` | Tạo bài viết mới trong `src/content/posts/` |
| `pnpm new-d <content>` | Tạo ghi chú nhanh trong `src/content/dynamic/` (viết gọn của `pnpm new-dynamic`) |

## Cấu trúc thư mục

```text
study-blog/
├── .github/workflows/     # CI check, Biome và deploy GitHub Pages
├── public/
│   ├── favicon/           # Favicon và logo site
│   └── gallery/           # Album ảnh linh kiện PC, SSD NVMe, tản nhiệt và PCB
├── scripts/               # Script build pipeline (LQIP, Pagefind, font subset, new-post...)
└── src/
    ├── assets/            # Avatar, logo và hình nền (Astro tự tối ưu)
    ├── components/        # Component Astro và Svelte 5 islands
    ├── config/            # Toàn bộ cấu hình site, navbar, gallery, games, comments...
    ├── constants/         # Dữ liệu sinh tự động (vd: lqips.json)
    ├── content/
    │   ├── dynamic/       # Ghi chú ngắn (Moments)
    │   ├── posts/         # Bài viết Markdown / MDX theo chủ đề
    │   ├── projects/      # Trang giới thiệu dự án
    │   └── spec/          # Trang tĩnh (About, Friends, Guestbook)
    ├── i18n/              # Chuỗi giao diện đa ngôn ngữ
    ├── layouts/           # Layout chính của site
    ├── pages/             # Route Astro và endpoint (RSS, Atom, llms.txt, OG)
    ├── plugins/           # Remark / Rehype plugins
    ├── styles/            # Stylesheet toàn cục và theo trang
    ├── types/             # Type definitions đi kèm src/config/
    └── utils/             # Hàm tiện ích
```

## Viết bài & Frontmatter

Tạo nhanh một bài viết mới bằng:

```bash
pnpm new-post my-new-post
```

Mẫu frontmatter đang dùng trong `src/content/posts/`:

```yaml
---
title: "Tiêu đề bài viết"
published: 2026-12-25
description: "Tóm tắt ngắn gọn nội dung bài viết."
image: "./cover.webp"
tags:
  - Java
  - SpringBoot
category: "Spring"
draft: false
pinned: false
author: "An Phước"
comment: true
---
```

Để đăng một ghi chú ngắn lên trang `/dynamic/`:

```bash
pnpm new-d Ghi chú nhanh hôm nay
```

## Deploy

Workflow [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) tự động chạy `pnpm run build` và deploy thư mục `dist/` lên **GitHub Pages** (`https://anphuoc2410.github.io/study-blog/`) mỗi khi push lên nhánh `master` (hoặc kích hoạt thủ công qua `workflow_dispatch`). Workflow sử dụng hai secret: `TMDB_READ_TOKEN` và `GITHUB_TOKEN`.

## Ghi nhận & Bản quyền

- Site được tuỳ biến từ theme [Firefly](https://github.com/CuteLeaf/Firefly) (CuteLeaf), phát triển trên nền [Fuwari](https://github.com/saicaca/fuwari) (saicaca).
- Mã nguồn phát hành theo giấy phép [MIT License](./LICENSE). Giữ nguyên thông báo bản quyền gốc:
  - Copyright (c) 2024 saicaca
  - Copyright (c) 2025 CuteLeaf
  - Copyright (c) 2026 AnPhuoc24
