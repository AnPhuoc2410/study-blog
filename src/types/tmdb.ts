export type TmdbMediaType = "movie" | "tv";

/** Một mục trong TMDB List (API v4) */
export type TmdbListItem = {
	id: number;
	media_type?: TmdbMediaType;
	title?: string; // movie
	name?: string; // tv
	original_title?: string;
	original_name?: string;
	release_date?: string; // movie
	first_air_date?: string; // tv
	vote_average?: number; // 0-10
	overview?: string;
	poster_path?: string | null;
	genre_ids?: number[];
};

export type TmdbListResponse = {
	page: number;
	total_pages: number;
	total_results: number;
	results: TmdbListItem[];
};

/** Dữ liệu đã chuẩn hóa, dùng cho UI */
export type TmdbMovie = {
	id: number;
	mediaType: TmdbMediaType;
	title: string;
	originalTitle: string;
	year: string;
	rating: number; // 0-10, 0 = chưa có điểm
	overview: string;
	posterUrl: string | null;
	url: string;
};
