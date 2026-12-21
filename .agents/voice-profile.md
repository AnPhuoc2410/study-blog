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

### Quy tắc liều lượng
- **Mode B (Gear / Story):** Tối đa 2–4 cụm trend/bài, đặt ở chỗ kể cảm xúc hoặc chốt ý — không nhồi nhét mọi đoạn.
- **Mode A (Tech / Study):** Giữ chuyên môn là chính; chỉ chêm tối đa 1–2 cụm rất nhẹ ở mở bài hoặc ví dụ minh họa cho đỡ khô.

### Danh sách đang dùng (Active)
| Từ / Cụm từ | Sắc thái / Khi nào dùng | Ví dụ chuẩn chất An Phước |
|---|---|---|
| `over hợp` | Rất hợp với góc setup / nhu cầu | "Đặt cặp MR3 lên bàn 1m2 nhìn **over hợp**." |
| `kiếp nạn` | Tình huống xui xẻo / bug oái oăm | "Trải qua **kiếp nạn** thứ 82 với lỗi LazyInitializationException." |
| `vô tri` | Thứ gì đó hài hước, thừa thãi hoặc đơn giản đến buồn cười | "Nút này nhìn tưởng **vô tri** mà map phím xong lại nghiện." |
| `đỉnh nóc` / `hết nước chấm` | Khen mạnh khi thứ gì đó quá ngon trong tầm giá | "Săn được giá 1tr3 nguyên seal thì đúng **hết nước chấm**." |
| `xu cà na` | Xui nhẹ, hụt kèo | "Canh sale 0h mà rớt mạng đúng lúc bấm thanh toán, quá **xu cà na**." |

### Đã hết trend / Tránh dùng (Retired)
- *(Khi từ nào cũ hoặc bạn muốn ngưng dùng, chuyển xuống đây để tránh lặp lại.)*
