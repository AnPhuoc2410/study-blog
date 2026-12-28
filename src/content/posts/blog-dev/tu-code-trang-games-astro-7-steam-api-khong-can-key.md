---
title: "Mình Đã Tự Code Trang /games/ Cho Blog Astro 7 Như Thế Nào: Lấy Data Steam Không Cần API Key, Build-Time Caching & Game Dossier Modal"
published: 2026-12-28
description: "Hậu trường tự code trang /games/ cho Study Blog (Astro 7 + Svelte 5): lấy metadata và giá VN từ Steam Storefront API không cần API Key, kiểm soát concurrency + cache TTL 10 phút lúc build và thiết kế Game Dossier Modal phát trailer HLS theo nhu cầu."
image: "./games-page/games-page-overview.png"
tags:
  - Astro
  - Svelte5
  - SteamAPI
  - BuildInPublic
  - WebDev
  - Games
category: "Web Dev"
draft: false
pinned: false
author: "An Phước"
comment: true
---

Trên blog của mình trước giờ đã có sẵn trang `/myanimelist/` để khoe danh sách anime và `/tmdb/` cho phim ảnh. Riêng mảng game thì bỏ trống, trong khi mình vẫn hay cày game PC, đánh vài trận co-op cuối tuần và review tay cầm suốt. Thế là nhân đợt rảnh cuối năm, mình quyết định tự code luôn trang [`/games/`](/study-blog/games/) để gom **41 tựa game** yêu thích (37 game trên Steam, 3 game PC ngoài Steam như *Minecraft*, *Valorant*, *TMNT 2003* và 1 game Switch) vào cùng một chỗ.

Bài toán nghe qua tưởng dễ, nhưng vì blog đang build tĩnh hoàn toàn trên GitHub Pages (Astro 7 + Svelte 5), mình đặt ra 3 ràng buộc ngay từ đầu:
- **Không dùng `STEAM_API_KEY`:** Không muốn phải tạo secret, cấu hình biến môi trường hay lo lộ key khi chia sẻ repo public.
- **Không gọi API Steam từ trình duyệt người đọc:** Tránh dính lỗi CORS, tránh chậm trang và tránh bị rate limit khi có nhiều người mở cùng lúc.
- **Giữ trải nghiệm mượt như app thật:** Có tab lọc, tìm kiếm tức thì, mở modal chi tiết có trailer/screenshot nhưng bundle JS ban đầu vẫn gọn nhẹ.

