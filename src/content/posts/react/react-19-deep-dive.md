---
title: "Đào Sâu React 19: Actions, Server Components & Kiến Trúc Hiện Đại"
published: 2026-10-08
description: "Phân tích chuyên sâu React 19: Actions, useActionState, useOptimistic, React Compiler và kiến trúc concurrent rendering."
image: "../images/both-grid.avif"
tags:
  - React
  - Frontend
  - JavaScript
  - Architecture
  - WebDev
category: "React"
draft: false
pinned: false
author: "An Phước"
comment: true
series: "Java Fresher: React"
seriesOrder: 2
---

React 19 là một trong những cột mốc kiến trúc quan trọng nhất của hệ sinh thái React. Thay vì chỉ bổ sung vài API nhỏ lẻ, phiên bản này thay đổi căn bản cách xử lý chuyển đổi state, thao tác bất đồng bộ và ranh giới giữa server và client.

Trong bài viết này, chúng ta sẽ tìm hiểu các mô hình tư duy cốt lõi của React 19, xem xét những tính năng nổi bật qua ví dụ TypeScript thực tế và minh họa trực quan pipeline render.

---

## 1. Thay Đổi Cốt Lõi: Transitions & Actions

Ở các phiên bản React trước, để xử lý thao tác bất đồng bộ ta phải tự phối hợp nhiều hook `useState`, vòng đời `useEffect` và trạng thái lỗi. React 19 giới thiệu **Actions** &mdash; các hàm async chạy bên trong transition, tự động quản lý trạng thái pending, cập nhật lạc quan (optimistic) và error boundary.

> [!NOTE]
> Actions tự động xử lý `isPending`, rollback UI lạc quan và thực thi state tuần tự mà không cần khai báo thêm biến state thừa.

### 1.1 useActionState Trong Thực Tế

Hook `useActionState` mới thay thế cho mẫu lặp đi lặp lại `[isLoading, setIsLoading]` và `[error, setError]`:

```tsx
import { useActionState } from "react";

interface ProfileState {
  name: string;
  error?: string;
}

async function updateProfile(
  prevState: ProfileState,
  formData: FormData
): Promise<ProfileState> {
  const newName = formData.get("name") as string;
  if (!newName || newName.length < 3) {
    return { name: prevState.name, error: "Tên phải có ít nhất 3 ký tự." };
  }

  // Giả lập request mạng
  await new Promise((resolve) => setTimeout(resolve, 800));
  return { name: newName };
}

export function ProfileForm({ initialName }: { initialName: string }) {
  const [state, formAction, isPending] = useActionState(updateProfile, {
    name: initialName,
  });

  return (
    <form action={formAction} className="flex flex-col gap-4 max-w-md">
      <label className="font-semibold text-sm">
        Tên hiển thị:
        <input
          name="name"
          defaultValue={state.name}
          disabled={isPending}
          className="w-full px-3 py-2 border rounded mt-1"
        />
      </label>

      {state.error && (
        <p className="text-red-500 text-sm font-medium">{state.error}</p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="px-4 py-2 bg-indigo-600 text-white rounded font-medium disabled:opacity-50"
      >
        {isPending ? "Đang cập nhật..." : "Lưu thay đổi"}
      </button>
    </form>
  );
}
```

---

## 2. Vòng Đời Thực Thi Của Action

React 19 điều phối một Action bất đồng bộ giữa giao diện và server như thế nào? Sơ đồ tuần tự dưới đây minh họa toàn bộ vòng đời từ lúc dispatch đến khi state được giải quyết:

```mermaid
sequenceDiagram
    autonumber
    actor User as Client (Người dùng)
    participant Component as React Component
    participant Hook as useActionState
    participant Server as Async Action / Server

    User->>Component: Gửi form (dispatch Action)
    Component->>Hook: Kích hoạt Action
    Hook-->>Component: set isPending = true (re-render ngay)
    Hook->>Server: Thực thi hàm async
    alt Thành công
        Server-->>Hook: Trả về state mới
        Hook-->>Component: Áp dụng state & set isPending = false
        Component-->>User: Hiển thị UI mới
    else Lỗi
        Server-->>Hook: Ném lỗi / validation thất bại
        Hook-->>Component: Rollback state & bắt lỗi
        Component-->>User: Hiển thị thông báo lỗi
    end
```

---

## 3. Nền Tảng Toán Học Của Reconciliation

Về mặt thuật toán, cơ chế reconciliation của Virtual DOM trong React dựa trên heuristic tree diffing để duy trì hiệu năng tối ưu:

### 3.1 Độ Phức Tạp Tính Toán

