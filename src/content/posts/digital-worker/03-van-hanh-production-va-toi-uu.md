---
title: "Đưa Digital Worker Lên Production: Durable Execution, Guardrails, Eval & Tối Ưu Chi Phí"
published: 2026-12-20
description: "Kinh nghiệm đưa Digital Worker lên production: Durable Execution với Temporal/LangGraph, Idempotency & Saga Pattern, phân biệt Guardrails với Evaluators, kiểm thử Trajectory và tối ưu chi phí Prompt Caching."
image: ""
tags:
  - DigitalWorker
  - DurableExecution
  - AgentEval
  - SystemDesign
  - Production
category: "AI Engineering"
draft: false
pinned: false
author: "An Phước"
comment: true
series: "Digital Worker Toàn Tập"
seriesOrder: 3
---

Chạy thử một Digital Worker trên máy cá nhân rất dễ tạo cảm giác tự tin: nhập một yêu cầu mẫu, nhìn log thấy mô hình suy luận mượt mà, gọi đúng API và trả kết quả đẹp. Nhưng khi đưa lên `production`, mọi thứ bắt đầu khó lường: ở bước thứ 7, API nhà cung cấp LLM bị timeout đúng lúc bước thứ 5 vừa hoàn tiền cho khách hàng, hoặc worker bị khởi động lại khi đang chờ quản lý bấm duyệt suốt 4 tiếng đồng hồ. Nếu không có lớp hạ tầng chịu lỗi, toàn bộ trạng thái coi như mất trắng, hoặc tệ hơn là agent chạy lại từ đầu và hoàn tiền lần thứ hai.

Bài viết này tập trung vào 4 trụ cột kỹ thuật để đưa Digital Worker từ bản demo lên vận hành ổn định: **Durable Execution**, **Human-in-the-Loop & Guardrails**, **Agent Evaluation (Evals)** và **Tối ưu chi phí token cùng độ trễ**.

> [!NOTE]
> **Key Takeaways**
> - **Durable Execution là nền móng:** Lưu lịch sử sự kiện (Event History) để khi crash hoặc restart, workflow replay lại trạng thái mà không gọi lại các tool hay LLM đã hoàn thành ở bước trước.
> - **Guardrails khác với Evaluators:** Guardrails chạy đồng bộ (inline, tính bằng mili-giây) để chặn hành vi nguy hiểm trước khi xảy ra; Evaluators chạy bất đồng bộ (async) để đo chất lượng và phát hiện suy giảm (regression).
> - **Chấm điểm kết quả, đừng ép đường đi:** Khi làm Agent Eval, hãy kiểm tra trạng thái thực tế sau cùng (State Changes) và kết quả đầu ra thay vì bắt buộc agent phải gọi đúng một chuỗi tool cứng nhắc.
> - **Prompt Caching cắt 41-80% chi phí:** Giữ cố định phần system prompt và định nghĩa tool ở đầu (static prefix), đẩy toàn bộ dữ liệu động (timestamp, kết quả tool) xuống cuối để không làm vỡ cache.

> [!TIP]
> **Lộ trình trọn bộ Series Digital Worker Toàn Tập (4 bài viết):**
> 1. [Bài 1: Digital Worker Là Gì? Tiến Hóa Từ RPA, Copilot Đến Hệ Sinh Thái 2026](/study-blog/posts/digital-worker/01-ban-chat-va-tien-hoa/)
> 2. [Bài 2: Kiến Trúc Kỹ Thuật Cốt Lõi Của Digital Worker: Reasoning, Memory, MCP & A2A](/study-blog/posts/digital-worker/02-kien-truc-ky-thuat-cot-loi/)
> 3. [Bài 3: Đưa Digital Worker Lên Production: Durable Execution, Guardrails, Eval & Tối Ưu Chi Phí](/study-blog/posts/digital-worker/03-van-hanh-production-va-toi-uu/) *(Bài viết hiện tại)*
> 4. [Bài 4: Bảo Mật, Quản Trị Danh Tính (NHI) & Vai Trò Mới Của Developer Trong Kỷ Nguyên Digital Worker](/study-blog/posts/digital-worker/04-bao-mat-quan-tri-va-tuong-lai-dev/)

---

## 1. Durable Execution & Idempotency: Giải Bài Toán Agent Chạy Hàng Giờ

