---
title: "Hành Trình Săn SSD M.2 2242 Cũ Cho ASUS NUC 15 Pro Chạy Proxmox 24/7: Soi Kèo Từ Hội Nhóm Đến Quyết Định Chốt Micron 2500"
published: 2026-12-24
description: "Kinh nghiệm thực tế nâng cấp SSD cho Mini PC ASUS NUC 15 Pro chạy Proxmox, Docker và Database 24/7: bài toán dung lượng khe M.2 2242, soi kèo SSD OEM cũ, so sánh Micron 2500 vs KIOXIA BG5 và checklist tránh bẫy giao dịch online."
image: "./ssd/cover-nuc-ssd-upgrade.jpg"
tags:
  - Homelab
  - Proxmox
  - SSD
  - NVMe
  - MiniPC
  - ShoppingStory
category: "Gaming Gear"
draft: false
pinned: false
author: "An Phước"
comment: true
---

Chạy homelab 24/7 trên Mini PC nghe rất gọn gàng, nhưng tới lúc dung lượng ổ cứng chạm ngưỡng thì lại là câu chuyện khác hẳn. Con **ASUS NUC 15 Pro** của mình đang chạy **Proxmox VE**, **Docker** và **Database** suốt ngày đêm trên thanh ổ mặc định **Samsung PM9B1 256GB** — vừa chứa OS, vừa chứa VM/container, vừa gánh thêm dữ liệu nên rất nhanh bí chỗ.

Mình quyết định lên đời lưu trữ một lần cho gọn, và toàn bộ drama lại nằm ở **khe phụ M.2 2242**. Hàng mới chính hãng cho chuẩn 2242 vừa hiếm vừa đắt, nên phải lượn khắp các hội nhóm đồ cũ/OEM tại TP.HCM để săn. Bài này ghi lại toàn bộ quá trình đọc mã ổ, so thông số, né kèo hớ và chốt cấu hình 3 ổ để anh em chơi homelab đỡ mất thời gian thử sai.

---

## 1. Giới Hạn Khe Cắm & Chiến Lược Nâng Cấp

Trên **ASUS NUC 15 Pro**, không gian bên trong chỉ cho đúng 2 khe lưu trữ:
- **1 khe chính M.2 2280** (kích thước tiêu chuẩn dễ mua).
- **1 khe phụ M.2 2242** (ngắn hơn, ít lựa chọn hơn).

Từ hiện trạng đang chạy **Samsung PM9B1 256GB**, kế hoạch của mình chia làm 3 bước:
1. Lên ổ chính **KINGMAX PQ3480 1TB** (M.2 2280, PCIe Gen 3x4, ~2.400 / 2.100 MB/s, ~600–650 TBW, health 100%, đã kiểm tra sẵn).
2. Tháo thanh **Samsung PM9B1 256GB** cũ nhét vào box **UGREEN NVMe 10Gbps USB-C** để làm ổ di động và bản off-site backup.
3. Kiếm thêm một thanh **SSD M.2 2242** gắn khe phụ để tách hẳn ISO, LXC template, dữ liệu tĩnh và bản backup/snapshot tự động ra khỏi ổ OS.

![Box UGREEN NVMe 10Gbps USB-C tận dụng ổ Samsung PM9B1 256GB cũ làm ổ backup rời](./ssd/ugreen-nvme-enclosure.jpg)

### Bài toán chọn dung lượng cho khe 2242

Trước khi lướt chợ, mình khoanh vùng sẵn mức dung lượng và giá sàn để không bị cuốn theo mấy kèo "rẻ mà không hợp":

- **256GB:** Chật chội, trong khi hàng cũ cũng quanh **~700.000đ – 750.000đ**. Bỏ ra từng đó tiền chỉ để thêm 256GB cho máy chủ thì không kinh tế.
- **512GB (điểm ngọt):** Tổng dung lượng trong máy đạt **1,5TB**, vừa đẹp để tách ISO/template/backup. Ổ 512GB cỡ 2242 thường thiết kế **1 mặt chip**, ăn điện ít và dễ tản nhiệt hơn trong thân Mini PC hẹp.
  - Mặt bằng giá cũ tham khảo: Gen 4x4 health 98–100% khoảng **~1,1 – 1,35 triệu**; Gen 4x4 health 85–95% khoảng **~850k – 1 triệu**; Gen 3x4 health >95% khoảng **~750k – 900k**.
- **1TB – 2TB (2242 / 2230):** Chi phí đội lên khá nhiều (1TB Gen 4 cũ thường **~1,8 – 2,2 triệu**), còn nếu mua cỡ 2230 thì phải gắn thêm adapter nối dài lên 2242. Với vai trò ổ phụ chứa backup cơ bản thì dư thừa.