Dưới đây là thành quả sau vài buổi tối ngồi code — bạn có thể bấm xem trực tiếp tại [trang `/games/` của Study Blog](/study-blog/games/) hoặc xem toàn bộ mã nguồn trên [GitHub repo](https://github.com/AnPhuoc2410/study-blog).

![Giao diện tổng quan trang /games/ trên Study Blog với poster dọc, tab lọc và thanh tìm kiếm](./games-page/games-page-overview.png)

---

## 1. Kiến Trúc Tổng Thể: SSG Build-Time + Svelte 5 Island

Thay vì biến cả trang thành SPA gọi API phía client, mình tách luồng dữ liệu làm 2 lớp rõ ràng theo đúng triết lý Islands của Astro:

1. **Lớp Build-Time (Server / SSG):** File `src/pages/games.astro` đọc danh sách game từ `src/config/gamesConfig.ts`, gọi `fetchGamesCollection()` để lấy metadata, ảnh chụp, trailer và giá bán tại Việt Nam từ Steam Storefront API ngay lúc build, rồi nhúng sẵn thành props tĩnh vào HTML.
2. **Lớp Client (Svelte 5 Island):** Chỉ duy nhất component `<GamesGrid client:load items={items} />` được hydrate trên trình duyệt để xử lý lọc tab, tìm kiếm, sắp xếp và mở modal chi tiết.

Bảng dưới đây tóm tắt 6 file cốt lõi của tính năng này:

| File | Vai trò chính |
| :--- | :--- |
| [`src/types/games.ts`](https://github.com/AnPhuoc2410/study-blog/blob/main/src/types/games.ts) | Định nghĩa kiểu dữ liệu (`ManualGameEntry`, `GameItem`, `GameTrailer`, `GamePriceInfo`). |
| [`src/config/gamesConfig.ts`](https://github.com/AnPhuoc2410/study-blog/blob/main/src/config/gamesConfig.ts) | Danh sách 41 game cấu hình tay (`steamAppId`, `status`, `rating`, `playtimeHours`, `pinned`). |
| [`src/utils/games-utils.ts`](https://github.com/AnPhuoc2410/study-blog/blob/main/src/utils/games-utils.ts) | Gọi Steam Storefront API, giới hạn concurrency, cache TTL 10 phút và helper định dạng giá/thời gian chơi. |
| [`src/pages/games.astro`](https://github.com/AnPhuoc2410/study-blog/blob/main/src/pages/games.astro) | Trang route `/games/`, kiểm tra bật/tắt trong `siteConfig.pages.games`, fetch data lúc build và xử lý trạng thái lỗi/trống. |
| [`GamesGrid.svelte`](https://github.com/AnPhuoc2410/study-blog/blob/main/src/components/pages/games/GamesGrid.svelte) & [`GameCard.svelte`](https://github.com/AnPhuoc2410/study-blog/blob/main/src/components/pages/games/GameCard.svelte) | Lưới poster dọc 2:3, fallback ảnh 2 tầng, tab lọc `All / Playing / Owned / Wishlist`, tìm kiếm & sắp xếp tức thì. |
| [`GameDetailModal.svelte`](https://github.com/AnPhuoc2410/study-blog/blob/main/src/components/pages/games/GameDetailModal.svelte) | Hộp thoại Game Dossier với `{@attach portal}`, backdrop mờ, dải ảnh/trailer và lazy-load `hls.js`. |

---

## 2. Lấy Data Steam Không Cần API Key & Bài Toán Rate Limit

Nếu bạn chỉ cần thông tin công khai của game trên cửa hàng (tên, mô tả ngắn, studio, thể loại, ngày phát hành, điểm Metacritic, screenshot, trailer và giá bán theo khu vực), endpoint public của Steam đáp ứng khá trọn vẹn mà không đòi API key:

```text
https://store.steampowered.com/api/appdetails?appids=<appId>&cc=vn&l=english
```

Tham số `cc=vn` giúp trả về đúng giá niêm yết và phần trăm giảm giá tại Việt Nam. Lưu ý nhỏ: Steam trả `price_overview.initial` và `price_overview.final` ở đơn vị nhân 100, nên mình phải chia cho `100` trước khi format theo `vi-VN` (`250.000₫`).

### 2.1 Né lỗi `429 Too Many Requests` khi fetch 37 game

Nếu dùng `Promise.all` bắn đồng loạt 37 request lên Steam cùng lúc, rất dễ ăn `429`. Mình xử lý bằng 3 lớp gọn nhẹ trong [`games-utils.ts`](https://github.com/AnPhuoc2410/study-blog/blob/main/src/utils/games-utils.ts):

- Giới hạn **tối đa 3 request song song** (`runWithConcurrency(steamItems, 3, ...)`) kèm nghỉ `80ms` giữa mỗi lượt.
- Gặp mã `429` hoặc lỗi mạng ở lần đầu thì nghỉ `600ms` (hoặc `300ms`) rồi retry đúng 1 lần. Ý tưởng này áp dụng thẳng từ [Resilience: Retry & Backoff](/study-blog/posts/system-design/resilience/) mình từng ghi chép trên blog.
- Đặt một **in-memory cache (`Map`) với `CACHE_TTL_MS = 10 * 60 * 1000`** (10 phút). Khi chạy `pnpm dev` và sửa CSS/component liên tục, HMR không phải gọi lại Steam 37 lần sau mỗi lần lưu file — một biến thể đơn giản của [Caching Patterns](/study-blog/posts/system-design/caching-patterns/).

```ts
const STEAM_STORE_API_BASE = "https://store.steampowered.com/api";
const CACHE_TTL_MS = 10 * 60 * 1000;
const appDetailsCache = new Map<
	number,
	{ data: SteamAppDetailsRaw["data"] | null; fetchedAt: number }
>();

async function fetchSteamAppDetails(
	appId: number,
	country: string,
): Promise<SteamAppDetailsRaw["data"] | null> {
	const cached = appDetailsCache.get(appId);
	if (cached?.data && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
		return cached.data;
	}

	const params = new URLSearchParams({
		appids: String(appId),
		cc: country.toLowerCase(),
		l: "english",
	});

	for (let attempt = 0; attempt < 2; attempt++) {
		try {
			const res = await fetch(`${STEAM_STORE_API_BASE}/appdetails?${params}`);
			if (res.status === 429 && attempt === 0) {
				await sleep(600);
				continue;
			}
			if (!res.ok) return cached?.data ?? null;
			const json = (await res.json()) as Record<string, SteamAppDetailsRaw>;
			const entry = json[String(appId)];
			if (!entry?.success || !entry.data) return cached?.data ?? null;
			appDetailsCache.set(appId, { data: entry.data, fetchedAt: Date.now() });
			return entry.data;
		} catch {
			if (attempt === 0) await sleep(300);
		}
	}
	return cached?.data ?? null;
}
```

### 2.2 Xử lý game ngoài Steam & tự nhận diện link YouTube

Với các tựa game không có trên Steam (*Minecraft*, *Valorant*, *TMNT 2003*, *Kamen Rider: Memory of Heroez* trên Switch), mình chỉ cần khai báo `coverUrl`, `description`, `genres`, `screenshots` trong `gamesConfig.ts`. Tiện một chỗ là hàm `extractYouTubeId()` sẽ tự động tách link YouTube nằm lẫn trong mảng `screenshots[]` để chuyển thành trailer nhúng qua `youtube-nocookie.com` trong modal.

> [!NOTE]
> Trong `games-utils.ts`, mình chỉ lấy tối đa **4 screenshot** và **2 trailer** mỗi game (trong đó modal hiện tại ưu tiên render trailer đầu tiên ở dải media) để payload HTML không bị phình to.

---

## 3. Poster Grid Sạch Mắt, Fallback Ảnh & Lọc Tức Thì Với Svelte 5

Ở màn hình lưới bên ngoài (`GameCard.svelte`), mình cố tình **giấu giá tiền**. Mục đích là để trang `/games/` nhìn giống một kệ game cá nhân hơn là một trang săn sale rối mắt. Mỗi thẻ poster tỷ lệ `2:3` chỉ giữ lại đúng thông tin cần thiết:
- Huy hiệu tim đỏ ở góc trái nếu game được ghim (`pinned: true`).
- Điểm đánh giá cá nhân (hoặc tổng giờ chơi nếu chưa chấm điểm) ở góc phải.
- Tên game, nền tảng, trạng thái (`Playing` / `Completed` / `Owned` / `Wishlist`) và giờ chơi ở cạnh dưới.

### 3.1 Chuỗi fallback ảnh & lỗi Referrer

Ảnh poster dọc chuẩn của Steam (`library_600x900_2x.jpg`) đẹp và nét, nhưng một số game cũ hoặc ít phổ biến sẽ không có file này (trả `404`). Do đó, `GameCard.svelte` dùng chuỗi fallback 2 nấc:
1. Ưu tiên ảnh dọc `library_600x900_2x.jpg`.
2. Nếu lỗi `onerror`, tự chuyển sang ảnh ngang `header.jpg`.
3. Nếu cả hai đều lỗi (hoặc chưa kịp gắn ảnh cover riêng cho game ngoài Steam như ô *Minecraft* ở ngay ảnh chụp phía trên), card tự rơi về nền tối kèm tên game căn giữa để không bao giờ lộ icon ảnh vỡ.

Ngoài ra, mình thêm `referrerpolicy="no-referrer"` trên thẻ `<img>` và bổ sung `"*.steamstatic.com"` vào `siteConfig.imageOptimization.noReferrerDomains` để tránh bị chặn hotlink.

### 3.2 Lọc tab, tìm kiếm & sắp xếp không tốn thêm request

Vì toàn bộ mảng 41 game đã có sẵn trong props, `GamesGrid.svelte` chỉ dùng runes của Svelte 5 (`$state` và `$derived.by`) để lọc theo tab, tìm trong `title`, `platform`, `note` và sắp xếp theo độ ưu tiên (`Favorite / Rating`, `Playtime`, hoặc `A – Z`). Mọi thao tác đều phản hồi ngay lập tức trên client.

![Lọc nhanh các game đang chơi ở tab Playing trên trang /games/](./games-page/games-filter-ui.png)

---

## 4. Game Dossier Modal: `{@attach portal}` & Lazy-Load `hls.js`

Khi bấm vào một thẻ game, thay vì chuyển sang trang chi tiết riêng, blog mở ngay một **Game Dossier Modal** (`GameDetailModal.svelte`) với phần nền hero là ảnh bìa làm mờ, poster dọc nổi bên trái, hàng badge (trạng thái, nền tảng, điểm cá nhân, Metacritic, giờ chơi), mô tả ngắn, dải ảnh/trailer cuộn ngang và thanh footer hiển thị giá VN kèm nút mở Steam Store / SteamDB Price / SteamDB Charts.

![Game Dossier Modal của Satisfactory với ảnh nền mờ, badge Metacritic, dải screenshot và giá VN](./games-page/games-dossier-modal.png)

Có 3 chi tiết kỹ thuật nhỏ trong modal này khiến mình khá tâm đắc:

### 4.1 Dùng Svelte 5 `{@attach portal}` để thoát khỏi `overflow-hidden`

Trong layout Firefly của blog, khung `.card-base` đang đặt `overflow-hidden` và còn đi chung với transition container của Swup. Nếu đặt modal `position: fixed` trực tiếp bên trong `GamesGrid.svelte`, rất dễ bị cắt mép hoặc kẹt stacking context dưới navbar.

Svelte 5 có sẵn Attachment API cực gọn — mình viết đúng 9 dòng `portal` để đẩy overlay ra thẳng `document.body`, khóa cuộn trang nền và dọn dẹp sạch khi đóng modal:

```ts
const portal: Attachment<HTMLElement> = (node) => {
	document.body.appendChild(node);
	const prevOverflow = document.body.style.overflow;
	document.body.style.overflow = "hidden";
	return () => {
		document.body.style.overflow = prevOverflow;
		node.remove();
	};
};
```

### 4.2 Lazy-load `hls.js` chỉ khi người dùng thật sự bấm xem trailer

Gần đây nhiều trailer mới trên Steam ưu tiên stream HLS (`.m3u8`) thay vì chỉ trả link MP4 trực tiếp. Nếu import thẳng thư viện `hls.js` vào bundle của trang `/games/`, mọi người ghé xem đều phải tải thêm thư viện video dù chưa chắc đã bấm phát.

Cách mình giải quyết trong `$effect`:
1. Nếu có `mp4Url` hoặc `webmUrl` thì gán thẳng vào thẻ `<video>`.
2. Nếu là `hlsUrl` và trình duyệt hỗ trợ native (như Safari) thì phát luôn.
3. Chỉ khi trình duyệt cần polyfill (Chrome/Firefox desktop) và người dùng **thật sự bấm vào trailer**, hàm `loadHlsScript()` mới chèn script `hls.js@1` từ jsDelivr CDN, gắn vào `<video>`, và gọi `hls.destroy()` khi đóng modal hoặc đổi trailer khác.

### 4.3 Chế độ phóng to screenshot ngay trên phần Hero

Khi bấm vào một ảnh chụp màn hình trong dải media bên dưới, phần nền hero phía trên bỏ lớp blur và mở rộng theo tỷ lệ `16:9` kèm nút `"Back to overview"`. Cách này giữ người xem ở nguyên trong cùng một modal mà vẫn soi ảnh in-game rõ nét.

![Chế độ xem trước screenshot 16:9 mở rộng ngay trong Game Dossier Modal](./games-page/games-dossier-preview.png)

---

## 5. Trade-Offs Thực Tế & Dự Định Nâng Cấp

Chốt lại sau khi đưa trang này lên chạy thật trên GitHub Pages, mình thấy rõ cả ưu điểm lẫn giới hạn:

- **Thời gian build tăng thêm ~15–20 giây** mỗi lần cold build vì phải fetch 37 app từ Steam theo lô 3 request/lần. Với blog cá nhân deploy qua GitHub Actions thì mức này hoàn toàn chấp nhận được.
- **Giá game chỉ cập nhật khi rebuild:** Đợt Steam Sale tới nếu không chạy lại build thì giá hiển thị trong modal vẫn là giá của lần deploy gần nhất. Nếu cần mới hơn, có thể thêm một cron GitHub Actions rebuild định kỳ mỗi tuần hoặc mỗi ngày.
- **Giờ chơi và trạng thái đang nhập tay** trong `gamesConfig.ts`. Cái lợi là mình chủ động ghi chú, chấm điểm và trộn thêm game Switch/PC ngoài Steam; cái bất tiện là thỉnh thoảng phải tự cập nhật lại số giờ chơi.

> [!TIP]
> Nếu bạn muốn xem góc nhìn "đời thường" hơn quanh đống gear và tựa game mình hay cày trên góc bàn PC năm nay, đọc tiếp bài [Tổng Kết 2026: Những Món Gear "Đáng Tiền Nhất" Trên Góc Bàn PC & Bài Học Mua Đồ Khỏi Đau Ví](/study-blog/posts/gear/tong-ket-gear-2026-mon-dang-tien-va-bai-hoc-mua-do/) hoặc dạo một vòng [Chào mừng đến với Study Blog](/study-blog/posts/welcome/).