Khác với một HTTP API request thông thường kết thúc sau 100ms, vòng lặp của Digital Worker có thể kéo dài từ vài phút đến nhiều ngày nếu phải chờ con người phê duyệt hoặc chờ tác vụ nền hoàn tất. Khi thời gian chạy dài, xác suất gặp sự cố mạng, rate limit hay deploy phiên bản mới trong lúc đang xử lý gần như chắc chắn xảy ra.

<figure class="dw-diagram">
<div class="dw-diagram-scroll">
<svg viewBox="0 0 880 416" role="img" aria-labelledby="dw3-title dw3-desc" style="width:100%;min-width:680px;max-width:880px;">
<title id="dw3-title">Kiến trúc vận hành Durable Execution và kiểm soát rủi ro cho Digital Worker</title>
<desc id="dw3-desc">Luồng thực thi bền vững từ Trigger với Idempotency Key qua Durable Workflow Engine đến Tool Activity, phân nhánh Auto Commit hoặc HITL Signal, hoàn tác bằng Saga khi lỗi và đẩy Trace sang Eval bất đồng bộ.</desc>
<defs>
<marker id="dw3-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
<path d="M 1 2 L 8 5 L 1 8 z" fill="var(--dw-muted)"/>
</marker>
<marker id="dw3-arrow-accent" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
<path d="M 1 2 L 8 5 L 1 8 z" fill="var(--dw-accent)"/>
</marker>
<marker id="dw3-arrow-warn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
<path d="M 1 2 L 8 5 L 1 8 z" fill="var(--dw-warn)"/>
</marker>
<marker id="dw3-arrow-danger" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
<path d="M 1 2 L 8 5 L 1 8 z" fill="var(--dw-danger)"/>
</marker>
</defs>
<rect x="0" y="0" width="880" height="416" fill="var(--dw-bg)"/>
<line x1="168" y1="136" x2="212" y2="136" stroke="var(--dw-muted)" stroke-width="1.4" marker-end="url(#dw3-arrow)"/>
<line x1="416" y1="136" x2="460" y2="136" stroke="var(--dw-accent)" stroke-width="1.5" marker-end="url(#dw3-arrow-accent)"/>
<path d="M 624 116 H 644 Q 652 116 652 108 V 86 Q 652 78 660 78 H 700" fill="none" stroke="var(--dw-muted)" stroke-width="1.4" marker-end="url(#dw3-arrow)"/>
<rect x="656" y="56" width="44" height="16" fill="var(--dw-bg)"/>
<text x="678" y="68" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" font-weight="600" fill="var(--dw-soft)">LOW</text>
<path d="M 624 156 H 644 Q 652 156 652 164 V 186 Q 652 194 660 194 H 700" fill="none" stroke="var(--dw-warn)" stroke-width="1.5" marker-end="url(#dw3-arrow-warn)"/>
<rect x="656" y="200" width="44" height="16" fill="var(--dw-bg)"/>
<text x="678" y="212" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" font-weight="600" fill="var(--dw-warn)">HIGH</text>
<line x1="544" y1="184" x2="544" y2="244" stroke="var(--dw-danger)" stroke-width="1.4" marker-end="url(#dw3-arrow-danger)"/>
<rect x="552" y="206" width="40" height="16" fill="var(--dw-bg)"/>
<text x="572" y="218" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" font-weight="600" fill="var(--dw-danger)">FAIL</text>
<line x1="316" y1="192" x2="316" y2="244" stroke="var(--dw-muted)" stroke-width="1.4" stroke-dasharray="5 3" marker-end="url(#dw3-arrow)"/>
<rect x="324" y="206" width="48" height="16" fill="var(--dw-bg)"/>
<text x="348" y="218" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" font-weight="600" fill="var(--dw-soft)">TRACE</text>
<rect x="24" y="96" width="144" height="80" rx="6" fill="var(--dw-surface-alt)" stroke="var(--dw-border-strong)" stroke-width="1"/>
<rect x="36" y="108" width="60" height="18" rx="2" fill="var(--dw-surface)" stroke="var(--dw-border)" stroke-width="0.8"/>
<text x="66" y="120" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" font-weight="600" fill="var(--dw-soft)">INGRESS</text>
<text x="36" y="144" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="13" font-weight="600" fill="var(--dw-ink)">Event Trigger</text>
<text x="36" y="162" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9.5" fill="var(--dw-muted)">Idempotency-Key</text>
<rect x="216" y="80" width="200" height="112" rx="6" fill="var(--dw-accent-tint)" stroke="var(--dw-accent)" stroke-width="1.5"/>
<rect x="232" y="94" width="96" height="18" rx="2" fill="var(--dw-accent)"/>
<text x="280" y="106" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" font-weight="600" fill="#ffffff">DURABLE ENGINE</text>
<text x="232" y="132" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="13" font-weight="600" fill="var(--dw-ink)">Workflow &amp; Checkpoint</text>
<text x="232" y="152" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="11.5" fill="var(--dw-muted)">• Event History Replay</text>
<text x="232" y="172" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9.5" fill="var(--dw-accent)">Temporal / LangGraph</text>
<rect x="464" y="88" width="160" height="96" rx="6" fill="var(--dw-surface)" stroke="var(--dw-ink)" stroke-width="1"/>
<rect x="476" y="100" width="76" height="18" rx="2" fill="var(--dw-surface-alt)" stroke="var(--dw-border)" stroke-width="0.8"/>
<text x="514" y="112" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" font-weight="600" fill="var(--dw-soft)">ACTIVITY</text>
<text x="476" y="138" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="13" font-weight="600" fill="var(--dw-ink)">Tool Execution</text>
<text x="476" y="158" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="11.5" fill="var(--dw-muted)">Guardrail + Retry</text>
<text x="476" y="172" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9.5" fill="var(--dw-soft)">Exp. Backoff + Jitter</text>
<rect x="704" y="44" width="152" height="68" rx="6" fill="var(--dw-surface)" stroke="var(--dw-border-strong)" stroke-width="1"/>
<text x="720" y="70" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="13" font-weight="600" fill="var(--dw-ink)">Auto Commit</text>
<text x="720" y="90" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9.5" fill="var(--dw-muted)">Read / Đổi trạng thái nhẹ</text>
<rect x="704" y="156" width="152" height="76" rx="6" fill="var(--dw-warn-tint)" stroke="var(--dw-warn)" stroke-width="1.4"/>
<rect x="720" y="168" width="72" height="16" rx="2" fill="var(--dw-warn)"/>
<text x="756" y="179" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="8.5" font-weight="600" fill="#ffffff">HITL GATE</text>
<text x="720" y="204" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="13" font-weight="600" fill="var(--dw-ink)">Chờ Duyệt</text>
<text x="720" y="220" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9.5" fill="var(--dw-warn)">Durable Signal (0 CPU)</text>
<rect x="464" y="248" width="160" height="76" rx="6" fill="var(--dw-danger-tint)" stroke="var(--dw-danger)" stroke-width="1.2"/>
<text x="480" y="276" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="13" font-weight="600" fill="var(--dw-ink)">Saga Compensate</text>
<text x="480" y="296" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="11.5" fill="var(--dw-muted)">Hoàn tác khi lỗi</text>
<text x="480" y="312" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9.5" fill="var(--dw-danger)">Rollback Side Effects</text>
<rect x="216" y="248" width="200" height="76" rx="6" fill="var(--dw-surface-alt)" stroke="var(--dw-muted)" stroke-width="1"/>
<text x="232" y="276" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="13" font-weight="600" fill="var(--dw-ink)">Async Eval Pipeline</text>
<text x="232" y="296" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="11.5" fill="var(--dw-muted)">Code Checks + LLM Judge</text>
<text x="232" y="312" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9.5" fill="var(--dw-soft)">Sample ~10% Production</text>
<line x1="24" y1="352" x2="856" y2="352" stroke="var(--dw-border)" stroke-width="1"/>
<rect x="24" y="370" width="14" height="12" rx="2" fill="var(--dw-accent-tint)" stroke="var(--dw-accent)" stroke-width="1.5"/>
<text x="44" y="380" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="11" fill="var(--dw-ink)">Durable Engine</text>
<rect x="160" y="370" width="14" height="12" rx="2" fill="var(--dw-warn-tint)" stroke="var(--dw-warn)" stroke-width="1.4"/>
<text x="180" y="380" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="11" fill="var(--dw-muted)">Tạm dừng chờ người duyệt (HITL)</text>
<rect x="384" y="370" width="14" height="12" rx="2" fill="var(--dw-danger-tint)" stroke="var(--dw-danger)" stroke-width="1.2"/>
<text x="404" y="380" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="11" fill="var(--dw-muted)">Bù trừ lỗi (Saga)</text>
<line x1="532" y1="376" x2="564" y2="376" stroke="var(--dw-muted)" stroke-width="1.4" stroke-dasharray="5 3" marker-end="url(#dw3-arrow)"/>
<text x="572" y="380" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="11" fill="var(--dw-muted)">Log bất đồng bộ sang Eval</text>
</svg>
</div>
<figcaption>Hình 3: Luồng vận hành Digital Worker bền vững với Durable Execution, HITL Signal và Saga Compensation.</figcaption>
</figure>