Thuật toán biến đổi cây tổng quát có độ phức tạp thời gian là $O(n^3)$, trong đó $n$ là số node của cây:

$$
T_{\text{classical}}(n) = \mathcal{O}(n^3)
$$

Với một tài liệu có 1.000 node DOM, $1000^3 = 1.000.000.000$ phép toán sẽ gây tụt khung hình nghiêm trọng. React giảm xuống thời gian tuyến tính nhờ hai heuristic cốt lõi:

$$
T_{\text{reconcile}}(n) = \mathcal{O}(n)
$$

1. Các phần tử khác kiểu sẽ tạo ra những cây con hoàn toàn khác nhau.
2. Lập trình viên có thể gợi ý phần tử con nào ổn định giữa các lần render bằng prop `key` ổn định.

Hàm chuyển trạng thái trong mô hình concurrent của React có thể được hình thức hóa như sau:

$$
\text{State}_{t+1} = \mathcal{F}\left(\text{State}_t, \mathcal{A}_{\text{transition}}\right)
$$

---

## 4. So Sánh React 18 Và React 19

Bảng so sánh cách các tác vụ phổ biến đã thay đổi:

| Tính năng | React 18 | React 19 |
| :--- | :--- | :--- |
| **State bất đồng bộ** | `useState` + `useEffect` thủ công | `useActionState` & Actions có sẵn |
| **Optimistic UI** | Thư viện bên thứ ba / state phức tạp | Hook `useOptimistic` có sẵn |
| **Quản lý form** | Controlled input & submit thủ công | `<form action={...}>` & `useFormStatus` có sẵn |
| **Context API** | `<Context.Provider value={...}>` | `<Context value={...}>` (cú pháp gọn hơn) |
| **Truyền ref** | Bắt buộc bọc `forwardRef(...)` | `ref` là prop thông thường |
| **Preload tài nguyên** | Tự chèn thẻ `<link>` | `preload`, `preinit`, `preconnect` có sẵn |
| **Memoization** | `useMemo` & `useCallback` thủ công | Tự động nhờ React Compiler |

> [!TIP]
> Ở React 19, bạn không còn cần `forwardRef` nữa! Có thể truyền `ref` trực tiếp như một prop thông thường vào function component:
> ```tsx
> function CustomInput({ ref, label }: { ref: React.Ref<HTMLInputElement>; label: string }) {
>   return <input ref={ref} aria-label={label} />;
> }
> ```

---

## 5. Tổng Quan Kiến Trúc React 19

Sơ đồ sau minh họa cách ứng dụng React hiện đại tách Server Components (RSC) khỏi Client Components mà vẫn giữ concurrent rendering liên tục:

```mermaid
flowchart TB
    subgraph ServerEnv ["Server Environment (Node / Edge / Bun)"]
        RSC["Server Components (RSC)"]
        DB[(Database / Cache)]
        RSC -->|Direct Query| DB
        RSC -->|Serialize Flight Stream| Payload["React Server Payload"]
    end

    subgraph ClientEnv ["Browser Client (DOM)"]
        Payload --> Deserializer["React Client Hydration"]
        Deserializer --> CC["Interactive Client Components"]
        CC --> DOMTree[("Real Browser DOM")]
    end

    classDef highlight fill:#7c3aed,stroke:#4c1d95,color:#ffffff,stroke-width:2px;
    class RSC,CC highlight;
```

---

## 6. Repository Chính Thức

Xem repository mã nguồn mở chính thức của React trên GitHub để đọc release notes, mã nguồn và các thảo luận:

::github{repo="facebook/react"}

---

## 7. Checklist Nâng Cấp

Sẵn sàng nâng cấp dự án lên React 19? Hãy làm theo checklist sau:

- [x] Cập nhật dependencies: `react@^19.0.0` và `react-dom@^19.0.0`
- [x] Chạy React Codemod để thay thế các mẫu `useMemo` / `useCallback` đã lỗi thời
- [x] Loại bỏ các wrapper `forwardRef` không còn cần thiết, dùng trực tiếp prop `ref`
- [x] Chuyển `<Context.Provider>` sang thẻ `<Context>` rút gọn
- [ ] Refactor việc submit form để dùng Actions gốc của React 19

> [!WARNING]
> Hãy đảm bảo các thư viện UI bên thứ ba (như Radix, HeadlessUI hoặc MUI) đã khai báo chính thức React 19 trong `peerDependencies` trước khi nâng cấp ứng dụng production.

---

### Cùng Thảo Luận

Tính năng mới nào của React 19 khiến bạn thích nhất? Bạn đã thử React Compiler chưa?  
Hãy để lại ý kiến và phản hồi ở phần bình luận bên dưới nhé! 👇
