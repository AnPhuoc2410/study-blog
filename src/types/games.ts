export type GameStatus =
	| "playing"
	| "completed"
	| "owned"
	| "wishlist"
	| "dropped";

export type GamePlatform =
	| "steam"
	| "epic"
	| "gog"
	| "playstation"
	| "switch"
	| "xbox"
	| "pc"
	| "mobile"
	| "other";

export type GamePriceInfo = {
	current: number;
	regular: number;
	cut: number;
	currency: string;
	isFree: boolean;
};

export type ManualGameEntry = {
	/** Unique ID for non-Steam games (e.g. "epic-hades-2"). Optional if steamAppId is set. */
	id?: string;
	/** Steam AppID (enables Steam cover, metadata, screenshots, VN price, and SteamDB links). */
	steamAppId?: number;
	/** Game title. Optional if steamAppId is set and fetched from Steam. */
	title?: string;
	/** Custom vertical cover URL (remote URL or local path in /public). Optional if steamAppId is set. */
	coverUrl?: string;
	/** Fallback landscape cover / hero backdrop URL. */
	fallbackCoverUrl?: string;
	/** Short synopsis (auto-fetched for Steam games; editable for non-Steam games). */
	description?: string;
	/** Studio / developer names. */
	developers?: string[];
	/** Genre tags. */
	genres?: string[];
	/** Release date label (e.g. "18 Nov, 2011"). */
	releaseDate?: string;
	/** Metacritic score (0 - 100). */
	metacritic?: number;
	/** In-game screenshot URLs (up to 4 shown in modal). */
	screenshots?: string[];
	/** Optional video trailers shown first in modal media strip. */
	trailers?: GameTrailer[];
	/** Primary platform. Defaults to "steam" when steamAppId is set, else "pc". */
	platform?: GamePlatform;
	/** Status (playing / completed / owned / wishlist / dropped). */
	status?: GameStatus;
	/** Personal rating (0 - 10). */
	rating?: number;
	/** Short personal note or review. */
	note?: string;
	/** Manual playtime in hours. */
	playtimeHours?: number;
	/** Store URL for non-Steam games. */
	storeUrl?: string;
	/** Mark as favorite (pinned to top + heart badge on card). */
	pinned?: boolean;
};

export type GamesConfig = {
	/** Include free-to-play games. */
	includeFreeGames: boolean;
	/** List of games to display on /games/. */
	manualGames: ManualGameEntry[];
};

export type GameTrailer = {
	id: number;
	name: string;
	thumbnail: string;
	mp4Url?: string;
	webmUrl?: string;
	hlsUrl?: string;
	youtubeId?: string;
};

export type GameItem = {
	id: string;
	steamAppId?: number;
	title: string;
	description: string;
	developers: string[];
	genres: string[];
	releaseDate: string;
	metacritic: number | null;
	screenshots: string[];
	trailers: GameTrailer[];
	coverUrl: string | null;
	fallbackCoverUrl: string | null;
	platform: GamePlatform;
	status: GameStatus;
	playtimeMinutes: number;
	rating: number;
	note: string;
	pinned: boolean;
	storeUrl: string | null;
	steamDbPriceUrl: string | null;
	steamDbChartsUrl: string | null;
	price: GamePriceInfo | null;
};

export type GameTabId = "all" | "playing" | "owned" | "wishlist";

export type GameCategoryTab = {
	id: GameTabId;
	name: string;
	count: number;
};
