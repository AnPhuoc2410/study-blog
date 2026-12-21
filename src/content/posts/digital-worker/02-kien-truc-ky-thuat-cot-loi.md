---
title: "Kiến Trúc Kỹ Thuật Cốt Lõi Của Digital Worker: Reasoning, Memory, MCP & A2A"
published: 2026-12-19
description: "Giải phẫu kiến trúc Digital Worker ở mức kỹ thuật: các pattern suy luận của Anthropic, phân tách Memory (Checkpointer vs Store), chuẩn MCP 2026-07-28, Computer Use và giao thức A2A."
image: ""
tags:
  - DigitalWorker
  - AIAgent
  - MCP
  - A2A
  - Architecture
  - SystemDesign
category: "AI Engineering"
draft: false
pinned: false
author: "An Phước"
comment: true
series: "Digital Worker Toàn Tập"
seriesOrder: 2
---

Viết một vòng lặp `while` gọi API LLM kèm danh sách hàm (function calling) chỉ mất khoảng 30 dòng code. Nhưng nếu bạn từng đưa đoạn code 30 dòng đó ra khỏi `localhost`, bạn sẽ thấy nó vỡ nhanh như thế nào: mô hình quên ngữ cảnh phiên trước, gọi nhầm tool khi danh sách vượt quá 20 hàm, không nói chuyện được với agent của team khác, hoặc lặp vô tận khi API trả lỗi `503`.

Bài viết này đi thẳng vào cấu trúc bên trong của một **Digital Worker** đúng nghĩa: cách thiết kế bộ não suy luận (workflows vs autonomous loop), phân tầng bộ nhớ (Memory), chuẩn hóa giao tiếp công cụ với **MCP**, tương tác giao diện qua **Computer Use**, và phối hợp nhiều agent bằng **A2A**.

> [!NOTE]
> **Key Takeaways**
> - **Suy luận theo cấp độ:** Theo hướng dẫn *Building Effective AI Agents* của Anthropic, hãy bắt đầu bằng các workflow có cấu trúc (Chaining, Routing, Orchestrator-Workers) và chỉ dùng vòng lặp tự chủ hoàn toàn khi không thể dự đoán trước số bước.
> - **Context Window không phải Memory:** Short-term memory cần lưu qua Checkpointer theo `thread_id`, còn Long-term memory (Semantic, Episodic, Procedural) phải nằm trong Store tách biệt theo namespace.
> - **MCP vs A2A không cạnh tranh nhau:** **MCP** chuẩn hóa giao tiếp **Agent -> Tool/Data** qua JSON-RPC 2.0, còn **A2A** (Linux Foundation) chuẩn hóa giao tiếp **Agent -> Agent** giữa các hệ thống độc lập.
> - **Đừng lạm dụng Multi-Agent:** Chia nhiều agent làm tăng độ trễ, nhân đôi lượng token ngữ cảnh và làm khó debug; chỉ tách khi ranh giới quyền hạn, domain hoặc vòng đời triển khai thực sự khác nhau.

> [!TIP]
> **Lộ trình trọn bộ Series Digital Worker Toàn Tập (4 bài viết):**
> 1. [Bài 1: Digital Worker Là Gì? Tiến Hóa Từ RPA, Copilot Đến Hệ Sinh Thái 2026](/study-blog/posts/digital-worker/01-ban-chat-va-tien-hoa/)
> 2. [Bài 2: Kiến Trúc Kỹ Thuật Cốt Lõi Của Digital Worker: Reasoning, Memory, MCP & A2A](/study-blog/posts/digital-worker/02-kien-truc-ky-thuat-cot-loi/) *(Bài viết hiện tại)*
> 3. [Bài 3: Đưa Digital Worker Lên Production: Durable Execution, Guardrails, Eval & Tối Ưu Chi Phí](/study-blog/posts/digital-worker/03-van-hanh-production-va-toi-uu/)
> 4. [Bài 4: Bảo Mật, Quản Trị Danh Tính (NHI) & Vai Trò Mới Của Developer Trong Kỷ Nguyên Digital Worker](/study-blog/posts/digital-worker/04-bao-mat-quan-tri-va-tuong-lai-dev/)

---

## 1. Giải Phẫu Kiến Trúc Tổng Thể Của Một Digital Worker

