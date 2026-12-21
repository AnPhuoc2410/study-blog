# Voice & Style Profile — An Phước (Study Blog)

Read this profile before drafting or rewriting any blog post in `src/content/posts/`.

## 1. Blog Identity & Brand Visuals

- **Author:** `An Phước`
- **Blog:** `An Phước — Study Blog` (`https://anphuoc2410.github.io`, Firefly / Astro 7)
- **Primary Language:** Vietnamese (with accurate English technical terms preserved)
- **Brand Color:** Dracula Purple (`hue: 275`), supporting both Light and Dark mode — all covers, infographics, and SVG diagrams should harmonize with purple/indigo accents and stay legible in both themes.
- **Standard Firefly Frontmatter:**
  ```yaml
  ---
  title: "..."
  published: YYYY-MM-DD
  description: "..."
  image: "./path-or-empty"
  tags:
    - Tag1
  category: "..."
  draft: false
  pinned: false
  author: "An Phước"
  comment: true
  # Optional for multi-part tech tutorials:
  series: "..."
  seriesOrder: 1
  ---
  ```

## 2. Two Voice Modes (Pick One Per Post)

### Mode A: Tech / Study / System Design
*Applies to:* `Java`, `Java Spring`, `Hibernate`, `DSA`, `React`, `SQL`, `System Design`, interview prep, engineering notes.

- **Tone:** Clear, practical, grounded in real engineering and interview problem-solving — like a developer sharing battle-tested notes with peers. Avoid dry textbook tone and avoid hype/clickbait.
- **Pronouns:** Neutral or `"bạn"` (addressing the reader directly); occasional `"mình"` when sharing a personal debugging/production lesson.
- **Opening Hook:** Open with a concrete question developers actually ask (e.g. *"Spring Boot thần kỳ ở điểm nào?..."*) or a high-stakes engineering trade-off (e.g. *"dùng Cache sai có thể khiến Database sập nhanh hơn cả khi không có Cache"*). State immediately what the reader will walk away with.
- **Vietnamese–English Terminology:** Keep standard IT terms in English (`Auto-Configuration`, `Cache-Aside`, `Back-off`, `TTL`, `Big-O`, `Race Condition`, `High Availability`). On first mention of a nuanced term, add a brief Vietnamese gloss in parentheses (`xóa (Invalidate/Delete)`, `dữ liệu cũ (stale)`). Never produce awkward literal translations ("translationese").
- **Structure & Reading Aids:**
  - Numbered `## 1.`, `### 1.1` headings with horizontal dividers (`---`) between major sections.
  - Comparison / Big-O / trade-off Markdown tables.
  - Runnable, well-structured code blocks with concise Vietnamese inline comments explaining *why*, not just *what*.
  - GitHub Alerts (`> [!NOTE]`, `> [!TIP]`, `> [!CAUTION]`) for production gotchas and edge cases.
  - Visual diagrams (`diagram-design` SVG/HTML or interactive Svelte widgets) for flows, internals, and architectures.
  - Close with practical takeaways, decision rules, or interview Q&A when relevant.

### Mode B: Gaming Gear / Product Review / Personal Story
*Applies to:* `Gaming Gear`, audio, controllers, desk setup, shopping stories, product comparisons.

- **Tone:** Relatable, candid, conversational, first-person storytelling — like talking to friends in a setup/gear community.
- **Pronouns:** Author is **"mình"**, readers are **"anh em"** or **"bạn"**.
- **Natural Expressions (use sparingly, never forced):** Light, authentic Vietnamese phrasing such as `"chân ái"`, `"quay xe"`, `"xuống tiền"`, `"hết bài"`, `"hú hồn"`, `"đáng tiền"`. Never overdo slang or sound like a promotional ad.
- **Opening Hook:** Start from a real dilemma or buying journey (e.g. choosing between two popular models, hunting deals, real usage constraints).
- **Structure:**
  - Real context & specs comparison table (for comparison/review posts).
  - Hands-on evaluation grounded in real scenarios (desk size, sweaty hands, late-night click noise, bed-side Bluetooth use, multi-day battery life).
  - **Honest Pros & Cons** — always include genuine drawbacks or trade-offs; never write one-sided PR praise.
  - **Clear Buying Verdict:** Use `> [!TIP]` / `> [!NOTE]` blocks (`Chọn X nếu...` / `Chọn Y nếu...`) and end with An Phước's own personal conclusion.

## 3. Vietnamese Anti-AI-Slop Rules

Apply alongside `vietnamese-tech-writing` and `humanizer`:

