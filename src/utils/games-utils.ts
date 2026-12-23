import type {
	GameCategoryTab,
	GameItem,
	GamePlatform,
	GamesConfig,
	GameTrailer,
} from "@/types/games";

const STEAM_STORE_API_BASE = "https://store.steampowered.com/api";
const CACHE_TTL_MS = 10 * 60 * 1000;
const appDetailsCache = new Map<
	number,
	{ data: SteamAppDetailsRaw["data"] | null; fetchedAt: number }
>();

export type GamesFetchOptions = {
	country: string;
	config: GamesConfig;
};

export type GamesFetchResult = {
	items: GameItem[];
	fetchFailed: boolean;
};

type SteamAppDetailsRaw = {
	success: boolean;
	data?: {
		name?: string;
		is_free?: boolean;
		short_description?: string;
		developers?: string[];
		genres?: Array<{ id?: string; description?: string }>;
		release_date?: { coming_soon?: boolean; date?: string };
		metacritic?: { score?: number };
		screenshots?: Array<{
			id?: number;
			path_thumbnail?: string;
			path_full?: string;
		}>;
		movies?: Array<{
			id?: number;
			name?: string;
			thumbnail?: string;
			mp4?: { "480"?: string; max?: string };
			webm?: { "480"?: string; max?: string };
			hls_h264?: string;
			highlight?: boolean;
		}>;
		price_overview?: {
			currency: string;
			initial: number;
			final: number;
			discount_percent: number;
		};
	};
};

export function getSteamPosterUrl(appId: number): string {
	return `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/library_600x900_2x.jpg`;
}

export function getSteamHeaderUrl(appId: number): string {
	return `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`;
}

export function getSteamStoreUrl(appId: number): string {
	return `https://store.steampowered.com/app/${appId}/`;
}

export function getSteamDbPriceUrl(appId: number): string {
	return `https://steamdb.info/app/${appId}/`;
}

export function getSteamDbChartsUrl(appId: number): string {
	return `https://steamdb.info/app/${appId}/charts/`;
}

export function formatGamePrice(
	amount: number,
	currency: string,
	freeLabel = "Free",
): string {
	if (amount <= 0) return freeLabel;
	const code = (currency || "USD").toUpperCase();
	if (code === "VND") {
		return `${Math.round(amount).toLocaleString("vi-VN")}₫`;
	}
	try {
		return new Intl.NumberFormat("en-US", {
			style: "currency",
			currency: code,
			maximumFractionDigits: code === "JPY" || code === "KRW" ? 0 : 2,
		}).format(amount);
	} catch {
		return `${amount.toFixed(2)} ${code}`;
	}
}

export function formatPlaytime(minutes: number): string {
	if (minutes <= 0) return "";
	if (minutes < 60) return `${minutes}m`;
	const hours = minutes / 60;
	return hours >= 100 ? `${Math.round(hours)}h` : `${hours.toFixed(1)}h`;
}

export function getPlatformLabel(platform: GamePlatform): string {
	const map: Record<GamePlatform, string> = {
		steam: "Steam",
		epic: "Epic",
		gog: "GOG",
		playstation: "PS",
		switch: "Switch",
		xbox: "Xbox",
		pc: "PC",
		mobile: "Mobile",
		other: "Other",
	};
	return map[platform] || "PC";
}

export function buildGameTabs(
	items: GameItem[],
	labels: {
		all: string;
		playing: string;
		owned: string;
		wishlist: string;
	},
): GameCategoryTab[] {
	const playingCount = items.filter((g) => g.status === "playing").length;
	const ownedCount = items.filter(
		(g) =>
			g.status === "owned" ||
			g.status === "playing" ||
			g.status === "completed" ||
			g.status === "dropped",
	).length;
	const wishlistCount = items.filter((g) => g.status === "wishlist").length;

	return [
		{ id: "all", name: labels.all, count: items.length },
		{ id: "playing", name: labels.playing, count: playingCount },
		{ id: "owned", name: labels.owned, count: ownedCount },
		{ id: "wishlist", name: labels.wishlist, count: wishlistCount },
	];
}

export function extractYouTubeId(url: string): string | null {
	const trimmed = url.trim();
	const match = trimmed.match(
		/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/,
	);
	return match?.[1] ?? null;
}

