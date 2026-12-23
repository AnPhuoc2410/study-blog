<script lang="ts">
import type { Attachment } from "svelte/attachments";
import I18nKey from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";
import type { GameItem, GameTrailer } from "@/types/games";
import {
	formatGamePrice,
	formatPlaytime,
	getPlatformLabel,
} from "@/utils/games-utils";

interface Props {
	game: GameItem | null;
	onClose: () => void;
}

type HlsInstance = {
	loadSource: (url: string) => void;
	attachMedia: (media: HTMLMediaElement) => void;
	destroy: () => void;
};

type HlsConstructor = {
	new (): HlsInstance;
	isSupported: () => boolean;
};

const HLS_CDN = "https://cdn.jsdelivr.net/npm/hls.js@1/dist/hls.min.js";

const { game, onClose }: Props = $props();

let activeScreenshot = $state<string | null>(null);
let activeTrailer = $state<GameTrailer | null>(null);
let useFallbackPoster = $state(false);
let videoEl = $state<HTMLVideoElement | null>(null);
let mediaStripEl = $state<HTMLDivElement | null>(null);
let canScrollPrev = $state(false);
let canScrollNext = $state(false);

function updateCarouselArrows() {
	if (!mediaStripEl) {
		canScrollPrev = false;
		canScrollNext = false;
		return;
	}
	const { scrollLeft, scrollWidth, clientWidth } = mediaStripEl;
	canScrollPrev = scrollLeft > 2;
	canScrollNext = scrollLeft + clientWidth < scrollWidth - 2;
}

function slideMedia(direction: -1 | 1) {
	if (!mediaStripEl) return;
	const step = Math.max(200, mediaStripEl.clientWidth * 0.75);
	mediaStripEl.scrollBy({ left: direction * step, behavior: "smooth" });
}

$effect(() => {
	// Reset local modal preview state whenever a different game opens
	game?.id;
	activeScreenshot = null;
	activeTrailer = null;
	useFallbackPoster = false;
	queueMicrotask(() => {
		if (mediaStripEl) mediaStripEl.scrollLeft = 0;
		updateCarouselArrows();
	});
});

function loadHlsScript(): Promise<HlsConstructor | null> {
	return new Promise((resolve) => {
		const win = window as unknown as { Hls?: HlsConstructor };
		if (win.Hls) {
			resolve(win.Hls);
			return;
		}
		const existing = document.querySelector<HTMLScriptElement>(
			`script[src="${HLS_CDN}"]`,
		);
		if (existing) {
			existing.addEventListener("load", () => resolve(win.Hls ?? null), {
				once: true,
			});
			existing.addEventListener("error", () => resolve(null), { once: true });
			return;
		}
		const script = document.createElement("script");
		script.src = HLS_CDN;
		script.async = true;
		script.onload = () => resolve(win.Hls ?? null);
		script.onerror = () => resolve(null);
		document.head.appendChild(script);
	});
}

$effect(() => {
	const trailer = activeTrailer;
	const el = videoEl;
	if (!trailer || !el) return;

	let hls: HlsInstance | null = null;
	let cancelled = false;

	const directUrl = trailer.mp4Url || trailer.webmUrl;
	if (directUrl) {
		el.src = directUrl;
		el.play().catch(() => {});
		return;
	}

	if (trailer.hlsUrl) {
		if (el.canPlayType("application/vnd.apple.mpegurl")) {
			el.src = trailer.hlsUrl;
			el.play().catch(() => {});
			return;
		}
		loadHlsScript().then((Hls) => {
			if (cancelled || !Hls || !Hls.isSupported() || !videoEl) return;
			hls = new Hls();
			hls.loadSource(trailer.hlsUrl as string);
			hls.attachMedia(videoEl);
			videoEl.play().catch(() => {});
		});
	}

	return () => {
		cancelled = true;
		if (hls) hls.destroy();
	};
});

const portal: Attachment<HTMLElement> = (node) => {
	document.body.appendChild(node);
	const prevOverflow = document.body.style.overflow;
	document.body.style.overflow = "hidden";
	return () => {
		document.body.style.overflow = prevOverflow;
		node.remove();
	};
};

