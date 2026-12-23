<script lang="ts">
import I18nKey from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";
import type { GameItem } from "@/types/games";
import { formatPlaytime, getPlatformLabel } from "@/utils/games-utils";

interface Props {
	game: GameItem;
	onSelect: (game: GameItem) => void;
}

const { game, onSelect }: Props = $props();

let useFallback = $state(false);
let imageFailed = $state(false);

const activeSrc = $derived(
	imageFailed
		? ""
		: useFallback
			? game.fallbackCoverUrl || ""
			: game.coverUrl || game.fallbackCoverUrl || "",
);

const playtimeLabel = $derived(formatPlaytime(game.playtimeMinutes));
const platformLabel = $derived(getPlatformLabel(game.platform));

const statusLabel = $derived.by(() => {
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

function handleLoad(e: Event) {
	const img = e.currentTarget as HTMLImageElement;
	img.style.opacity = "1";
	img.parentElement
		?.querySelector(".lqip-placeholder")
		?.classList.add("loaded");
}

function handleError() {
	if (
		!useFallback &&
		game.fallbackCoverUrl &&
		game.coverUrl !== game.fallbackCoverUrl
	) {
		useFallback = true;
		return;
	}
	imageFailed = true;
}
</script>

<button
	type="button"
	onclick={() => onSelect(game)}
	class="group relative w-full text-left overflow-hidden rounded-xl transition-all duration-300 hover:shadow-lg hover:scale-[1.02] block cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--primary)"
>
	<div class="aspect-2/3 relative overflow-hidden bg-gray-200 dark:bg-gray-800">
		{#if activeSrc}
			<div
				class="lqip-placeholder absolute inset-0 pointer-events-none"
				style="background: var(--muted)"
				aria-hidden="true"
			></div>
			<img
				src={activeSrc}
				alt={game.title}
				class="w-full h-full object-cover pointer-events-none opacity-0 transition-all duration-500 ease-out group-hover:scale-105"
				loading="lazy"
				decoding="async"
				referrerpolicy="no-referrer"
				onload={handleLoad}
				onerror={handleError}
			/>
		{:else}
			<div class="w-full h-full bg-gray-200 dark:bg-gray-800 flex items-center justify-center p-4 text-center">
				<span class="text-gray-400 dark:text-gray-500 text-sm font-bold line-clamp-3">
					{game.title}
				</span>
			</div>
		{/if}

		<!-- Top-left: Favorite pin badge -->
		{#if game.pinned}
			<div
				class="absolute top-2 left-2 px-2 py-1 rounded-full text-xs text-rose-400 bg-black/55 backdrop-blur-sm flex items-center justify-center"
				title="Favorite"
			>
				&#10084;
			</div>
		{/if}

		<!-- Top-right: Rating or Playtime -->
		{#if game.rating > 0}
			<div class="absolute top-2 right-2 px-2 py-1 rounded-full text-xs text-white font-medium bg-black/55 backdrop-blur-sm flex items-center gap-1">
				<span class="text-yellow-400">&#11088;</span>
				{game.rating.toFixed(1)}
			</div>
		{:else if playtimeLabel}
			<div class="absolute top-2 right-2 px-2 py-1 rounded-full text-xs text-white font-medium bg-black/55 backdrop-blur-sm">
				{playtimeLabel}
			</div>
		{/if}

		<!-- Gradient overlay & favorite card footer (no prices on outer UI) -->
		<div class="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent"></div>
		<div class="absolute bottom-0 left-0 right-0 p-3">
			<h3 class="font-bold text-sm text-white line-clamp-2 drop-shadow-lg leading-snug">
				{game.title}
			</h3>

			<div class="mt-1 flex items-center justify-between gap-2 text-[11px] text-white/75">
				<span class="truncate">
					{platformLabel} · {statusLabel}
				</span>
				{#if playtimeLabel && game.rating > 0}
					<span class="shrink-0">{playtimeLabel}</span>
				{/if}
			</div>
		</div>
	</div>
</button>
