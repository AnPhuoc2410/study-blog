<script lang="ts">
import type { TmdbMovie } from "@/types/tmdb";
import { getFailedCovers, markCoverFailed } from "@/utils/failed-covers";

interface Props {
	movie: TmdbMovie;
}

const { movie }: Props = $props();

const FAILED_COVERS_KEY = "tmdb-failed-covers";

let src = $state("");

$effect(() => {
	src = movie.posterUrl ?? "";
	if (typeof window === "undefined" || !src) return;
	if (getFailedCovers(FAILED_COVERS_KEY).has(src)) src = "";
});

const altTitle = $derived(
	movie.originalTitle && movie.originalTitle !== movie.title
		? movie.originalTitle
		: "",
);

function handleLoad(e: Event) {
	const img = e.currentTarget as HTMLImageElement;
	img.style.opacity = "1";
	img.parentElement
		?.querySelector(".lqip-placeholder")
		?.classList.add("loaded");
}

function handleError(e: Event) {
	const img = e.currentTarget as HTMLImageElement;
	markCoverFailed(img.src, FAILED_COVERS_KEY);
	img.style.display = "none";
}
</script>

<a
  href={movie.url}
  target="_blank"
  rel="noopener noreferrer nofollow"
  class="group relative overflow-hidden rounded-xl transition-all duration-300 hover:shadow-lg hover:scale-[1.02] block"
>
  <div class="aspect-2/3 relative overflow-hidden">
    {#if src}
      <div class="lqip-placeholder absolute inset-0 pointer-events-none" style="background: var(--muted)" aria-hidden="true"></div>
      <img
        {src}
        alt={movie.title}
        class="w-full h-full object-cover pointer-events-none opacity-0 transition-all duration-500 ease-out group-hover:scale-105"
        loading="lazy"
        decoding="async"
        onload={handleLoad}
        onerror={handleError}
      />
    {:else}
      <div class="w-full h-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
        <div class="text-gray-400 dark:text-gray-500 text-4xl font-bold">TMDB</div>
      </div>
    {/if}

    {#if movie.rating > 0}
      <div class="absolute top-2 right-2 px-2 py-1 rounded-full text-xs text-white font-medium bg-black/50 backdrop-blur-sm flex items-center gap-1">
        <span class="text-yellow-400">&#11088;</span>
        {movie.rating.toFixed(1)}
      </div>
    {/if}

    <div class="absolute inset-0 bg-linear-to-t from-black/70 via-black/20 to-transparent"></div>
    <div class="absolute bottom-0 left-0 right-0 p-3">
      <h3 class="font-bold text-sm text-white line-clamp-2 drop-shadow-lg">{movie.title}</h3>
      {#if altTitle}
        <p class="text-xs text-white/60 mt-0.5 line-clamp-1">{altTitle}</p>
      {/if}
      {#if movie.year}
        <p class="text-xs text-white/70 mt-1">{movie.year}</p>
      {/if}
    </div>
  </div>
</a>