function stripHtml(input: string): string {
	return input
		.replace(/<[^>]*>/g, "")
		.replace(/&amp;/g, "&")
		.replace(/&quot;/g, '"')
		.replace(/&#39;/g, "'")
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.trim();
}

function sleep(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runWithConcurrency<T>(
	items: T[],
	limit: number,
	worker: (item: T) => Promise<void>,
): Promise<void> {
	const queue = [...items];
	const runners = Array.from(
		{ length: Math.min(limit, queue.length) },
		async () => {
			while (queue.length > 0) {
				const next = queue.shift();
				if (next !== undefined) {
					await worker(next);
				}
			}
		},
	);
	await Promise.all(runners);
}

async function fetchSteamAppDetails(
	appId: number,
	country: string,
): Promise<SteamAppDetailsRaw["data"] | null> {
	const cached = appDetailsCache.get(appId);
	if (cached?.data && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
		return cached.data;
	}

	const params = new URLSearchParams({
		appids: String(appId),
		cc: country.toLowerCase(),
		l: "english",
	});

	for (let attempt = 0; attempt < 2; attempt++) {
		try {
			const res = await fetch(`${STEAM_STORE_API_BASE}/appdetails?${params}`);
			if (res.status === 429 && attempt === 0) {
				await sleep(600);
				continue;
			}
			if (!res.ok) return cached?.data ?? null;
			const json = (await res.json()) as Record<string, SteamAppDetailsRaw>;
			const entry = json[String(appId)];
			if (!entry?.success || !entry.data) return cached?.data ?? null;
			appDetailsCache.set(appId, { data: entry.data, fetchedAt: Date.now() });
			return entry.data;
		} catch {
			if (attempt === 0) await sleep(300);
		}
	}
	return cached?.data ?? null;
}

export async function fetchGamesCollection(
	options: GamesFetchOptions,
): Promise<GamesFetchResult> {
	const { country, config } = options;

	const items: GameItem[] = config.manualGames.map((entry, idx) => {
		const appId = entry.steamAppId;
		const manualTrailers: GameTrailer[] = [...(entry.trailers ?? [])];
		const manualScreenshots: string[] = [];

		for (const url of entry.screenshots ?? []) {
			const ytId = extractYouTubeId(url);
			if (ytId) {
				manualTrailers.push({
					id: -1000 - manualTrailers.length,
					name: `${entry.title || "Game"} — Trailer`,
					thumbnail: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
					youtubeId: ytId,
				});
			} else if (url.trim()) {
				manualScreenshots.push(url);
			}
		}

		return {
			id:
				entry.id ||
				(appId !== undefined
					? `steam-${appId}`
					: `manual-${entry.title || idx}`),
			steamAppId: appId,
			title: entry.title || (appId ? `Steam App ${appId}` : "Untitled Game"),
			description: entry.description ?? "",
			developers: entry.developers ?? [],
			genres: entry.genres ?? [],
			releaseDate: entry.releaseDate ?? "",
			metacritic: entry.metacritic ?? null,
			screenshots: manualScreenshots,
			trailers: manualTrailers,
			coverUrl:
				entry.coverUrl ||
				(appId !== undefined ? getSteamPosterUrl(appId) : null),
			fallbackCoverUrl:
				entry.fallbackCoverUrl ||
				(appId !== undefined ? getSteamHeaderUrl(appId) : null),
			platform: entry.platform ?? (appId !== undefined ? "steam" : "pc"),
			status: entry.status ?? "owned",
			playtimeMinutes:
				entry.playtimeHours !== undefined
					? Math.round(entry.playtimeHours * 60)
					: 0,
			rating: entry.rating ?? 0,
			note: entry.note ?? "",
			pinned: entry.pinned ?? false,
			storeUrl:
				entry.storeUrl ??
				(appId !== undefined ? getSteamStoreUrl(appId) : null),
			steamDbPriceUrl: appId !== undefined ? getSteamDbPriceUrl(appId) : null,
			steamDbChartsUrl: appId !== undefined ? getSteamDbChartsUrl(appId) : null,
			price: null,
		};
	});

	const steamItems = items.filter(
		(item): item is GameItem & { steamAppId: number } =>
			typeof item.steamAppId === "number",
	);

	// Fetch rich public metadata & VN prices from Steam Storefront API (no API key needed)
	await runWithConcurrency(steamItems, 3, async (item) => {
		const details = await fetchSteamAppDetails(item.steamAppId, country);
		if (details) {
			if (details.name && item.title.startsWith("Steam App ")) {
				item.title = details.name;
			}
			if (details.short_description) {
				item.description = stripHtml(details.short_description);
			}
			if (details.developers && details.developers.length > 0) {
				item.developers = details.developers.slice(0, 2);
			}
			if (details.genres && details.genres.length > 0) {
				item.genres = details.genres
					.map((g) => g.description || "")
					.filter(Boolean)
					.slice(0, 4);
			}
			if (details.release_date?.date) {
				item.releaseDate = details.release_date.date;
			}
			if (typeof details.metacritic?.score === "number") {
				item.metacritic = details.metacritic.score;
			}
			if (details.screenshots && details.screenshots.length > 0) {
				item.screenshots = details.screenshots
					.map((s) => s.path_full || s.path_thumbnail || "")
					.filter(Boolean)
					.slice(0, 4);
			}
			if (details.movies && details.movies.length > 0) {
				item.trailers = details.movies
					.filter(
						(m) =>
							m.id &&
							m.thumbnail &&
							(m.mp4?.max || m.mp4?.["480"] || m.webm?.max || m.hls_h264),
					)
					.slice(0, 2)
					.map((m) => ({
						id: m.id as number,
						name: m.name || "Trailer",
						thumbnail: m.thumbnail as string,
						mp4Url: m.mp4?.max || m.mp4?.["480"],
						webmUrl: m.webm?.max || m.webm?.["480"],
						hlsUrl: m.hls_h264,
					}));
			}
			const po = details.price_overview;
			if (po) {
				item.price = {
					current: po.final / 100,
					regular: po.initial / 100,
					cut: po.discount_percent,
					currency: po.currency.toUpperCase(),
					isFree: false,
				};
			} else if (details.is_free) {
				item.price = {
					current: 0,
					regular: 0,
					cut: 0,
					currency: "VND",
					isFree: true,
				};
			}
		}
		await sleep(80);
	});

	const filtered = config.includeFreeGames
		? items
		: items.filter((g) => g.pinned || !g.price?.isFree);

	return {
		items: filtered,
		fetchFailed: false,
	};
}
