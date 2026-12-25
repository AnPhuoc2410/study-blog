import type { GalleryConfig } from "@/types/galleryConfig";

// 相册配置
export const galleryConfig: GalleryConfig = {
	// 相册列表
	albums: [
		// 支持jpg/png/webp/avif/gif格式
		// id: 相册唯一标识符（用于目录命名和URL路径），比如设置：id: "firefly-2026", 对应 public/gallery/firefly-2026/目录
		// cover: 手动指定封面图（可选，不填会把cover.*文件作为封面图，如果没有cover.*文件，则使用第一张图片作为封面图）
		// name: 相册名称
		// description: 相册描述
		// location: 相册拍摄地点
		// date: 相册日期，格式为 YYYY-MM-DD，用于排序和显示
		// tags: 相册标签，用于分类和过滤
		// password: 访问密码，设置后需要输入密码才能查看相册内容（可选）
		// passwordHint: 密码提示，设置后在输入密码错误时显示（可选，需配合password使用）
		// 每添加一个数组项就相当于添加了一个相册，记得在 public/gallery/ 目录下创建对应的子目录并放入图片
		{
			id: "pc-core-hardware",
			name: "Linh Kiện Cốt Lõi PC",
			description:
				"Cận cảnh GPU, CPU, chân tiếp xúc LGA và thanh RAM DDR5 — những linh kiện quyết định sức mạnh của một dàn máy.",
			location: "PC Hardware Lab",
			date: "2026-12-25",
			tags: ["CPU", "GPU", "RAM"],
		},
		{
			id: "ssd-nvme-storage",
			name: "Lưu Trữ SSD NVMe & Mini PC",
			description:
				"Bộ sưu tập ổ cứng SSD M.2 2230/2242/2280, box NVMe nhôm tản nhiệt và linh kiện nâng cấp Mini PC Homelab.",
			location: "Homelab · TP.HCM",
			date: "2026-12-24",
			tags: ["SSD", "NVMe", "Mini PC", "Homelab"],
		},
		{
			id: "cooling-and-power",
			name: "Tản Nhiệt, Nguồn & Case PC",
			description:
				"Hệ thống tản nhiệt khí tháp đôi, AIO tản nước, nguồn Full Modular và luồng gió bên trong thùng máy.",
			location: "Custom Build Workshop",
			date: "2026-12-20",
			tags: ["Tản nhiệt", "PSU", "Case", "Build PC"],
		},
		{
			id: "electronics-pcb-micro",
			name: "Mạch Điện Tử & Vi Điều Khiển",
			description:
				"Thế giới vi mạch PCB đen mờ mạ vàng, tụ SMD và bo mạch vi điều khiển USB-C.",
			location: "Electronics Bench",
			date: "2026-12-15",
			tags: ["PCB", "Vi mạch", "Linh kiện điện tử"],
		},
	],

	// 瀑布流最小列宽(px)，浏览器根据容器宽度自动计算列数，默认 240
	// 值越小列数越多，值越大列数越少
	columnWidth: 240,
};