> [!TIP]
> Nếu chưa vội hoặc chưa gặp kèo đẹp, phương án tiết kiệm nhất là cứ lắp **1TB chính + box ngoài 256GB** chạy trước, để trống khe 2242. Khi nào ổ chính dùng vượt ngưỡng **~70%** thì săn tiếp vẫn chưa muộn.

---

## 2. Hành Trình "Soi" Các Kèo SSD Cũ/OEM

Thị trường SSD tháo máy nhìn qua tưởng giống nhau cả, nhưng chỉ cần lệch một ký tự trên mã tem là đã khác hẳn đời sản xuất, giao tiếp PCIe và loại chip nhớ (TLC hay QLC). Dưới đây là các nhóm kèo điển hình mình đi qua (đã ẩn toàn bộ tên người bán):

### Lô ổ ngắn M.2 2230 (1TB / 2TB)
Mấy lô này rất hay gặp vì tháo từ handheld PC hoặc laptop mỏng:
- **WD_BLACK SN770M 2TB** (`WDS200T3X0G`, sản xuất 21/12/2024, TLC, 1.200 TBW) — ổ xịn thật nhưng quá dư cho vai trò ổ phụ.
- **WD PC SN740 2TB** (OEM cuối 2023) — lưu ý rủi ro gặp hàng **2280 bị cắt ngắn** xuống 2230/2242 trên thị trường trôi nổi.
- Các mã khác cùng lô: **TEAMGROUP MP44S 1TB** (QLC, 250 TBW), **Micron 2450 1TB**, **Kioxia BG5 1TB**, **Kingston 1TB OEM**, **SK hynix BC711 1TB** (Gen 3, 03/2022), **KingSpec 2242**.

*Bài học:* Mua 2230 về gắn khe 2242 lại phải tốn thêm adapter nối dài và dễ cấn ốc/thermal pad; còn dung lượng 2TB cho ổ phụ thì vượt xa nhu cầu thực tế.

![Lô SSD M.2 2230 và 2242 OEM trên thị trường đồ cũ (WD SN770M, SN740, TEAMGROUP MP44S, Micron 2450, Kioxia BG5, SK hynix, KingSpec)](./ssd/lo-ssd-m2-2230-2242.jpg)

![Ví dụ lô SSD M.2 2280 kích thước tiêu chuẩn (WD Blue SN570/SN580/SN6000, SN5000S, ADATA Legend) dễ mua hơn nhưng chỉ vừa khe chính](./ssd/lo-ssd-m2-2280.jpg)

### Nhóm Gen 3 đời sâu (2019–2021) nên né nếu giá cao
- **Kioxia BG4 512GB 2242** (`KBG40ZNT512G`, Lenovo OEM, 07/2020): Gắn sẵn extender 2242→2280 nên mua về phải tháo ra. Có shop rao tới **1,4 triệu** cho bản health 96% — đắt hơn cả ổ Gen 4 đời mới.
- **Kioxia BG4 512GB 2230** (`KBG40ZNS512G`, Dell OEM, 01/2021): Gen 3x4 (~2.200–2.300 / 1.400–1.600 MB/s), lại phải mua thêm adapter 2230→2242.
- **Samsung PM991 / PM991a 256GB 2242** (2019–2021, ~700k) và **SK hynix BC711 256GB 2242** (12/2020): Dung lượng nhỏ mà tuổi đời cũng đã sâu.

### Các kèo báo giá trên hội nhóm Facebook
- **512GB 2242 Gen 4x4 (health 8x%):** Giá **900k** — rẻ nhưng đã hao mòn gần 20%, không quá hợp để chạy 24/7 lâu dài.
- **Union Memory 512GB 2242:** Một kèo bản **`AM620`** (Gen 3x4, 02/2022, ~2.100 / 1.200 MB/s) giá **1,1 triệu**; một kèo khác bóc máy Lenovo health 92% giá **1 triệu**. *Bài học:* Phải soi đúng mã trên tem vì Union Memory có cả dòng Gen 3 (`AM620`) lẫn Gen 4 (`AM630` / `AM6C1`).
- **Micron 2400 512GB 2242 Gen 4** (`MTFDKCD512QFM`, 08/2022, QLC, ~150 TBW, ~4.200 / 1.800 MB/s): Giá **1,25 triệu** — đời cũ hơn và độ bền thấp hơn thế hệ 2500.
- **Samsung PM9C1b 512GB 2242 Gen 4** (`MZAL8512HFLU-00BL2`, sản xuất 20/11/2025, V-NAND TLC, ~300 TBW): Giá **1,25 triệu** (bao test 7 ngày). Đây đúng nghĩa là kèo hời nhất mình từng thấy… mỗi tội bay mất trước khi kịp chốt. Quá **xu cà na**.