### 1.1 Durable Execution Hoạt Động Như Thế Nào?
Theo [tài liệu của Temporal](https://docs.temporal.io/durable-execution) và [kiến trúc tích hợp Temporal + LangGraph](https://temporal.io/blog/temporal-langgraph-plugin-durable-execution), một quy trình chạy dài được tách thành **Workflow** (logic điều phối) và **Activities** (các thao tác giao tiếp bên ngoài như gọi LLM hoặc gọi API/Database).

Mỗi bước hoàn thành được ghi vào **Event History**. Nếu server bị sập hoặc worker hết bộ nhớ ở bước 7, một worker khác sẽ đọc lại Event History để tái dựng trạng thái biến cục bộ và **bỏ qua toàn bộ các bước 1-6 đã thành công**, tiếp tục chạy ngay từ bước 7 mà không gọi lại LLM hay trừ tiền khách lần nữa. Điểm hay hơn nữa là khi gặp bước chờ con người duyệt (HITL), workflow đi vào trạng thái ngủ (durable signal/timer) và **giải phóng hoàn toàn RAM/CPU**, sẵn sàng thức dậy sau vài giờ hoặc vài ngày ngay khi có tín hiệu phản hồi.

### 1.2 Idempotency, Retry Và Saga Pattern Cho Tool Calls
Bản thân nền tảng durable execution giúp replay luồng điều phối, nhưng từng **Activity** gọi ra hệ thống ngoài vẫn có thể bị gọi lại nếu timeout xảy ra đúng lúc server đích đã xử lý xong nhưng gói tin phản hồi bị rớt. Vì vậy, mọi tool ghi dữ liệu (tạo đơn, gửi email, chuyển tiền) bắt buộc phải áp dụng các nguyên lý hệ thống phân tán kinh điển:
- **Idempotency Key:** Gắn khóa định danh duy nhất cho mỗi lần thực thi tool theo `(workflowId, stepId)` để API đích không xử lý trùng lặp (xem chi tiết cách triển khai tại bài [Idempotency Là Gì?](/study-blog/posts/system-design/idempotency/)).
- **Retry có chọn lọc & Circuit Breaker:** Chỉ retry lỗi tạm thời (`429`, `503`, timeout) với Exponential Backoff + Jitter; không retry lỗi dữ liệu (`400`, `403`), tránh tự làm quá tải hệ thống (tham khảo thêm ở bài [Resilience: Retry & Circuit Breaker](/study-blog/posts/system-design/resilience/)).
- **Saga Pattern:** Khi bước 5 đã giữ chỗ tồn kho hoặc trừ tiền, nhưng bước 6 thất bại vĩnh viễn, Digital Worker phải gọi hàm bù trừ (compensating action) để trả lại trạng thái ban đầu (chi tiết xem tại [Saga & Transactional Outbox](/study-blog/posts/system-design/distributed-data-patterns/)).

Đoạn mã TypeScript minh họa dưới đây cho thấy cách bọc một tool call nhạy cảm bằng Idempotency Key, kiểm tra ngưỡng rủi ro HITL và đăng ký hàm bù trừ Saga:

```typescript
interface ToolContext {
	workflowId: string;
	stepIndex: number;
	requestHumanApproval: (reason: string) => Promise<boolean>;
	registerCompensation: (undoFn: () => Promise<void>) => void;
}

async function executeRefundSafely(
	ctx: ToolContext,
	orderId: string,
	amountVnd: number,
) {
	// Khóa idempotency cố định theo bước chạy để retry không tạo giao dịch hoàn tiền lần 2
	const idempotencyKey = `${ctx.workflowId}:step-${ctx.stepIndex}:refund-${orderId}`;

	// Tạm dừng bền vững (zero held compute) nếu vượt ngưỡng tự động duyệt
	if (amountVnd > 1_000_000) {
		const approved = await ctx.requestHumanApproval(
			`Yêu cầu duyệt hoàn tiền ${amountVnd} VND cho đơn ${orderId}`,
		);
		if (!approved) return { status: "REJECTED_BY_HUMAN" };
	}

	const refund = await paymentApi.createRefund({ orderId, amountVnd, idempotencyKey });

	// Đăng ký hành động bù trừ đề phòng bước đóng ticket/cập nhật ERP phía sau thất bại
	ctx.registerCompensation(() => paymentApi.voidRefund(refund.id));
	return { status: "REFUNDED", refundId: refund.id };
}
```

---

## 2. Human-in-the-Loop (HITL) & Guardrails: Phân Biệt Chặn Thời Gian Thực Với Đánh Giá Sau

Một nhầm lẫn phổ biến trong tài liệu thiết kế hệ thống AI là gộp chung **Guardrails** và **Evaluators**. Theo [bảng phân biệt của LangChain (3/2026)](https://www.langchain.com/blog/agent-evaluation-readiness-checklist), hai cơ chế này phục vụ hai mục đích hoàn toàn khác nhau:

| Tiêu chí | Guardrails (Rào chắn) | Evaluators (Bộ đánh giá) |
|---|---|---|
| **Thời điểm chạy** | **Inline** (đồng bộ trong lúc thực thi, trước khi tác động ra ngoài). | **Async** (bất đồng bộ sau khi agent chạy xong). |
| **Ngân sách độ trễ** | Vài mili-giây (bắt buộc phải nhanh). | Vài giây đến vài phút. |
| **Mục tiêu** | Chặn đầu vào độc hại, rò rỉ PII, sai JSON schema hoặc hành động vượt quyền. | Đo lường chất lượng tổng thể và phát hiện suy giảm qua các phiên bản. |
| **Công cụ điển hình** | Regex, Schema validator, Classifier nhỏ, Rule Engine. | Code assertions, LLM-as-a-judge, đối chiếu dữ liệu thật. |

Để cân bằng giữa tốc độ tự động hóa và độ an toàn, hãy thiết kế quyền hạn cho Digital Worker theo **3 mức tự chủ (Tiered Autonomy)**:
- **Mức 1 (Tự động hoàn toàn):** Thao tác chỉ đọc (`SELECT`, tra cứu đơn hàng, đọc tài liệu) hoặc ghi vào vùng nháp cá nhân.
- **Mức 2 (Tự động kèm thông báo / Có thể hoàn tác):** Tạo bản nháp email, gắn nhãn ticket, mở Pull Request chờ review.
- **Mức 3 (Bắt buộc HITL Gate):** Chuyển tiền, xóa dữ liệu production, gửi email hàng loạt cho khách hàng, thay đổi quyền truy cập.

---

## 3. Agent Evaluation (Evals): Kiểm Thử Một Hệ Thống Không Tất Định

Với backend truyền thống, bạn viết Unit Test kiểm tra `assertEquals(expected, actual)` là xong. Với Digital Worker, cùng một câu hỏi, hôm nay agent có thể gọi `search_docs` rồi `query_db`, ngày mai nó gọi `query_db` trước rồi mới `search_docs` và vẫn ra kết quả đúng.

Theo khung đánh giá 3 cấp độ của [LangChain (6/2026)](https://www.langchain.com/resources/agent-evals) và [Google Cloud (11/2025)](https://cloud.google.com/blog/topics/developers-practitioners/a-methodical-approach-to-agent-evaluation), một hệ thống Agent Eval chuẩn cần bao phủ:

1. **Run-level (Single-step):** Kiểm tra một lượt gọi LLM hoặc tool đơn lẻ. Ở bước này, model có chọn đúng tool và truyền đúng tham số theo JSON schema không?
2. **Trace-level (Full-turn):** Kiểm tra toàn bộ một lượt thực thi qua 3 trục:
   - *Final Response:* Câu trả lời cuối cùng có đúng và hữu ích không?
   - *Trajectory:* Chuỗi suy luận và gọi tool có hợp lý không (có bị lặp vô ích hay tốn quá nhiều bước không)?
   - *State Changes:* **Quan trọng nhất nhưng hay bị bỏ quên.** Nếu agent báo "Đã đặt lịch họp", hãy query thẳng lịch thật để kiểm tra sự kiện có tồn tại với đúng giờ và người tham gia hay không. Đừng bao giờ chỉ tin vào lời xác nhận bằng chữ của LLM.
3. **Thread-level (Multi-turn):** Kiểm tra các cuộc hội thoại nhiều lượt. Mẹo thực chiến là dùng kỹ thuật **N-1 testing**: lấy N-1 lượt hội thoại thật từ production làm đầu vào cố định và chỉ cho agent sinh lượt thứ N cuối cùng để tránh sai số dây chuyền khi giả lập hội thoại.

> [!IMPORTANT]
> **Nguyên tắc vàng từ Anthropic & LangChain:** *"Đừng chấm điểm cứng nhắc theo con đường agent đã đi, hãy chấm điểm thứ nó tạo ra."* Nếu bạn viết assertion bắt buộc agent phải gọi đúng thứ tự `Tool A -> Tool B -> Tool C`, bạn sẽ đánh rớt cả những lần agent tìm ra đường đi thông minh và ngắn hơn. Chỉ khóa thứ tự tool khi thứ tự đó là yêu cầu bắt buộc về an toàn (ví dụ: phải gọi `verify_identity` trước `reset_password`).

Về phương pháp chấm điểm, hãy luôn ưu tiên **Code-based Evaluator** (deterministic, miễn phí, tốc độ cao) cho mọi thứ kiểm tra được bằng code như JSON schema, regex hay query DB kiểm tra state. Chỉ dùng **LLM-as-a-judge** cho các tiêu chí ngữ nghĩa (giọng văn, độ đầy đủ, tính hợp lý của trajectory) và nhớ hiệu chỉnh (calibrate) LLM judge định kỳ với mẫu do con người chấm để tránh lệch chuẩn (*scoring drift*) hoặc thiên vị câu trả lời dài (*verbosity bias*). Khi chạy giám sát online trên production, bắt đầu bằng việc lấy mẫu **10% traces** là đủ cân bằng giữa khả năng phát hiện lỗi sớm và chi phí.

---

## 4. Tối Ưu Chi Phí Token & Độ Trễ Ở Quy Mô Doanh Nghiệp

Một Digital Worker xử lý 10 bước suy luận có thể tiêu tốn lượng token gấp 15-30 lần một câu hỏi chatbot thông thường. Nếu không kiểm soát tốt, hóa đơn API hàng tháng sẽ nhanh chóng vượt quá chi phí nhân sự thủ công mà nó thay thế (đây chính là lý do Gartner cảnh báo làn sóng hủy dự án vào năm 2027). Dưới đây là 3 đòn bẩy kỹ thuật có số liệu kiểm chứng rõ ràng nhất trong giai đoạn 2025-2026:

### 4.1 Static-Prefix Prompt Caching (Cắt 41-80% Chi Phí API)
Nghiên cứu [*Don't Break the Cache* (arXiv 2601.06007v2)](https://arxiv.org/html/2601.06007v2) thử nghiệm trên hơn 500 phiên chạy agent (với system prompt ~10.000 token) ghi nhận **Prompt Caching giúp giảm 41% đến 80% chi phí API và giảm 13% đến 31% thời gian ra token đầu tiên (TTFT)** trên các mô hình lớn. Tại [Azure AI Foundry (10/2026)](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/making-evaluations-cost-efficient/4561786), Microsoft cũng cho biết token input đọc từ cache rẻ hơn **50-90%**, trong khi token output đắt gấp **4-6 lần** token input. Sau khi cấu trúc lại prompt để giữ phần đầu tĩnh (static prefix), khoảng **70% prompt tokens** trong hệ thống eval production của họ được phục vụ trực tiếp từ cache.

Bẫy kỹ thuật rất dễ mắc phải là **làm vỡ prefix cache** (cache busting) chỉ vì một dòng timestamp hoặc `request_id` đặt ở đầu system prompt:

```text
❌ LÀM VỠ CACHE (Dynamic content nằm ở đầu):
[System Prompt: Hôm nay là 2026-12-21 15:04:12 | User ID: 8821]  <-- Đổi liên tục -> Cache Miss 100%!
[10.000 tokens hướng dẫn nghiệp vụ + Định nghĩa 15 MCP Tools]
[Lịch sử hội thoại + Kết quả tool]

✅ CHUẨN STATIC-PREFIX CONTRACT (Tối ưu Cache Hit):
[10.000 tokens hướng dẫn nghiệp vụ cố định + Định nghĩa MCP Tools] <-- Giống hệt nhau mọi request -> Cache Hit!
[Ngữ cảnh phiên: Ngày giờ, User ID, dữ liệu truy xuất động]
[Lịch sử hội thoại + Kết quả tool mới nhất]
```

### 4.2 Model Routing & Hard Circuit Breakers
- **Phân tầng model:** Dùng mô hình nhỏ, nhanh cho khâu phân loại, tóm tắt hoặc trích xuất JSON; chỉ chuyển sang mô hình suy luận lớn khi lập kế hoạch phức tạp hoặc gỡ lỗi.
- **Ép output gọn:** Vì token output đắt gấp 4-6 lần token input và sinh ra tuần tự làm tăng độ trễ, hãy yêu cầu định dạng súc tích (ví dụ: bảng hoặc key-value ngắn thay vì văn xuôi dài dòng ở các bước trung gian).
- **Ngắt mạch ngân sách (Budget Circuit Breaker):** Luôn đặt giới hạn cứng `max_steps` (ví dụ tối đa 12 bước), `max_tokens_per_run` và `timeout` cho mỗi phiên chạy để tránh một vòng lặp lỗi đốt sạch hạn mức tài khoản trong đêm.

### 4.3 Agentic Plan Caching
Đối với các Digital Worker xử lý những nhóm tác vụ lặp lại có cấu trúc tương đồng (như quy trình xử lý khiếu nại hoặc tạo báo cáo định kỳ), nghiên cứu [*Agentic Plan Caching* tại NeurIPS 2025](https://proceedings.neurips.cc/paper_files/paper/2025/file/9549f7d06700f0966d5f938f1d11022a-Paper-Conference.pdf) cho thấy việc trích xuất và tái sử dụng mẫu kế hoạch (plan template) đã thành công trước đó kết hợp với mô hình nhẹ để điền tham số mới giúp **giảm trung bình 50,31% chi phí và 27,28% độ trễ**, trong khi vẫn giữ được **96,61% độ chính xác**.

---

## 5. Production Readiness Checklist Trước Khi Go-Live

Trước khi cấp quyền chạy thật cho bất kỳ Digital Worker nào, hãy kiểm tra nhanh qua 8 gạch đầu dòng sau:

- [ ] **Idempotency & Saga:** Mọi tool ghi dữ liệu đều có Idempotency Key; bước có tác dụng phụ đều có hướng xử lý bù trừ hoặc cảnh báo rõ ràng.
- [ ] **Durable Checkpointing:** Worker tắt đột ngột ở bước N có thể khôi phục từ bước N mà không chạy lại bước N-1.
- [ ] **Budget Guards:** Có giới hạn cứng `max_steps`, `max_tokens` và timeout cho từng tool call.
- [ ] **Tiered HITL:** Hành động rủi ro cao (tiền bạc, xóa dữ liệu, gửi khách hàng) bắt buộc đi qua cổng phê duyệt bất đồng bộ.
- [ ] **Static Prefix Cache:** Không đặt biến động (timestamp, UUID) trước khối System Prompt và Tool Definitions.
- [ ] **Trace & State Eval:** Có bộ test tự động kiểm tra **State Changes** thực tế trên môi trường staging trước mỗi lần đổi prompt hoặc đổi phiên bản model.
- [ ] **Observability:** Mọi phiên chạy đều có `trace_id` ghi lại đầy đủ input, tool call, độ trễ và chi phí token từng bước.
- [ ] **Kill Switch:** Có công tắc ngắt khẩn cấp theo từng loại agent hoặc từng tenant khi phát hiện hành vi bất thường.

Nhưng ngay cả khi hệ thống chạy bền vững và tối ưu chi phí, một lỗ hổng bảo mật như Indirect Prompt Injection hoặc một API Key bị cấp quá quyền (over-privileged) vẫn có thể biến Digital Worker thành công cụ rò rỉ dữ liệu nội bộ chỉ trong vài phút. Chúng ta sẽ mổ xẻ toàn bộ mặt trận bảo mật theo chuẩn OWASP 2026, quản trị danh tính phi con người (NHI) và sự dịch chuyển vai trò của lập trình viên trong [Bài 4: Bảo Mật, Quản Trị Danh Tính (NHI) & Vai Trò Mới Của Developer Trong Kỷ Nguyên Digital Worker](/study-blog/posts/digital-worker/04-bao-mat-quan-tri-va-tuong-lai-dev/).
