<script lang="ts">
import ClientPagination from "@/components/common/ClientPagination.svelte";
import TabNav from "@/components/common/TabNav.svelte";
import type { TmdbCategory } from "@/utils/tmdb-utils";
import TmdbCard from "./TmdbCard.svelte";

interface Props {
	categories: TmdbCategory[];
	itemsPerPage?: number;
}

const { categories, itemsPerPage = 24 }: Props = $props();

let activeCategory = $state("");
let currentPage = $state(1);

$effect(() => {
	if (!categories.some((c) => c.id === activeCategory)) {
		activeCategory = categories[0]?.id ?? "";
	}
});

const current = $derived(categories.find((c) => c.id === activeCategory));
const pagedItems = $derived(
	(current?.items ?? []).slice(
		(currentPage - 1) * itemsPerPage,
		currentPage * itemsPerPage,
	),
);

function handleCategoryChange(id: string) {
	activeCategory = id;
	currentPage = 1;
}

function goToPage(page: number) {
	const total = Math.max(
		1,
		Math.ceil((current?.items.length ?? 0) / itemsPerPage),
	);
	if (page >= 1 && page <= total) currentPage = page;
}
</script>

{#if categories.length > 0}
  <TabNav tabs={categories} activeTab={activeCategory} onTabChange={handleCategoryChange} />

  <div class="media-section">
    <div class="media-grid grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
      {#each pagedItems as movie (movie.id)}
        <div class="media-item">
          <TmdbCard {movie} />
        </div>
      {/each}
    </div>

    <ClientPagination
      totalItems={current?.items.length ?? 0}
      itemsPerPage={itemsPerPage}
      currentPage={currentPage}
      onPageChange={goToPage}
    />
  </div>
{/if}