function handleBackdropClick(e: MouseEvent) {
	if (e.target === e.currentTarget) {
		onClose();
	}
}

function handleKeydown(e: KeyboardEvent) {
	if (!game) return;
	if (e.key === "Escape") {
		if (activeTrailer) {
			activeTrailer = null;
		} else if (activeScreenshot) {
			activeScreenshot = null;
		} else {
			onClose();
		}
	}
}

function selectTrailer(trailer: GameTrailer) {
	activeScreenshot = null;
	activeTrailer = activeTrailer?.id === trailer.id ? null : trailer;
}

function selectScreenshot(shot: string) {
	activeTrailer = null;
	activeScreenshot = activeScreenshot === shot ? null : shot;
}

const statusLabel = $derived.by(() => {
	if (!game) return "";
	switch (game.status) {
		case "playing":
			return i18n(I18nKey.gamesStatusPlaying);
		case "completed":
			return i18n(I18nKey.gamesStatusCompleted);
		case "wishlist":
			return i18n(I18nKey.gamesStatusWishlist);
		case "dropped":
			return i18n(I18nKey.gamesStatusDropped);
		default:
			return i18n(I18nKey.gamesStatusOwned);
	}
});

const heroSrc = $derived(
	activeScreenshot || game?.fallbackCoverUrl || game?.coverUrl || "",
);
const posterSrc = $derived(
	useFallbackPoster
		? game?.fallbackCoverUrl || ""
		: game?.coverUrl || game?.fallbackCoverUrl || "",
);
const playtimeText = $derived(game ? formatPlaytime(game.playtimeMinutes) : "");
const price = $derived(game?.price ?? null);
const metaLine = $derived.by(() => {
	if (!game) return "";
	const parts: string[] = [];
	if (game.developers.length > 0) parts.push(game.developers.join(", "));
	if (game.releaseDate) parts.push(game.releaseDate);
	return parts.join(" — ");
});
const metacriticTone = $derived.by(() => {
	const score = game?.metacritic ?? 0;
	if (score >= 75)
		return "bg-emerald-500/20 text-emerald-300 border-emerald-400/40";
	if (score >= 50) return "bg-amber-500/20 text-amber-300 border-amber-400/40";
	return "bg-rose-500/20 text-rose-300 border-rose-400/40";
});
const hasMediaStrip = $derived(
	Boolean(game && (game.trailers.length > 0 || game.screenshots.length > 0)),
);
</script>

<svelte:window onkeydown={handleKeydown} onresize={updateCarouselArrows} />