---

## 3. Chung Kết: Micron 2500 512GB vs KIOXIA BG5 512GB

Sau một vòng loại, mình còn lại đúng 2 ứng viên sáng giá nhất trong tầm **1,2 – 1,3 triệu**:

![So sánh trực quan KIOXIA BG5 512GB vs Micron 2500 512GB M.2 2242](./ssd/micron-2500-vs-kioxia-bg5.jpg)

| Tiêu chí | KIOXIA BG5 512GB (`KBG5AZNT512G`) | Micron 2500 512GB (`MTFDKCD512QGN-1BN1AABLA`) |
| --- | --- | --- |
| **Nguồn gốc / Kích thước** | Lenovo OEM, M.2 2242 | Lenovo OEM (Malaysia), M.2 2242, 1 mặt chip |
| **Ngày sản xuất** | Đời cũ hơn | **12/07/2025** |
| **Giao tiếp / Controller / NAND** | PCIe Gen 4x4, 112-layer 3D **TLC** | PCIe Gen 4x4, Phison PS5027-E27T + 232-layer 3D **QLC** |
| **Tốc độ công bố (tham khảo)** | ~3.400–3.500 / 2.700–2.900 MB/s | ~6.600 / 3.650 MB/s (~530K / 860K IOPS) |
| **Độ bền (TBW)** | **300 TBW** | 200 TBW |
| **Điện năng tham khảo** | ~4,1 – 4,3W | ~3,0W trung bình / 6,3W tối đa |
| **Giá rao** | **1.200.000đ** | **1.300.000đ** (BH 1 tháng) |
| **Tình trạng thực tế** | CrystalDiskInfo (qua box UASP): Health **92%** (`Percentage Used = 8%`, `Available Spare = 100%`), đọc **43.205 GB**, ghi **26.678 GB**, chạy **5.413 giờ**, bật **1.600 lần**, `Critical Warning = 0`, `Media Errors = 0`, 1 log lỗi giao tiếp nhỏ (`0F = 1`) | Hard Disk Sentinel 6.40 PRO (24/12/2026) khớp Serial: Health **100%**, Performance **100%**, bật **2 ngày 8 giờ (~56 giờ)**, tổng ghi **968,72 GB** (<0,5% TBW), nhiệt độ **46 °C** khi chạy OS, TRIM bật đủ |

Nếu giả định **cả hai đều mới 100%**, cán cân sẽ khá sát: **Micron 2500** thắng về tốc độ đỉnh, 4K random, hiệu năng/điện và đời sản xuất mới; còn **KIOXIA BG5** ăn điểm ở chip nhớ **TLC (300 TBW vs 200 TBW)** và tốc độ ghi duy trì khi chép file lớn tràn đệm pSLC.

Nhưng xét **đúng 2 kèo thực tế trên tay**, chênh lệch chỉ **100.000đ**:
- **KIOXIA BG5 (1,2 triệu)** đã chạy **5.413 giờ**, bật tắt **1.600 lần** và ghi **26,7 TB** (health 92%).
- **Micron 2500 (1,3 triệu)** sản xuất tháng **07/2025**, mới chạy **56 giờ**, ghi chưa tới **1 TB** (còn nguyên 100% health), lại có thêm **bảo hành 1 tháng** và ảnh test khớp Serial trên tem (`2527XXXXXXX`).

Với vai trò ổ phụ ít ghi liên tục (ISO, template, backup định kỳ), 200 TBW trên Micron 2500 còn dư dùng nhiều năm. Mình chốt **Micron 2500 512GB** luôn không lăn tăn.

---

## 4. Tại Sao Ổ Chậm Hơn (KINGMAX 1TB) Vẫn Làm Ổ Chính?

Nhìn bảng thông số, dễ thắc mắc: *“Micron 2500 Gen 4 đọc 6.600 MB/s, sao không cho làm ổ chính mà lại để KINGMAX PQ3480 Gen 3 (2.400 MB/s) gánh Proxmox?”*

