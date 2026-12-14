import I18nKey from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";
import type {
	TmdbListItem,
	TmdbListResponse,
	TmdbMediaType,
	TmdbMovie,
} from "@/types/tmdb";

export type TmdbCategory = {
	id: TmdbMediaType;
	name: string;
	count: number;
	items: TmdbMovie[];
};

export type TmdbFetchOptions = {
	apiUrl: string;
	imageBaseUrl: string;
	detailBaseUrl: string;
	language: string;
	listId: string;
	/** API Read Access Token (v4), đọc từ biến môi trường, không commit vào repo */
	token: string;
	/** Số trang tối đa (0 = không giới hạn). Dùng ở dev để tải nhanh. */
	maxPages?: number;
	/** Độ trễ giữa các request (ms) */
	delay?: number;
};

/** Chấp nhận cả ID lẫn URL list (vd: .../list/8727482-my-list), chỉ lấy phần số */
export function normalizeTmdbListId(raw: string): string {
	const value = raw.trim();
	return value.match(/(?:list\/)?(\d+)/)?.[1] ?? value;
}

function normalizeItem(
	item: TmdbListItem,
	options: TmdbFetchOptions,
): TmdbMovie {
	const mediaType: TmdbMediaType = item.media_type === "tv" ? "tv" : "movie";
	const date = item.release_date || item.first_air_date || "";
	return {
		id: item.id,
		mediaType,
		title: item.title || item.name || "",
		originalTitle: item.original_title || item.original_name || "",
		year: date.slice(0, 4),
		rating: Math.round((item.vote_average ?? 0) * 10) / 10,
		overview: item.overview ?? "",
		posterUrl: item.poster_path
			? `${options.imageBaseUrl}${item.poster_path}`
			: null,
		url: `${options.detailBaseUrl}${mediaType}/${item.id}`,
	};
}

async function fetchPage(
	options: TmdbFetchOptions,
	page: number,
): Promise<TmdbListResponse> {
	const params = new URLSearchParams({
		language: options.language,
		page: String(page),
	});
	const response = await fetch(
		`${options.apiUrl}/list/${normalizeTmdbListId(options.listId)}?${params}`,
		{
			headers: {
				Authorization: `Bearer ${options.token}`,
				Accept: "application/json",
			},
		},
	);
	if (!response.ok) {
		throw new Error(
			`[TMDB] Không lấy được dữ liệu (mã lỗi: ${response.status})`,
		);
	}
	return (await response.json()) as TmdbListResponse;
}

/** Lấy toàn bộ list (tự phân trang) và chuẩn hóa dữ liệu */
export async function fetchTmdbList(
	options: TmdbFetchOptions,
): Promise<TmdbMovie[]> {
	const { maxPages = 0, delay = 100 } = options;
	const movies: TmdbMovie[] = [];
	let page = 1;
	let totalPages = 1;

	do {
		const data = await fetchPage(options, page);
		totalPages = data.total_pages;
		movies.push(...data.results.map((item) => normalizeItem(item, options)));
		page++;
		if (maxPages > 0 && page > maxPages) break;
		if (page <= totalPages) await new Promise((r) => setTimeout(r, delay));
	} while (page <= totalPages);

	return movies;
}

export function getTmdbCategoryName(mediaType: TmdbMediaType): string {
	return mediaType === "tv"
		? i18n(I18nKey.tmdbCategoryTv)
		: i18n(I18nKey.tmdbCategoryMovie);
}

/** Gom phim theo loại (movie/tv); loại rỗng sẽ không xuất hiện */
export function buildTmdbCategories(movies: TmdbMovie[]): TmdbCategory[] {
	return (["movie", "tv"] as const)
		.map((id) => {
			const items = movies.filter((m) => m.mediaType === id);
			return { id, name: getTmdbCategoryName(id), count: items.length, items };
		})
		.filter((category) => category.count > 0);
}
