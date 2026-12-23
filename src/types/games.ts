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
	/** Custom vertical cover URL. Optional if steamAppId is set. */
	coverUrl?: string;
	/** Fallback landscape cover URL. */
	fallbackCoverUrl?: string;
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
