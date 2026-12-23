import type { GamesConfig } from "@/types/games";

/**
 * Games page configuration (/games/)
 *
 * Zero API keys required:
 * - Steam AppIDs automatically fetch vertical covers, synopsis, genres,
 *   developers, release date, Metacritic score, screenshots, and VN prices
 *   from the public Steam Storefront API at build time.
 * - You can also add non-Steam games (Epic, GOG, Switch, PS5...) manually.
 * - Optional fields per game: `status` ("playing" | "completed" | "owned" |
 *   "wishlist" | "dropped"), `rating` (0-10), `note`, `playtimeHours`, `pinned`.
 */
export const gamesConfig: GamesConfig = {
	// Include free-to-play games
	includeFreeGames: true,

	// Your games list
	manualGames: [
		{
			id: "steam-433340",
			steamAppId: 433340,
			title: "Slime Rancher",
			platform: "steam",
			status: "owned",
		},
		{
			id: "steam-1426210",
			steamAppId: 1426210,
			title: "It Takes Two",
			platform: "steam",
			status: "owned",
		},
		{
			id: "steam-550",
			steamAppId: 550,
			title: "Left 4 Dead 2",
			platform: "steam",
			status: "owned",
		},
		{
			id: "steam-1623730",
			steamAppId: 1623730,
			title: "Palworld",
			platform: "steam",
			status: "owned",
		},
		{
			id: "steam-526870",
			steamAppId: 526870,
			title: "Satisfactory",
			platform: "steam",
			status: "owned",
		},
		{
			id: "steam-264710",
			steamAppId: 264710,
			title: "Subnautica",
			platform: "steam",
			status: "owned",
		},
		{
			id: "steam-848450",
			steamAppId: 848450,
			title: "Subnautica: Below Zero",
			platform: "steam",
			status: "owned",
		},
		{
			id: "steam-1962700",
			steamAppId: 1962700,
			title: "Subnautica 2",
			platform: "steam",
			status: "wishlist",
		},
		{
			id: "steam-2996040",
			steamAppId: 2996040,
			title: "Teenage Mutant Ninja Turtles: Splintered Fate",
			platform: "steam",
			status: "owned",
		},
		{
			id: "steam-1449850",
			steamAppId: 1449850,
			title: "Yu-Gi-Oh! Master Duel",
			platform: "steam",
			status: "owned",
		},
		{
			id: "steam-601510",
			steamAppId: 601510,
			title: "Yu-Gi-Oh! Duel Links",
			platform: "steam",
			status: "owned",
		},
		{
			id: "steam-17480",
			steamAppId: 17480,
			title: "Command & Conquer™ Red Alert™ 3",
			platform: "steam",
			status: "owned",
		},
		{
			id: "steam-694500",
			steamAppId: 694500,
			title: "Army Men RTS",
			platform: "steam",
			status: "owned",
		},
		{
			id: "steam-1274570",
			steamAppId: 1274570,
			title: "DEVOUR",
			platform: "steam",
			status: "owned",
		},
		{
			id: "steam-239140",
			steamAppId: 239140,
			title: "Dying Light",
			platform: "steam",
			status: "owned",
		},
		{
			id: "steam-242760",
			steamAppId: 242760,
			title: "The Forest",
			platform: "steam",
			status: "owned",
		},
		{
			id: "steam-249130",
			steamAppId: 249130,
			title: "LEGO® MARVEL Super Heroes",
			platform: "steam",
			status: "owned",
		},
		{
			id: "steam-1475810",
			steamAppId: 1475810,
			title: "Ghostwire: Tokyo",
			platform: "steam",
			status: "owned",
		},
		{
			id: "steam-1812090",
			steamAppId: 1812090,
			title: "Escape Academy",
			platform: "steam",
			status: "owned",
		},
		{
			id: "steam-690640",
			steamAppId: 690640,
			title: "Trine 4: The Nightmare Prince",
			platform: "steam",
			status: "owned",
		},
	],
};