- **Banned cliché openers:** Never open with *"Trong thế giới công nghệ phát triển không ngừng ngày nay..."*, *"Trong kỷ nguyên số..."*, or *"Bài viết này sẽ đưa bạn vào hành trình khám phá..."*.
- **No robotic contrast formulas:** Avoid repeating *"Không chỉ là X, mà còn là Y"* or stacked triads (*"nhanh chóng, hiệu quả, toàn diện"*).
- **No hollow wrap-up paragraphs:** Never end with generic summaries like *"Tóm lại, X là một công cụ tuyệt vời mang lại nhiều lợi ích..."*. End with concrete recommendations, trade-offs, or a personal verdict.
- **Zero fabricated experience or specs:** Never invent prices, real-world test results, benchmarks, or personal anecdotes. If real user experience/photos are missing, mark `[TODO: bổ sung trải nghiệm/ảnh thực tế]` or ask the user.

## 4. Từ Điển Slang / Trend MXH

*Nguồn tham khảo cập nhật (2026-12-21): [Tổng hợp câu nói trend, từ vựng trend Gen Z — FPT](https://fpt.vn/tin-tuc/cau-noi-trend-15641.html) (đã lọc bỏ các câu thả thính/tình cảm không hợp blog Tech & Gear).*

### Quy tắc liều lượng
- **Mode B (Gear / Story):** Tối đa 2–4 cụm trend/bài, đặt ở chỗ mở bài, phản ứng cảm xúc hoặc chốt ý — không nhồi nhét mọi đoạn.
- **Mode A (Tech / Study):** Giữ chuyên môn là chính; chỉ chêm tối đa 1–2 cụm rất nhẹ ở mở bài, ví dụ minh họa hoặc callout cho đỡ khô (ưu tiên các từ có gắn thẻ `Mode A/B`).

### 4.1 Slang phổ biến & Google Trends 2026
| Từ / Cụm từ | Phù hợp | Sắc thái / Khi nào dùng | Ví dụ chuẩn chất An Phước |
|---|---|---|---|
| `over hợp` | Mode B | Rất hợp với góc setup / nhu cầu | "Đặt cặp MR3 lên bàn 1m2 nhìn **over hợp**." |
| `kiếp nạn` | Mode A/B | Tình huống xui xẻo / bug oái oăm | "Trải qua **kiếp nạn** thứ 82 với lỗi `LazyInitializationException`." |
| `vô tri` | Mode B | Thứ gì đó hài hước, thừa thãi hoặc đơn giản đến buồn cười | "Cặp nút phụ nhìn tưởng **vô tri** mà map phím xong lại nghiện." |
| `đỉnh nóc` / `hết nước chấm` | Mode B | Khen mạnh khi thứ gì đó quá ngon trong tầm giá | "Săn được giá 1tr3 nguyên seal thì đúng **hết nước chấm**." |
| `xu cà na` | Mode B | Xui nhẹ, hụt kèo | "Canh sale 0h mà rớt mạng đúng lúc bấm thanh toán, quá **xu cà na**." |
| `peak` | Mode A/B | Khen điều gì đó xuất sắc, đạt đỉnh cao | "Cơ chế back-off của `@ConditionalOnMissingBean` trong Spring Boot đúng là **peak** thiết kế." |
| `FOMO` | Mode A/B | Sợ bỏ lỡ xu hướng, công nghệ mới hoặc deal sale | "Đừng vì **FOMO** microservices mà chia nhỏ hệ thống khi team mới có 3 người." |
| `ủ tê` | Mode A/B | Đã quá quen / chai lì với trải nghiệm mệt mỏi (bug, deadline, canh sale hụt) | "Fix bug N+1 query nguyên tuần đến mức **ủ tê** luôn rồi." |
| `khê` | Mode A/B | Tình huống khó xử, trớ trêu, oái oăm | "Đổi TTL cache xong quên thêm jitter, đúng 0h DB sập hàng loạt — ca này **khê** thật." |
| `manifest` | Mode B | Kỳ vọng, gửi tín hiệu tích cực tới mục tiêu | "**Manifest** đợt sale ngày đôi này có mã giảm sâu cho anh em." |
| `move on` | Mode A/B | Buông bỏ lựa chọn/công nghệ cũ để chuyển sang hướng mới | "Dùng quen phím cơ trên tay cầm rồi thì rất khó **move on** quay lại cao su thường." |
| `suộc` | Mode B | Cách gọi vui của `source` (nguồn ảnh/tài liệu) | "Mình để sẵn **suộc** ảnh so sánh và link thông số ở cuối bài." |
| `farm aura` | Mode B | Tạo khoảnh khắc ngầu, tăng thần thái cho góc setup / sản phẩm | "Đặt Vader 5 Pro lên dock sạc LED matrix là góc bàn PC **farm aura** hẳn." |
| `bá khí` | Mode B | Ngoại hình / thiết kế hầm hố, uy lực | "Phối màu đen nhám viền vàng gold nhìn rất **bá khí**." |
| `dự án ma` | Mode A/B | Kế hoạch hứa hẹn mãi chưa làm / side project bỏ dở | "Series viết blog về System Design suýt nữa thành **dự án ma** nếu mình không ép lịch đăng." |

### 4.2 Trend Bóng Đá (Threads / TikTok cuối 2026)
| Từ / Cụm từ | Phù hợp | Sắc thái / Khi nào dùng | Ví dụ chuẩn chất An Phước |
|---|---|---|---|
| `check VAR` | Mode A/B | Yêu cầu kiểm chứng kỹ lại thông số, benchmark hoặc claim chưa rõ | "Thấy shop quảng cáo độ trễ 1ms thì **pha này phải check VAR** bằng thực tế mới tin được." |
| `phản lưới nhà` | Mode A/B | Tự làm điều gây bất lợi cho chính hệ thống / bản thân | "Cache luôn cả dữ liệu không tồn tại mà không đặt TTL ngắn là tự **phản lưới nhà**." |
| `cho ngồi dự bị` | Mode A/B | Tạm gác một mẫu sản phẩm / giải pháp kém ấn tượng hơn | "Thiếu Bluetooth 5.4 khiến MR4 đành **ngồi dự bị** với nhu cầu nằm giường nghe nhạc." |
| `thẻ đỏ` | Mode A/B | Cảnh báo nghiêm trọng / điểm trừ không thể chấp nhận | "Shop giục chuyển khoản cọc trước, né đồng kiểm thì rút ngay **thẻ đỏ** quay xe luôn." |
| `kiến tạo` | Mode A/B | Tạo tiền đề / cơ hội tốt cho bước tiếp theo | "Bộ lọc Bloom Filter đứng trước Redis **kiến tạo** cực tốt để chặn Cache Penetration." |
| `mai lên tuyển` / `mai đá chính` | Mode B | Khen sản phẩm / tính năng thể hiện quá xuất sắc | "Ở tầm giá 1tr5 mà có đủ phím cơ, 4 motor rung lẫn cần chỉnh lực thì cho em nó **đá chính** góc PC luôn." |

### 4.3 Câu Dẫn & Phản Ứng Bắt Trend (Mở bài / Chuyển ý)
| Câu nói | Phù hợp | Khi nào dùng | Ví dụ chuẩn chất An Phước |
|---|---|---|---|
| `Không ai hỏi nhưng mình xin phép kể` | Mode B | Mở đầu bài kể chuyện / hành trình săn deal hài hước | "**Không ai hỏi nhưng mình xin phép kể** pha suýt mất cọc khi đi săn loa cũ." |
| `Tới công chuyện rồi` | Mode A/B | Báo hiệu sắp có tình huống căng thẳng / bug nặng / biến lớn | "Traffic tăng gấp 10 đúng lúc hot key hết hạn TTL — **tới công chuyện rồi**." |
| `Ủa alo?` | Mode B | Ngạc nhiên, khó hiểu trước lỗi vô lý hoặc mức giá bất ngờ | "**Ủa alo?**, bật app lên thấy voucher trừ gần 500k thật luôn?" |
| `Nghe cũng hợp lý, nhưng chưa hợp với mình` | Mode B | Từ chối nhẹ nhàng một tính năng/mẫu gear tốt nhưng không đúng gu | "Màn hình LCD trên Apex 5 **nghe cũng hợp lý, nhưng chưa hợp với mình** vì dễ đội giá." |
| `Mình ổn, chỉ là hơi không ổn` | Mode B | Ngoài mặt bình tĩnh nhưng bên trong đang rối / đau ví | "Chốt đơn xong nhìn số dư tài khoản: **mình ổn, chỉ là hơi không ổn**." |
| `Xin phép được bất lực` | Mode B | Tình huống cạn lời, không biết nói gì thêm | "Gặp bug chạy ở máy mình ngon ơ mà lên server lỗi thì **xin phép được bất lực**." |
| `Đúng nhận, sai cãi` | Mode B | Chốt quan điểm cá nhân mang tính tranh luận vui với người đọc | "Tầm giá 1tr3 thì MR3 vô đối khoản đa năng — **đúng nhận, sai cãi** dưới phần bình luận nhé anh em." |

### Đã hết trend / Tránh dùng (Retired)
- *(Khi từ nào cũ hoặc bạn muốn ngưng dùng, chuyển xuống đây để tránh lặp lại.)*