Một Digital Worker chạy production không phải là "một cái prompt to", mà là một hệ thống phân tán thu nhỏ gồm 4 thành phần chính: **Trigger**, **Orchestrator & Reasoning Loop**, **Memory Layer** và **Action Layer**, tất cả nằm dưới sự kiểm soát của lớp **Guardrails & Policy Boundary**.

<figure class="dw-diagram">
<div class="dw-diagram-scroll">
<svg viewBox="0 0 880 448" role="img" aria-labelledby="dw2-title dw2-desc" style="width:100%;min-width:680px;max-width:880px;">
<title id="dw2-title">Kiến trúc kỹ thuật cốt lõi của một Digital Worker</title>
<desc id="dw2-desc">Sơ đồ kiến trúc gồm Trigger đầu vào, Orchestrator và Reasoning Loop ở trung tâm, Memory Layer bên dưới và 3 kênh Action Layer gồm MCP, Computer Use và A2A.</desc>
<defs>
<marker id="dw2-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
<path d="M 1 2 L 8 5 L 1 8 z" fill="var(--dw-muted)"/>
</marker>
<marker id="dw2-arrow-accent" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
<path d="M 1 2 L 8 5 L 1 8 z" fill="var(--dw-accent)"/>
</marker>
<marker id="dw2-arrow-link" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
<path d="M 1 2 L 8 5 L 1 8 z" fill="var(--dw-link)"/>
</marker>
</defs>
<rect x="0" y="0" width="880" height="448" fill="var(--dw-bg)"/>
<line x1="184" y1="132" x2="244" y2="132" stroke="var(--dw-muted)" stroke-width="1.4" marker-end="url(#dw2-arrow)"/>
<rect x="192" y="112" width="44" height="16" fill="var(--dw-bg)"/>
<text x="214" y="124" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" font-weight="600" fill="var(--dw-soft)">EVENT</text>
<line x1="332" y1="204" x2="332" y2="244" stroke="var(--dw-muted)" stroke-width="1.4" marker-end="url(#dw2-arrow)"/>
<rect x="284" y="216" width="42" height="16" fill="var(--dw-bg)"/>
<text x="305" y="228" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" font-weight="600" fill="var(--dw-soft)">READ</text>
<line x1="444" y1="248" x2="444" y2="208" stroke="var(--dw-muted)" stroke-width="1.4" marker-end="url(#dw2-arrow)"/>
<rect x="450" y="216" width="48" height="16" fill="var(--dw-bg)"/>
<text x="474" y="228" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" font-weight="600" fill="var(--dw-soft)">WRITE</text>
<line x1="528" y1="92" x2="608" y2="92" stroke="var(--dw-link)" stroke-width="1.5" marker-end="url(#dw2-arrow-link)"/>
<rect x="546" y="74" width="44" height="16" fill="var(--dw-bg)"/>
<text x="568" y="86" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" font-weight="600" fill="var(--dw-link)">MCP</text>
<path d="M 528 132 H 564 Q 572 132 572 140 V 196 Q 572 204 580 204 H 608" fill="none" stroke="var(--dw-muted)" stroke-width="1.4" stroke-dasharray="5 3" marker-end="url(#dw2-arrow)"/>
<rect x="576" y="186" width="32" height="16" fill="var(--dw-bg)"/>
<text x="592" y="198" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" font-weight="600" fill="var(--dw-soft)">UI</text>
<path d="M 528 172 H 544 Q 552 172 552 180 V 308 Q 552 316 560 316 H 608" fill="none" stroke="var(--dw-accent)" stroke-width="1.5" marker-end="url(#dw2-arrow-accent)"/>
<rect x="568" y="298" width="32" height="16" fill="var(--dw-bg)"/>
<text x="584" y="310" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" font-weight="600" fill="var(--dw-accent)">A2A</text>
<rect x="24" y="84" width="160" height="96" rx="6" fill="var(--dw-surface-alt)" stroke="var(--dw-border-strong)" stroke-width="1"/>
<rect x="36" y="96" width="60" height="18" rx="2" fill="var(--dw-surface)" stroke="var(--dw-border)" stroke-width="0.8"/>
<text x="66" y="108" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" font-weight="600" fill="var(--dw-soft)">INPUT</text>
<text x="36" y="136" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="13" font-weight="600" fill="var(--dw-ink)">Trigger &amp; Goal</text>
<text x="36" y="156" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10" fill="var(--dw-muted)">Webhook • Cron • Queue</text>
<rect x="248" y="60" width="280" height="144" rx="6" fill="var(--dw-accent-tint)" stroke="var(--dw-accent)" stroke-width="1.5"/>
<rect x="264" y="76" width="84" height="18" rx="2" fill="var(--dw-accent)"/>
<text x="306" y="88" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" font-weight="600" fill="#ffffff">CORE ENGINE</text>
<text x="264" y="116" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="14" font-weight="600" fill="var(--dw-ink)">Orchestrator &amp; Reasoning Loop</text>
<text x="264" y="138" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="12" fill="var(--dw-muted)">• Lập kế hoạch &amp; chọn nhánh workflow</text>
<text x="264" y="158" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="12" fill="var(--dw-muted)">• Gọi công cụ (Plan → Act → Observe)</text>
<text x="264" y="182" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10" fill="var(--dw-accent)">LLM Router + Structured Output</text>
<rect x="248" y="248" width="280" height="100" rx="6" fill="var(--dw-surface-alt)" stroke="var(--dw-muted)" stroke-width="1"/>
<rect x="264" y="264" width="68" height="18" rx="2" fill="var(--dw-surface)" stroke="var(--dw-border)" stroke-width="0.8"/>
<text x="298" y="276" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" font-weight="600" fill="var(--dw-soft)">MEMORY</text>
<text x="264" y="302" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="13" font-weight="600" fill="var(--dw-ink)">Short-Term &amp; Long-Term State</text>
<text x="264" y="322" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10" fill="var(--dw-muted)">Checkpointer (thread_id) + Store</text>
<text x="264" y="336" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9.5" fill="var(--dw-soft)">Semantic • Episodic • Procedural</text>
<rect x="612" y="48" width="244" height="88" rx="6" fill="var(--dw-surface)" stroke="var(--dw-ink)" stroke-width="1"/>
<rect x="628" y="60" width="96" height="18" rx="2" fill="var(--dw-surface-alt)" stroke="var(--dw-border)" stroke-width="0.8"/>
<text x="676" y="72" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" font-weight="600" fill="var(--dw-link)">AGENT → TOOL</text>
<text x="628" y="98" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="13" font-weight="600" fill="var(--dw-ink)">MCP Clients &amp; Servers</text>
<text x="628" y="118" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10" fill="var(--dw-muted)">Tools • Resources • Prompts</text>
<rect x="612" y="160" width="244" height="88" rx="6" fill="var(--dw-surface)" stroke="var(--dw-border-strong)" stroke-width="1"/>
<rect x="628" y="172" width="84" height="18" rx="2" fill="var(--dw-surface-alt)" stroke="var(--dw-border)" stroke-width="0.8"/>
<text x="670" y="184" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" font-weight="600" fill="var(--dw-soft)">FALLBACK</text>
<text x="628" y="210" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="13" font-weight="600" fill="var(--dw-ink)">Computer Use / Browser</text>
<text x="628" y="230" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10" fill="var(--dw-muted)">Legacy UI khi thiếu API</text>
<rect x="612" y="272" width="244" height="88" rx="6" fill="var(--dw-surface)" stroke="var(--dw-ink)" stroke-width="1"/>
<rect x="628" y="284" width="104" height="18" rx="2" fill="var(--dw-surface-alt)" stroke="var(--dw-border)" stroke-width="0.8"/>
<text x="680" y="296" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" font-weight="600" fill="var(--dw-accent)">AGENT → AGENT</text>
<text x="628" y="322" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="13" font-weight="600" fill="var(--dw-ink)">A2A Protocol Peers</text>
<text x="628" y="342" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10" fill="var(--dw-muted)">Agent Card • Task • contextId</text>
<rect x="24" y="368" width="832" height="28" rx="4" fill="var(--dw-accent-tint)" stroke="var(--dw-accent)" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="4 3"/>
<text x="440" y="386" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10" font-weight="600" fill="var(--dw-accent)">GUARDRAILS &amp; POLICY BOUNDARY • LEAST PRIVILEGE • INPUT/OUTPUT VALIDATION • TOKEN BUDGET</text>
<line x1="24" y1="408" x2="856" y2="408" stroke="var(--dw-border)" stroke-width="1"/>
<rect x="24" y="420" width="14" height="12" rx="2" fill="var(--dw-accent-tint)" stroke="var(--dw-accent)" stroke-width="1.5"/>
<text x="44" y="430" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="11" fill="var(--dw-ink)">Lõi điều phối (Focal)</text>
<line x1="184" y1="426" x2="216" y2="426" stroke="var(--dw-link)" stroke-width="1.5" marker-end="url(#dw2-arrow-link)"/>
<text x="224" y="430" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="11" fill="var(--dw-muted)">Gọi API / MCP</text>
<line x1="344" y1="426" x2="376" y2="426" stroke="var(--dw-muted)" stroke-width="1.4" stroke-dasharray="5 3" marker-end="url(#dw2-arrow)"/>
<text x="384" y="430" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="11" fill="var(--dw-muted)">Fallback (UI / Async)</text>
<line x1="532" y1="426" x2="564" y2="426" stroke="var(--dw-accent)" stroke-width="1.5" marker-end="url(#dw2-arrow-accent)"/>
<text x="572" y="430" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="11" fill="var(--dw-muted)">Ủy quyền liên Agent (A2A)</text>
</svg>
</div>
<figcaption>Hình 2: Kiến trúc 4 tầng của một Digital Worker hiện đại cùng ranh giới kiểm soát chính sách.</figcaption>
</figure>