Lý do nằm ở workload của máy chủ chạy **24/7** — không phải bài test CrystalDiskMark:
1. **Dung lượng gấp đôi (1TB vs 512GB):** Chạy nhiều VM, Docker volume và Database thì không gian thở quan trọng hơn tốc độ đỉnh tuần tự. Ổ đầy vượt ngưỡng 80% cũng khiến hiệu năng ghi tụt mạnh.
2. **Độ bền ghi (TBW) cao gấp 3 lần:** **KINGMAX PQ3480 1TB** chịu khoảng **~600–650 TBW**, so với **200 TBW** của Micron 2500 (hoặc 300 TBW của KIOXIA BG5). Log hệ thống, container và database ghi/xóa liên tục cả ngày, để ổ TBW cao làm ổ chính an toàn hơn nhiều.
3. **Đúng chuẩn vật lý trên NUC 15 Pro:** Khe chính là **M.2 2280**, khe phụ là **M.2 2242** — đặt mỗi ổ đúng khe zin, không phải nối dài hay chêm ốc.

### Kiến trúc lưu trữ cuối cùng

| Vị trí | Ổ SSD | Dung lượng | Vai trò |
| --- | --- | --- | --- |
| **Khe M.2 2280 (Chính)** | KINGMAX PQ3480 | 1TB | Proxmox VE, VMs, Docker, Databases |
| **Khe M.2 2242 (Phụ)** | Micron 2500 | 512GB | ISO, LXC templates, dữ liệu tĩnh, Backup/Snapshot tự động |
| **Box USB-C 10Gbps (Ngoài)** | Samsung PM9B1 + UGREEN | 256GB | Ổ di động & bản off-site backup |

---

## 5. Kinh Nghiệm Sống Còn Khi Săn SSD Cũ Trên Hội Nhóm Facebook

Mấy thuật ngữ này anh em mới lượn nhóm rất dễ chủ quan rồi dính **thẻ đỏ** oan:

- **"Không nhận ship COD":** Ở tỉnh khác nghĩa là người bán đòi **chuyển khoản trước 100%**; ở gần thì chỉ giao dịch trực tiếp. Không nên chuyển khoản 100% cho người lạ bán linh kiện nhỏ lẻ dù bài đăng nhìn uy tín cỡ nào.
- **"Book Grab thu hộ":** Tức là tài xế Grab ứng tiền mặt trả trước cho người bán, sau đó giao tới nơi bạn trả lại tiền hàng + phí ship cho tài xế. Rủi ro lớn nhất là **tài xế không biết test SSD**, còn bạn trả tiền xong mà phát hiện ổ lỗi hoặc sai mã thì không đổi trả tại chỗ được. Chỉ dùng cách này với shop uy tín, có địa chỉ rõ ràng và đã gửi ảnh test khớp Serial.

### Checklist trước khi xuống tiền
- [ ] **Ưu tiên gặp trực tiếp (GDTT)**, mang theo box NVMe USB-C để cắm test tại chỗ nếu được.
- [ ] **Đối chiếu Serial** trên tem vật lý trùng khớp hoàn toàn với phần mềm (`CrystalDiskInfo` / `Hard Disk Sentinel`), ví dụ dạng `2527XXXXXXX`.
- [ ] **Hỏi đúng mã model đầy đủ**, đừng chỉ nghe "512GB Gen 4" (như vụ Union Memory `AM620` Gen 3 vs `AM630`/`AM6C1` Gen 4).
- [ ] **Soi mép bo mạch PCB**, đề phòng ổ 2280 bị cắt ngắn xuống 2242/2230.
- [ ] **Đọc kỹ chỉ số S.M.A.R.T.:** Kiểm tra `Critical Warning` (`0`), `Media Errors` (`0`), `Percentage Used`, `Available Spare`, `Power On Hours` và tổng dung lượng đã ghi.
- [ ] Nếu mua xa mà không có người quen qua xem, đề xuất **giao dịch trung gian qua Shopee/Chợ Tốt**; bên bán né thì quay xe luôn.

---

## 6. Lưu Ý Khi Lắp & Hẹn Phần 2

Trong thân Mini PC kín gió, mình sẽ dán thêm một miếng **thermal pad mỏng 0.5mm – 1mm** cho thanh Micron 2500 để truyền nhiệt ra khung/tản nhiệt máy. Lúc test làm ổ OS nhiệt độ đã ở mức **46 °C**, nên khi chuyển sang làm ổ phụ kèm pad mỏng sẽ càng mát và ổn định hơn cho chế độ chạy 24/7.

Ở phần 2, mình sẽ ghi lại quá trình thực chiến: **clone ổ 256GB sang 1TB qua box ngoài**, lắp song song cả 2 ổ vào ASUS NUC 15 Pro, **mở rộng phân vùng LVM trên Proxmox** và thiết lập **lịch backup tự động** sang ổ Micron 2500.
