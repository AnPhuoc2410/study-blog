<script lang="ts">
import ClientPagination from "@/components/common/ClientPagination.svelte";
import TabNav from "@/components/common/TabNav.svelte";
import I18nKey from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";
import type { GameItem, GameTabId } from "@/types/games";
import { buildGameTabs } from "@/utils/games-utils";
import GameCard from "./GameCard.svelte";
import GameDetailModal from "./GameDetailModal.svelte";

interface Props {
	items: GameItem[];
	itemsPerPage?: number;
}

type SortKey = "rating" | "playtime" | "title";

const { items, itemsPerPage = 24 }: Props = $props();

let activeTab = $state<GameTabId>("all");
let searchQuery = $state("");
let sortBy = $state<SortKey>("rating");
let currentPage = $state(1);
let selectedGame = $state<GameItem | null>(null);

const tabs = $derived(
	buildGameTabs(items, {
		all: i18n(I18nKey.gamesTabAll),
		playing: i18n(I18nKey.gamesTabPlaying),
		owned: i18n(I18nKey.gamesTabOwned),
		wishlist: i18n(I18nKey.gamesTabWishlist),
	}),
);

const filteredItems = $derived.by(() => {
	const q = searchQuery.trim().toLowerCase();

	const byTab = items.filter((g) => {
		if (activeTab === "playing") return g.status === "playing";
		if (activeTab === "wishlist") return g.status === "wishlist";
		if (activeTab === "owned") {
			return (
				g.status === "owned" ||
				g.status === "playing" ||
				g.status === "completed" ||
				g.status === "dropped"
			);
		}
		return true;
	});

	const byQuery = q
		? byTab.filter(
				(g) =>
					g.title.toLowerCase().includes(q) ||
					g.platform.toLowerCase().includes(q) ||
					g.note.toLowerCase().includes(q),
			)
		: byTab;

	return [...byQuery].sort((a, b) => {
		if (sortBy === "title") {
			return a.title.localeCompare(b.title);
		}
		if (sortBy === "playtime") {
			return (
				b.playtimeMinutes - a.playtimeMinutes ||
				b.recentPlaytimeMinutes - a.recentPlaytimeMinutes ||
				b.rating - a.rating
			);
		}
		// Favorites / Rating first
		return (
			Number(b.pinned) - Number(a.pinned) ||
			b.rating - a.rating ||
			b.playtimeMinutes - a.playtimeMinutes
		);
	});
});

const pagedItems = $derived(
	filteredItems.slice(
		(currentPage - 1) * itemsPerPage,
		currentPage * itemsPerPage,
	),
);

function handleTabChange(id: string) {
	activeTab = id as GameTabId;
	currentPage = 1;
}

function goToPage(page: number) {
	const total = Math.max(1, Math.ceil(filteredItems.length / itemsPerPage));
	if (page >= 1 && page <= total) currentPage = page;
}
</script>

<TabNav {tabs} activeTab={activeTab} onTabChange={handleTabChange} />

<!-- Search & Sort Toolbar (clean favorite-grid layout) -->
<div class="flex flex-col sm:flex-row sm:items-center gap-2.5 mb-5">
	<div class="relative flex-1 min-w-0">
		<input
			type="search"
			bind:value={searchQuery}
			oninput={() => (currentPage = 1)}
			placeholder={i18n(I18nKey.gamesSearchPlaceholder)}
			class="w-full rounded-xl border border-(--line-divider) bg-(--btn-regular-bg)/50 px-3.5 py-2 text-sm text-black/85 dark:text-white/85 placeholder:text-black/40 dark:placeholder:text-white/40 focus:outline-none focus:border-(--primary)"
		/>
	</div>

	<div class="flex items-center gap-2 shrink-0">
		<select
			bind:value={sortBy}
			onchange={() => (currentPage = 1)}
			aria-label="Sort games"
			class="rounded-xl border border-(--line-divider) bg-(--btn-regular-bg) px-3 py-2 text-xs sm:text-sm font-medium text-(--btn-content) focus:outline-none focus:border-(--primary) cursor-pointer"
		>
			<option value="rating">{i18n(I18nKey.gamesSortRating)}</option>
			<option value="playtime">{i18n(I18nKey.gamesSortPlaytime)}</option>
			<option value="title">A – Z</option>
		</select>
	</div>
</div>

{#if filteredItems.length === 0}
	<div class="py-14 text-center text-sm text-black/55 dark:text-white/55">
		{i18n(I18nKey.gamesNoResults)}
	</div>
{:else}
	<div class="media-section">
		<div class="media-grid grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
			{#each pagedItems as game (game.id)}
				<div class="media-item">
					<GameCard {game} onSelect={(g) => (selectedGame = g)} />
				</div>
			{/each}
		</div>

		<ClientPagination
			totalItems={filteredItems.length}
			{itemsPerPage}
			{currentPage}
			onPageChange={goToPage}
		/>
	</div>
{/if}

<GameDetailModal game={selectedGame} onClose={() => (selectedGame = null)} />