Ở vòng lặp trung tâm (`Plan -> Act -> Observe -> Verify`), khác biệt lớn nhất so với chatbot là mô hình không sinh ra câu trả lời cuối cùng ngay lập tức. Thay vào đó, nó phát sinh một danh sách lệnh gọi hàm có cấu trúc (tool call), chờ runtime thực thi hàm đó ngoài đời thực, nhận lại kết quả (kể cả thông báo lỗi từ database hay API), rồi mới quyết định bước tiếp theo là gọi tool khác, thử lại với tham số mới, hay kết thúc tác vụ.

---

## 2. Bộ Não Suy Luận: Workflow Có Cấu Trúc Hay Agent Tự Trị?

Sai lầm phổ biến nhất của người mới làm Digital Worker là nhét toàn bộ công cụ vào một vòng lặp tự trị (autonomous loop) và hy vọng mô hình tự biết đường đi tối ưu. Trong tài liệu kỹ thuật [*Building Effective AI Agents* của Anthropic](https://resources.anthropic.com/hubfs/Building%20Effective%20AI%20Agents-%20Architecture%20Patterns%20and%20Implementation%20Frameworks.pdf), đội ngũ kỹ sư của họ nhấn mạnh một nguyên tắc: luôn ưu tiên **Workflow có cấu trúc** trước, chỉ mở rộng sang **Autonomous Agent** khi bài toán thực sự không thể định nghĩa trước số bước.

Dưới đây là 5 pattern thiết kế phổ biến nhất và tình huống áp dụng tương ứng:

| Pattern | Cơ chế hoạt động | Khi nào nên dùng |
|---|---|---|
| **Prompt Chaining** | Chia tác vụ thành chuỗi bước tuần tự; đầu ra bước trước là đầu vào bước sau, có cổng kiểm tra (gate) ở giữa. | Quy trình có các chặng cố định như: trích xuất thông tin -> kiểm tra hợp lệ -> dịch hoặc định dạng báo cáo. |
| **Routing** | Một bước phân loại (classifier) điều hướng yêu cầu vào đúng nhánh chuyên biệt (chọn prompt, model hoặc tool phù hợp). | Tổng đài phân loại yêu cầu bảo hành, hoàn tiền hay hỏi kỹ thuật trước khi đưa vào luồng xử lý riêng. |
| **Parallelization** | Chạy đồng thời nhiều nhánh độc lập (chia nhỏ tác vụ hoặc chạy nhiều góc kiểm tra rồi tổng hợp). | Quét bảo mật song song nhiều file code, hoặc đánh giá nội dung theo 3 tiêu chí độc lập cùng lúc. |
| **Orchestrator-Workers** | Một LLM điều phối phân rã nhiệm vụ động tại runtime, giao cho các worker chuyên trách và tổng hợp kết quả. | Refactor code trên nhiều file chưa biết trước danh sách, hoặc nghiên cứu đa nguồn. |
| **Evaluator-Optimizer** | Một mô hình tạo kết quả, mô hình thứ hai chấm điểm theo tiêu chí cứng và phản hồi để sửa lại theo vòng lặp. | Sinh câu truy vấn SQL phức tạp, dịch thuật đòi hỏi văn phong chuẩn hoặc viết test case. |

Ngoài việc chọn pattern, **Model Routing** (định tuyến mô hình) giúp tiết kiệm đáng kể chi phí và độ trễ: bạn không cần dùng mô hình suy luận đắt đỏ nhất chỉ để phân loại một email là spam hay đơn hàng. Hãy dùng mô hình nhỏ, nhanh cho khâu Routing/Extraction và chỉ gọi mô hình mạnh cho khâu lập kế hoạch (Planning) hoặc giải quyết xung đột phức tạp.

---

## 3. Kiến Trúc Bộ Nhớ (Memory): Vì Sao Context Window Không Phải Là Trí Nhớ

Nhiều lập trình viên nhầm lẫn giữa việc nhồi thật nhiều chữ vào Context Window (dù ngày nay đã lên tới hàng trăm nghìn hay hàng triệu token) với việc hệ thống thực sự có "trí nhớ". Nhồi toàn bộ lịch sử vào context làm tăng độ trễ, đội chi phí, khiến mô hình bị nhiễu chú ý (lost in the middle) và biến mất hoàn toàn khi tiến trình server khởi động lại.

Trong thiết kế thực tế (như kiến trúc của [LangGraph / LangChain](https://docs.langchain.com/oss/python/concepts/memory)), bộ nhớ của Digital Worker được chia làm hai lớp tách biệt hoàn toàn:

1. **Short-Term Memory (Trí nhớ ngắn hạn theo phiên):** Lưu toàn bộ chuỗi hội thoại, các bước gọi tool và biến trạng thái trung gian trong phạm vi một `thread_id`. Lớp này được lưu bền vững xuống cơ sở dữ liệu (ví dụ PostgreSQL) thông qua **Checkpointer** sau mỗi bước chạy, giúp agent có thể tạm dừng và khôi phục chính xác trạng thái cũ.
2. **Long-Term Memory (Trí nhớ dài hạn xuyên phiên):** Lưu trữ tri thức dùng chung giữa nhiều phiên làm việc, được tổ chức theo các namespace dạng tuple như `(tenant_id, user_id, "preferences")`. Tương tự cơ chế bộ nhớ con người, lớp này thường chia thành 3 loại:
   - **Semantic Memory (Tri thức sự kiện):** Sở thích, quy ước của người dùng hoặc thông tin doanh nghiệp (ví dụ: *"Khách hàng VIP này luôn yêu cầu xuất hóa đơn VAT tách theo từng chi nhánh"*).
   - **Episodic Memory (Kinh nghiệm đã qua):** Lưu lại các ca xử lý thành công hoặc thất bại trước đây dưới dạng ví dụ để agent tham khảo khi gặp tình huống tương tự.
   - **Procedural Memory (Quy tắc vận hành):** Các quy tắc rút ra từ phản hồi của con người, được cập nhật vào system prompt hoặc rule store (ví dụ: *"Không tự động hủy đơn hàng quá 24h khi chưa hỏi bộ phận kho"*).

Cơ chế tách tầng này khá giống cách hệ thống backend phân chia bộ nhớ làm việc tốc độ cao và kho lưu trữ bền vững trong [các pattern Caching](/study-blog/posts/system-design/caching-patterns/). Bạn có thể hình dung cấu trúc dữ liệu của hai lớp bộ nhớ qua đoạn TypeScript dưới đây:

```typescript
// Short-term state gắn chặt với một thread_id cụ thể để phục hồi khi crash hoặc tạm dừng HITL
interface WorkerThreadState {
	threadId: string;
	goal: string;
	stepCount: number;
	messages: Array<{ role: "system" | "user" | "assistant" | "tool"; content: string }>;
	pendingApprovalId?: string;
}

// Long-term memory store truy xuất xuyên phiên qua namespace và vector search
interface LongTermMemoryStore {
	getSemanticFacts(namespace: [string, string], query: string, limit: number): Promise<string[]>;
	saveEpisodicTrace(namespace: [string, string], summary: string, outcome: "success" | "failed"): Promise<void>;
	// Cập nhật bất đồng bộ ở background để không làm chậm luồng trả lời chính (hot path)
	enqueueConsolidation(threadId: string): Promise<void>;
}
```

> [!TIP]
> **Kinh nghiệm tối ưu độ trễ:** Tránh bắt người dùng hoặc luồng chính chờ agent trích xuất và ghi Long-Term Memory ngay trên luồng phản hồi (hot path). Hãy đẩy việc tổng hợp tri thức từ log hội thoại sang một background job chạy bất đồng bộ sau khi phiên kết thúc.

---

## 4. Tầng Hành Động & Chuẩn Giao Tiếp: MCP, Computer Use Và A2A

Một Digital Worker chỉ thực sự tạo ra giá trị khi nó chạm được vào hệ thống bên ngoài. Trước năm 2025, mỗi framework AI lại tự chế một kiểu viết tool wrapper riêng, dẫn đến bài toán tích hợp $M \times N$ đầy tốn kém. Đến năm 2026, ba mảnh ghép chuẩn hóa cho Action Layer đã định hình rất rõ ràng.

### 4.1 Model Context Protocol (MCP): Chuẩn Hóa Agent -> Tool/Data
[Model Context Protocol (MCP)](https://modelcontextprotocol.io/specification/2026-07-28/architecture), được ví như cổng USB-C hoặc giao thức LSP (Language Server Protocol) của thế giới AI, chuẩn hóa cách ứng dụng LLM kết nối với nguồn dữ liệu và công cụ bên ngoài dựa trên **JSON-RPC 2.0**.

Kiến trúc MCP tách biệt 3 vai trò: **Host** (ứng dụng điều phối chứa LLM, quản lý bảo mật và quyền kết nối), **Client** (connector nằm trong Host, giữ kết nối 1:1 với từng server để cô lập ranh giới bảo mật) và **Server** (dịch vụ cục bộ hoặc từ xa cung cấp năng lực chuyên biệt). Theo đặc tả MCP phiên bản `2026-07-28`, một MCP Server cung cấp 3 nhóm tài nguyên chính:
- **Resources:** Dữ liệu hoặc ngữ cảnh chỉ đọc (file log, schema DB, tài liệu nội bộ).
- **Prompts:** Các mẫu hướng dẫn (template) dựng sẵn cho quy trình chuẩn.
- **Tools:** Các hàm thực thi hành động có schema JSON rõ ràng để LLM gọi.
- Ngoài ra, Client có thể hỗ trợ **Elicitation** (`InputRequiredResult`) để server chủ động hỏi thêm thông tin từ người dùng khi thiếu tham số. (Lưu ý: theo đặc tả `2026-07-28`, hai tính năng *sampling* và *roots* đã được đánh dấu deprecated cho các triển khai mới).

### 4.2 Computer Use & Browser Automation: Phương Án Dự Phòng Khi Thiếu API
Không phải phần mềm doanh nghiệp nào cũng có REST API hay MCP Server. Với các phần mềm kế toán cũ, cổng dịch vụ công hoặc hệ thống nội bộ đóng gói từ thập niên trước, **Computer Use** (tác nhân nhìn ảnh chụp màn hình và điều khiển chuột/bàn phím) hoặc điều khiển trình duyệt thông qua DOM/Accessibility Tree là lối thoát duy nhất.

Tuy nhiên, dưới góc độ kỹ thuật, hãy luôn xem Computer Use là **phương án dự phòng cuối cùng (fallback)**:
- Tốc độ chậm và tốn nhiều token do phải liên tục xử lý ảnh chụp màn hình (vision tokens).
- Dễ sai lệch khi giao diện thay đổi bố cục, xuất hiện popup quảng cáo hoặc mạng tải chậm.
- Luôn ưu tiên API hoặc MCP Server bất cứ khi nào hệ thống đích có hỗ trợ.

### 4.3 Agent2Agent Protocol (A2A): Chuẩn Hóa Agent -> Agent
Khi doanh nghiệp có nhiều đội ngũ xây dựng các Digital Worker trên những nền tảng khác nhau (ví dụ team Data dùng LangGraph, team CSKH dùng Salesforce Agentforce, team Ops dùng Google ADK), làm sao để các agent này giao việc cho nhau mà không phải tự viết API hợp đồng chắp vá?

[A2A (Agent2Agent Protocol)](https://a2a-protocol.org/latest), hiện nằm dưới sự quản lý của Linux Foundation, giải quyết đúng bài toán đó. Thay vì bắt buộc dùng chung một framework, A2A định nghĩa chuẩn giao tiếp giữa các agent độc lập dựa trên **Agent Card** (tệp mô tả năng lực của agent để các agent khác tự khám phá), mô hình quản lý **Task / Artifact** cho các tác vụ chạy dài, và `contextId` để giữ mạch trao đổi liên tục.

Bảng so sánh dưới đây từ tài liệu kiến trúc của [Microsoft Learn (7/2026)](https://learn.microsoft.com/en-us/agents/architecture/multi-agent-patterns) làm rõ vì sao **MCP và A2A bổ trợ cho nhau** chứ không thay thế nhau:

| Tiêu chí | MCP (Model Context Protocol) | A2A (Agent2Agent Protocol) |
|---|---|---|
| **Phạm vi giao tiếp** | Agent <-> Tool, API, Nguồn dữ liệu | Agent <-> Agent (liên nền tảng / liên team) |
| **Tính đóng gói (Opacity)** | Host biết rõ schema tool và trực tiếp điều phối khi nào gọi tool nào | Agent đích đóng gói kín (opaque) chuỗi suy luận và tool nội bộ của nó |
| **Quản lý ngữ cảnh** | Host tự quản lý toàn bộ context | Dùng `contextId` để giữ ngữ cảnh qua nhiều task liên tiếp |
| **Khi nào nên chọn** | Khi bạn muốn một bộ não trung tâm kiểm soát chặt việc chọn tool và tổng hợp kết quả | Khi agent đối tác thuộc hệ thống ngoài, có quy trình suy luận riêng và chạy tác vụ dài |

---

## 5. Multi-Agent Patterns: Đừng Chia Nhỏ Khi Một Agent Vẫn Đủ

Nhiều lập trình viên bị cuốn theo ý tưởng xây dựng một "công ty AI thu nhỏ" với Agent Giám đốc, Agent Lập trình, Agent Kiểm thử và Agent Viết báo cáo nói chuyện qua lại. Trên thực tế, mỗi lần tách thêm một agent là bạn phải trả thêm 3 loại "thuế" rất đắt:

1. **Thuế ngữ cảnh:** Agent A phải tóm tắt hoặc truyền lại hàng nghìn token bối cảnh cho Agent B, làm tăng chi phí và dễ mất chi tiết quan trọng ở khâu bàn giao (telephone game effect).
2. **Thuế độ trễ:** Thời gian chờ cộng dồn qua từng lượt suy luận nối tiếp nhau.
3. **Thuế debug:** Khi kết quả cuối cùng sai, việc truy vết xem lỗi nằm ở prompt của Orchestrator hay do Worker hiểu nhầm chỉ dẫn trở nên cực kỳ mệt mỏi.

**Quy tắc thực dụng khi thiết kế:** Hãy bắt đầu với **một Orchestrator duy nhất** kết hợp các MCP Tools gọn nhẹ. Chỉ tách thành Multi-Agent (theo mô hình Supervisor-Worker hoặc liên kết qua A2A) khi bạn gặp một trong ba điều kiện sau:
- **Ranh giới bảo mật tách biệt:** Tác vụ đọc dữ liệu nhạy cảm (HR/Tài chính) phải nằm ở một agent có quyền hạn riêng, không chung context với agent đọc email từ bên ngoài.
- **Bối cảnh quá lớn làm nhiễu mô hình:** Một tác vụ đòi hỏi nạp quá nhiều tài liệu hoặc bộ tool vượt quá 15-20 hàm đặc thù, cần tách subagent chuyên biệt để giữ context window sạch sẽ.
- **Khác biệt về tổ chức hoặc vòng đời triển khai:** Hai team khác nhau sở hữu hai agent độc lập và giao tiếp với nhau qua hợp đồng A2A.

Khi đã dựng xong kiến trúc bộ não, bộ nhớ và bộ công cụ MCP/A2A trên máy cá nhân, thử thách thực sự mới bắt đầu: làm sao để Digital Worker chạy hàng giờ trên Production mà không sập giữa chừng, không hoàn tiền hai lần cho khách và không đốt sạch ngân sách token? Chúng ta sẽ giải quyết trọn vẹn bài toán vận hành đó ở [Bài 3: Đưa Digital Worker Lên Production: Durable Execution, Guardrails, Eval & Tối Ưu Chi Phí](/study-blog/posts/digital-worker/03-van-hanh-production-va-toi-uu/).