{#if game}
	<div
		{@attach portal}
		class="fixed inset-0 flex items-center justify-center bg-black/70 backdrop-blur-md p-3 sm:p-6"
		style="z-index: 1100;"
		onclick={handleBackdropClick}
		onkeydown={handleKeydown}
		role="dialog"
		aria-modal="true"
		aria-label={game.title}
		tabindex="-1"
	>
		<div class="game-dossier relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-(--card-bg) border border-(--line-divider) shadow-[0_24px_80px_-12px_rgba(0,0,0,0.55)]">
			<!-- Atmospheric Hero Artwork / Media Preview -->
			<div class="relative overflow-hidden bg-neutral-950">
				{#if !activeTrailer && heroSrc}
					<img
						src={heroSrc}
						alt=""
						aria-hidden="true"
						class={[
							"absolute inset-0 h-full w-full object-cover transition-all duration-500",
							activeScreenshot ? "opacity-95 scale-100" : "opacity-55 blur-md scale-110",
						]}
						referrerpolicy="no-referrer"
					/>
				{/if}

				{#if !activeTrailer}
					<div
						class={[
							"absolute inset-0 transition-opacity duration-300",
							activeScreenshot
								? "bg-linear-to-t from-black/75 via-transparent to-black/30"
								: "bg-linear-to-t from-black/95 via-black/55 to-black/35",
						]}
					></div>
				{/if}

				<!-- Close Button -->
				<button
					type="button"
					onclick={onClose}
					aria-label={i18n(I18nKey.gamesClose)}
					class="absolute top-3.5 right-3.5 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white/90 ring-1 ring-white/15 backdrop-blur-md transition-colors hover:bg-black/80 hover:text-white cursor-pointer"
				>
					<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
						<path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
					</svg>
				</button>

				{#if activeTrailer}
					<!-- Trailer Player -->
					<div class="relative z-10 w-full bg-black">
						{#if activeTrailer.youtubeId}
							<iframe
								src={`https://www.youtube-nocookie.com/embed/${activeTrailer.youtubeId}?autoplay=1&rel=0`}
								title={activeTrailer.name}
								class="aspect-video w-full block border-0 bg-black"
								allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
								allowfullscreen
							></iframe>
						{:else}
							<video
								bind:this={videoEl}
								poster={activeTrailer.thumbnail}
								controls
								playsinline
								class="aspect-video w-full block bg-black"
							>
								<track kind="captions" />
							</video>
						{/if}
						<div class="flex items-center justify-between gap-3 px-4 py-2.5 bg-neutral-950/95 border-b border-white/10">
							<span class="text-xs sm:text-sm font-medium text-white/90 truncate">
								{activeTrailer.name}
							</span>
							<button
								type="button"
								onclick={() => (activeTrailer = null)}
								class="shrink-0 rounded-lg bg-white/10 px-3 py-1 text-xs font-medium text-white hover:bg-white/20 transition-colors cursor-pointer"
							>
								Back to overview
							</button>
						</div>
					</div>
				{:else if activeScreenshot}
					<!-- Expanded screenshot preview mode -->
					<div class="relative z-10 aspect-video w-full flex items-end justify-between p-4 sm:p-5">
						<span class="rounded-lg bg-black/55 backdrop-blur-md px-3 py-1 text-xs font-medium text-white/90 ring-1 ring-white/10">
							{game.title}
						</span>
						<button
							type="button"
							onclick={() => (activeScreenshot = null)}
							class="rounded-lg bg-black/55 backdrop-blur-md px-3 py-1 text-xs font-medium text-white hover:bg-black/80 ring-1 ring-white/15 transition-colors cursor-pointer"
						>
							Back to overview
						</button>
					</div>
				{:else}
					<!-- Poster + Identity Hero -->
					<div class="relative z-10 flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-6 p-5 sm:p-7 pt-10 sm:pt-12">
						<div class="shrink-0 w-28 sm:w-36 aspect-2/3 rounded-xl overflow-hidden shadow-2xl ring-1 ring-white/15 bg-neutral-900">
							{#if posterSrc}
								<img
									src={posterSrc}
									alt={game.title}
									class="h-full w-full object-cover"
									referrerpolicy="no-referrer"
									onerror={() => (useFallbackPoster = true)}
								/>
							{/if}
						</div>

						<div class="min-w-0 flex-1 pb-0.5">
							<h2 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight drop-shadow-sm">
								{game.title}
							</h2>

							{#if metaLine}
								<p class="mt-1.5 text-sm text-white/75">
									{metaLine}
								</p>
							{/if}

							<div class="mt-3.5 flex flex-wrap items-center gap-1.5">
								<span class="rounded-md bg-(--primary) px-2.5 py-0.5 text-xs font-semibold text-white">
									{statusLabel}
								</span>
								<span class="rounded-md bg-white/12 px-2.5 py-0.5 text-xs font-medium text-white/90 ring-1 ring-white/15">
									{getPlatformLabel(game.platform)}
								</span>
								{#if game.pinned}
									<span class="rounded-md bg-rose-500/20 px-2.5 py-0.5 text-xs font-medium text-rose-200 ring-1 ring-rose-400/30">
										Favorite
									</span>
								{/if}
								{#if game.rating > 0}
									<span class="rounded-md bg-amber-400/20 px-2.5 py-0.5 text-xs font-semibold text-amber-200 ring-1 ring-amber-400/35 tabular-nums">
										&#11088; {game.rating.toFixed(1)}
									</span>
								{/if}
								{#if game.metacritic}
									<span
										class={["rounded-md border px-2 py-0.5 text-xs font-semibold tabular-nums", metacriticTone]}
										title="Metacritic score"
									>
										MC {game.metacritic}
									</span>
								{/if}
								{#if playtimeText}
									<span class="rounded-md bg-white/10 px-2.5 py-0.5 text-xs font-medium text-white/85 tabular-nums">
										{playtimeText}
									</span>
								{/if}
							</div>

							{#if game.genres.length > 0}
								<div class="mt-2.5 flex flex-wrap gap-1.5">
									{#each game.genres as genre (genre)}
										<span class="rounded-full bg-black/35 px-2.5 py-0.5 text-[11px] text-white/75 ring-1 ring-white/10">
											{genre}
										</span>
									{/each}
								</div>
							{/if}
						</div>
					</div>
				{/if}
			</div>

			<!-- Content Body -->
			<div class="p-5 sm:p-7 space-y-6">
				{#if game.description}
					<p class="text-[0.94rem] leading-relaxed text-black/75 dark:text-white/75 max-w-[65ch]">
						{game.description}
					</p>
				{/if}

				{#if game.note}
					<blockquote class="border-l-2 border-(--primary) pl-4 py-0.5 text-sm italic text-black/75 dark:text-white/75">
						{game.note}
					</blockquote>
				{/if}

				{#if hasMediaStrip}
					<div class="relative group/carousel">
						{#if canScrollPrev}
							<button
								type="button"
								onclick={() => slideMedia(-1)}
								aria-label="Previous media"
								class="absolute left-1.5 top-1/2 -translate-y-1/2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white shadow-md ring-1 ring-white/20 backdrop-blur-sm transition-all hover:bg-black/85 hover:scale-105 cursor-pointer"
							>
								<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
									<path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
								</svg>
							</button>
						{/if}

						<div
							bind:this={mediaStripEl}
							onscroll={updateCarouselArrows}
							class="media-strip flex gap-2.5 overflow-x-auto scroll-smooth snap-x snap-mandatory"
						>
							{#each game.trailers.slice(0, 1) as trailer (trailer.id)}
								<button
									type="button"
									onclick={() => selectTrailer(trailer)}
									class={[
										"group relative aspect-video shrink-0 w-[calc(50%-0.3125rem)] sm:w-[calc(25%-0.47rem)] snap-start overflow-hidden rounded-lg bg-neutral-900 cursor-pointer ring-1 transition-all",
										activeTrailer?.id === trailer.id
											? "ring-2 ring-(--primary) opacity-100"
											: "ring-(--line-divider) opacity-90 hover:opacity-100",
									]}
									aria-label={`Play trailer: ${trailer.name}`}
									title={trailer.name}
								>
									<img
										src={trailer.thumbnail}
										alt={trailer.name}
										loading="lazy"
										decoding="async"
										referrerpolicy="no-referrer"
										class="h-full w-full object-cover"
									/>
									<span class="absolute inset-0 bg-black/35 group-hover:bg-black/20 transition-colors flex items-center justify-center">
										<span class="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-black shadow-md transition-transform group-hover:scale-110">
											<svg class="h-3.5 w-3.5 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
												<path d="M8 5v14l11-7z" />
											</svg>
										</span>
									</span>
								</button>
							{/each}

							{#each game.screenshots as shot (shot)}
								<button
									type="button"
									onclick={() => selectScreenshot(shot)}
									class={[
										"group relative aspect-video shrink-0 w-[calc(50%-0.3125rem)] sm:w-[calc(25%-0.47rem)] snap-start overflow-hidden rounded-lg bg-neutral-900 cursor-pointer ring-1 transition-all",
										activeScreenshot === shot
											? "ring-2 ring-(--primary) opacity-100"
											: "ring-(--line-divider) opacity-85 hover:opacity-100",
									]}
									aria-label="Preview screenshot"
								>
									<img
										src={shot}
										alt=""
										loading="lazy"
										decoding="async"
										referrerpolicy="no-referrer"
										class="h-full w-full object-cover"
									/>
								</button>
							{/each}
						</div>

						{#if canScrollNext}
							<button
								type="button"
								onclick={() => slideMedia(1)}
								aria-label="Next media"
								class="absolute right-1.5 top-1/2 -translate-y-1/2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white shadow-md ring-1 ring-white/20 backdrop-blur-sm transition-all hover:bg-black/85 hover:scale-105 cursor-pointer"
							>
								<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
									<path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
								</svg>
							</button>
						{/if}
					</div>
				{/if}

				<!-- Action Footer: Store Price + SteamDB Links -->
				<div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-5 border-t border-(--line-divider)">
					<div class="flex flex-wrap items-baseline gap-2.5">
						{#if price}
							{#if price.isFree}
								<span class="text-lg font-bold text-sky-600 dark:text-sky-400">
									{i18n(I18nKey.gamesFree)}
								</span>
							{:else}
								<span class="text-xl font-bold tracking-tight text-black/90 dark:text-white/95 tabular-nums">
									{formatGamePrice(price.current, price.currency, i18n(I18nKey.gamesFree))}
								</span>
								{#if price.cut > 0}
									<span class="rounded-md bg-emerald-600 px-1.5 py-0.5 text-xs font-bold text-white tabular-nums">
										-{price.cut}%
									</span>
									<span class="text-sm text-black/40 dark:text-white/40 line-through tabular-nums">
										{formatGamePrice(price.regular, price.currency, i18n(I18nKey.gamesFree))}
									</span>
								{/if}
							{/if}
						{/if}
					</div>

					<div class="flex flex-wrap items-center gap-2">
						{#if game.storeUrl}
							<a
								href={game.storeUrl}
								target="_blank"
								rel="noopener noreferrer nofollow"
								class="inline-flex items-center justify-center rounded-xl bg-(--primary) px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
							>
								{game.steamAppId ? i18n(I18nKey.gamesOpenSteam) : "Official Site"}
							</a>
						{/if}
						{#if game.steamDbPriceUrl}
							<a
								href={game.steamDbPriceUrl}
								target="_blank"
								rel="noopener noreferrer nofollow"
								class="inline-flex items-center justify-center rounded-xl border border-(--line-divider) bg-(--btn-regular-bg) hover:bg-(--btn-regular-bg-hover) px-3.5 py-2 text-sm font-medium text-(--btn-content) transition-colors"
							>
								{i18n(I18nKey.gamesOpenSteamDbPrice)}
							</a>
						{/if}
						{#if game.steamDbChartsUrl}
							<a
								href={game.steamDbChartsUrl}
								target="_blank"
								rel="noopener noreferrer nofollow"
								class="inline-flex items-center justify-center rounded-xl border border-(--line-divider) bg-(--btn-regular-bg) hover:bg-(--btn-regular-bg-hover) px-3.5 py-2 text-sm font-medium text-(--btn-content) transition-colors"
							>
								{i18n(I18nKey.gamesOpenSteamDbCharts)}
							</a>
						{/if}
					</div>
				</div>
			</div>
		</div>
	</div>
{/if}

<style>
	.game-dossier {
		animation: dossierIn 0.2s cubic-bezier(0.16, 1, 0.3, 1);
		scrollbar-width: thin;
		scrollbar-color: rgba(128, 128, 128, 0.35) transparent;
	}
	.game-dossier::-webkit-scrollbar {
		width: 6px;
	}
	.game-dossier::-webkit-scrollbar-track {
		background: transparent;
	}
	.game-dossier::-webkit-scrollbar-thumb {
		background-color: rgba(128, 128, 128, 0.35);
		border-radius: 9999px;
	}
	.media-strip {
		scrollbar-width: none;
		-ms-overflow-style: none;
	}
	.media-strip::-webkit-scrollbar {
		display: none;
	}
	@keyframes dossierIn {
		from {
			opacity: 0;
			transform: translateY(10px) scale(0.985);
		}
		to {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.game-dossier {
			animation: none;
		}
	}
</style>
