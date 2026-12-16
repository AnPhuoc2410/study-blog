import type { MarkdownHeading } from "astro";
import GithubSlugger from "github-slugger";
import { Marked, type Tokens } from "marked";
import sanitizeHtml from "sanitize-html";
import { siteConfig } from "@/config";
import type {
	GithubProjectRepo,
	ProjectLink,
	UnifiedProjectItem,
} from "@/types/github-projects";
import { getSortedProjects } from "@/utils/content-utils";
import { getFileDirFromPath, removeFileExtension } from "@/utils/url-utils";

interface GraphqlRepoNode {
	name: string;
	nameWithOwner: string;
	description: string | null;
	url: string;
	homepageUrl: string | null;
	openGraphImageUrl: string;
	usesCustomOpenGraphImage: boolean;
	isArchived: boolean;
	isFork: boolean;
	stargazerCount: number;
	forkCount: number;
	pushedAt: string;
	createdAt: string;
	defaultBranchRef: {
		name: string;
	} | null;
	primaryLanguage: {
		name: string;
		color: string | null;
	} | null;
	repositoryTopics: {
		nodes: Array<{
			topic: {
				name: string;
			};
		} | null>;
	};
	readmeUpper: {
		text?: string;
	} | null;
	readmeLower: {
		text?: string;
	} | null;
}

interface GraphqlProjectsResponse {
	data?: {
		user?: {
			pinnedItems?: {
				nodes?: Array<GraphqlRepoNode | null>;
			};
			repositories?: {
				nodes?: Array<GraphqlRepoNode | null>;
			};
		} | null;
	};
	errors?: Array<{ message?: string }>;
}

interface CacheEntry {
	expiresAt: number;
	promise: Promise<GithubProjectRepo[]>;
}

const GITHUB_PROJECTS_QUERY = `
	fragment RepoFields on Repository {
		name
		nameWithOwner
		description
		url
		homepageUrl
		openGraphImageUrl
		usesCustomOpenGraphImage
		isArchived
		isFork
		stargazerCount
		forkCount
		pushedAt
		createdAt
		defaultBranchRef {
			name
		}
		primaryLanguage {
			name
			color
		}
		repositoryTopics(first: 8) {
			nodes {
				topic {
					name
				}
			}
		}
		readmeUpper: object(expression: "HEAD:README.md") {
			... on Blob {
				text
			}
		}
		readmeLower: object(expression: "HEAD:readme.md") {
			... on Blob {
				text
			}
		}
	}

	query UserProjects($login: String!, $repoLimit: Int!, $isFork: Boolean) {
		user(login: $login) {
			pinnedItems(first: 6, types: REPOSITORY) {
				nodes {
					... on Repository {
						...RepoFields
					}
				}
			}
			repositories(
				first: $repoLimit
				ownerAffiliations: OWNER
				privacy: PUBLIC
				isFork: $isFork
				orderBy: { field: PUSHED_AT, direction: DESC }
			) {
				nodes {
					...RepoFields
				}
			}
		}
	}
`;

const DEV_CACHE_TTL_MS = 60_000;
const githubProjectsCache = new Map<string, CacheEntry>();
let warnedMissingToken = false;

function toSlug(name: string): string {
	const cleaned = name
		.toLowerCase()
		.replace(/[^a-z0-9._-]+/g, "-")
		.replace(/^-+|-+$/g, "");
	return cleaned || "project";
}

function normalizeHttpUrl(raw: string | null | undefined): string | null {
	if (!raw) return null;
	const trimmed = raw.trim();
	if (!trimmed) return null;
	try {
		const parsed = new URL(trimmed);
		if (parsed.protocol === "http:" || parsed.protocol === "https:") {
			return parsed.toString();
		}
	} catch {
		return null;
	}
	return null;
}

function normalizeGraphqlNode(
	node: GraphqlRepoNode,
	isPinned: boolean,
): GithubProjectRepo {
	const topics = (node.repositoryTopics?.nodes || [])
		.map((item) => item?.topic?.name?.trim())
		.filter((name): name is string => Boolean(name));

	const readmeText =
		typeof node.readmeUpper?.text === "string"
			? node.readmeUpper.text
			: typeof node.readmeLower?.text === "string"
				? node.readmeLower.text
				: null;

	return {
		slug: toSlug(node.name),
		name: node.name,
		nameWithOwner: node.nameWithOwner,
		description: (node.description || "").trim(),
		url: node.url,
		homepageUrl: normalizeHttpUrl(node.homepageUrl),
		openGraphImageUrl: node.openGraphImageUrl || "",
		usesCustomOpenGraphImage: Boolean(node.usesCustomOpenGraphImage),
		isArchived: Boolean(node.isArchived),
		isFork: Boolean(node.isFork),
		isPinned,
		stargazerCount: node.stargazerCount ?? 0,
		forkCount: node.forkCount ?? 0,
		primaryLanguage: node.primaryLanguage
			? {
					name: node.primaryLanguage.name,
					color: node.primaryLanguage.color ?? null,
				}
			: null,
		topics,
		pushedAt: node.pushedAt,
		createdAt: node.createdAt,
		defaultBranch: node.defaultBranchRef?.name || "main",
		readmeMarkdown: readmeText,
	};
}

async function requestGithubProjects(options: {
	apiUrl: string;
	username: string;
	maxRepos: number;
	exclude: string[];
	includeForks: boolean;
	token: string;
}): Promise<GithubProjectRepo[]> {
	const { apiUrl, username, maxRepos, exclude, includeForks, token } = options;
	const excludeSet = new Set(exclude.map((item) => item.trim().toLowerCase()));
	const repoLimit = Math.min(Math.max(maxRepos * 2, 20), 50);

	try {
		const response = await fetch(apiUrl, {
			method: "POST",
			headers: {
				Authorization: `Bearer ${token}`,
				"Content-Type": "application/json",
				Accept: "application/json",
				"User-Agent": "study-blog-astro",
			},
			body: JSON.stringify({
				query: GITHUB_PROJECTS_QUERY,
				variables: {
					login: username,
					repoLimit,
					isFork: includeForks ? null : false,
				},
			}),
			signal: AbortSignal.timeout(15_000),
		});

		if (!response.ok) {
			console.error(
				`[GitHub Projects] GraphQL API returned HTTP ${response.status} ${response.statusText}`,
			);
			return [];
		}

		const payload = (await response.json()) as GraphqlProjectsResponse;
		if (payload.errors && payload.errors.length > 0) {
			console.error(
				"[GitHub Projects] GraphQL errors:",
				payload.errors.map((e) => e.message || "Unknown error").join("; "),
			);
			if (!payload.data?.user) {
				return [];
			}
		}

		const user = payload.data?.user;
		if (!user) {
			console.warn(`[GitHub Projects] User "${username}" not found.`);
			return [];
		}

		const seen = new Set<string>();
		const results: GithubProjectRepo[] = [];

		const isExcluded = (node: GraphqlRepoNode): boolean => {
			const nameKey = node.name.toLowerCase();
			const fullKey = node.nameWithOwner.toLowerCase();
			if (excludeSet.has(nameKey) || excludeSet.has(fullKey)) return true;
			if (!includeForks && node.isFork) return true;
			return false;
		};

		for (const node of user.pinnedItems?.nodes || []) {
			if (!node?.name || isExcluded(node)) continue;
			const key = node.name.toLowerCase();
			if (seen.has(key)) continue;
			seen.add(key);
			results.push(normalizeGraphqlNode(node, true));
		}

		for (const node of user.repositories?.nodes || []) {
			if (!node?.name || isExcluded(node)) continue;
			const key = node.name.toLowerCase();
			if (seen.has(key)) continue;
			seen.add(key);
			results.push(normalizeGraphqlNode(node, false));
		}

		return results.slice(0, maxRepos);
	} catch (error) {
		console.error("[GitHub Projects] Failed to fetch repositories:", error);
		return [];
	}
}

/**
 * Fetch personal repositories from GitHub GraphQL API.
 * Shares a single request across `projects/index.astro` and `projects/[slug].astro`.
 */
export async function fetchGithubProjects(): Promise<GithubProjectRepo[]> {
	const cfg = siteConfig.projectsGithub;
	if (!cfg?.enabled || !cfg.username?.trim()) {
		return [];
	}

	const token =
		(import.meta.env.GITHUB_TOKEN as string | undefined)?.trim() ||
		process.env.GITHUB_TOKEN?.trim() ||
		"";
	if (!token) {
		if (!warnedMissingToken) {
			warnedMissingToken = true;
			console.warn(
				"[GitHub Projects] GITHUB_TOKEN chưa được cấu hình; chỉ hiển thị các project Markdown cục bộ.",
			);
		}
		return [];
	}

	const apiUrl = cfg.apiUrl || "https://api.github.com/graphql";
	const username = cfg.username.trim();
	const maxRepos = cfg.maxRepos ?? 12;
	const exclude = cfg.exclude ?? [];
	const includeForks = cfg.includeForks ?? false;
	const cacheKey = `${apiUrl}|${username}|${maxRepos}|${includeForks}|${exclude.join(",")}`;

	const now = Date.now();
	const cached = githubProjectsCache.get(cacheKey);
	if (cached && (!import.meta.env.DEV || cached.expiresAt > now)) {
		return cached.promise;
	}

	const promise = requestGithubProjects({
		apiUrl,
		username,
		maxRepos,
		exclude,
		includeForks,
		token,
	});
	githubProjectsCache.set(cacheKey, {
		expiresAt: import.meta.env.DEV
			? now + DEV_CACHE_TTL_MS
			: Number.POSITIVE_INFINITY,
		promise,
	});

	return promise;
}

function resolveGithubRelativeUrl(
	rawUrl: string,
	repoFullName: string,
	branch: string,
	kind: "raw" | "blob",
): string {
	const trimmed = rawUrl.trim();
	if (!trimmed) return "";
	if (trimmed.startsWith("#")) return trimmed;

	const lower = trimmed.toLowerCase();
	if (
		lower.startsWith("javascript:") ||
		lower.startsWith("vbscript:") ||
		lower.startsWith("data:")
	) {
		return "";
	}

	if (
		lower.startsWith("http://") ||
		lower.startsWith("https://") ||
		lower.startsWith("mailto:") ||
		lower.startsWith("tel:")
	) {
		return trimmed;
	}

	if (trimmed.startsWith("//")) {
		return `https:${trimmed}`;
	}

	const cleanPath = trimmed.replace(/^(?:\.\/|\/)+/, "");
	if (!cleanPath) return "";

	if (kind === "raw") {
		return `https://raw.githubusercontent.com/${repoFullName}/${branch}/${cleanPath}`;
	}
	return `https://github.com/${repoFullName}/blob/${branch}/${cleanPath}`;
}

function escapeHtmlAttr(value: string): string {
	return value
		.replace(/&/g, "&amp;")
		.replace(/"/g, "&quot;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;");
}

function rewriteSrcset(
	srcset: string,
	repoFullName: string,
	branch: string,
): string {
	return srcset
		.split(",")
		.map((part) => {
			const trimmed = part.trim();
			if (!trimmed) return "";
			const [urlPart, ...descriptors] = trimmed.split(/\s+/);
			const resolved = resolveGithubRelativeUrl(
				urlPart,
				repoFullName,
				branch,
				"raw",
			);
			if (!resolved) return "";
			return descriptors.length > 0
				? `${resolved} ${descriptors.join(" ")}`
				: resolved;
		})
		.filter(Boolean)
		.join(", ");
}

const README_ALLOWED_TAGS: string[] = [
	"h1",
	"h2",
	"h3",
	"h4",
	"h5",
	"h6",
	"p",
	"br",
	"hr",
	"blockquote",
	"pre",
	"code",
	"ul",
	"ol",
	"li",
	"dl",
	"dt",
	"dd",
	"table",
	"thead",
	"tbody",
	"tfoot",
	"tr",
	"th",
	"td",
	"caption",
	"a",
	"img",
	"picture",
	"source",
	"strong",
	"b",
	"em",
	"i",
	"u",
	"s",
	"del",
	"ins",
	"sup",
	"sub",
	"kbd",
	"mark",
	"abbr",
	"details",
	"summary",
	"div",
	"span",
	"figure",
	"figcaption",
	"input",
];

const README_ALLOWED_ATTRIBUTES: Record<string, string[]> = {
	a: ["href", "target", "rel", "title"],
	img: ["src", "alt", "title", "width", "height", "loading", "decoding"],
	source: ["srcset", "media", "type"],
	code: ["class"],
	pre: ["class"],
	div: ["class", "align"],
	span: ["class"],
	h1: ["id"],
	h2: ["id"],
	h3: ["id"],
	h4: ["id"],
	h5: ["id"],
	h6: ["id"],
	th: ["align", "colspan", "rowspan", "scope"],
	td: ["align", "colspan", "rowspan"],
	details: ["open"],
	input: ["type", "checked", "disabled"],
};

/**
 * Render and sanitize a GitHub repository README into safe HTML and heading metadata.
 */
export function renderGithubReadme(
	markdown: string,
	repoFullName: string,
	defaultBranch: string,
): { html: string; headings: MarkdownHeading[] } {
	const headings: MarkdownHeading[] = [];
	const slugger = new GithubSlugger();
	const branch = defaultBranch || "main";

	const readmeMarked = new Marked({ gfm: true, breaks: false });
	readmeMarked.use({
		renderer: {
			heading({ tokens, depth }: Tokens.Heading): string {
				const innerHtml = this.parser.parseInline(tokens);
				const plainText = innerHtml.replace(/<[^>]+>/g, "").trim();
				const slug = slugger.slug(
					plainText || `section-${headings.length + 1}`,
				);
				headings.push({ depth, slug, text: plainText });
				return `<h${depth} id="${escapeHtmlAttr(slug)}">${innerHtml}</h${depth}>\n`;
			},
			link({ href, title, tokens }: Tokens.Link): string {
				const text = this.parser.parseInline(tokens);
				const resolved = resolveGithubRelativeUrl(
					href || "",
					repoFullName,
					branch,
					"blob",
				);
				if (!resolved) return text;
				const titleAttr = title ? ` title="${escapeHtmlAttr(title)}"` : "";
				const isExternal = /^https?:\/\//i.test(resolved);
				const relAttrs = isExternal
					? ' target="_blank" rel="noopener noreferrer"'
					: "";
				return `<a href="${escapeHtmlAttr(resolved)}"${titleAttr}${relAttrs}>${text}</a>`;
			},
			image({ href, title, text }: Tokens.Image): string {
				const resolved = resolveGithubRelativeUrl(
					href || "",
					repoFullName,
					branch,
					"raw",
				);
				if (!resolved) return "";
				const altAttr = escapeHtmlAttr(text || "");
				const titleAttr = title ? ` title="${escapeHtmlAttr(title)}"` : "";
				return `<img src="${escapeHtmlAttr(resolved)}" alt="${altAttr}"${titleAttr} loading="lazy" decoding="async">`;
			},
		},
	});

	const rawHtml = readmeMarked.parse(markdown) as string;
	const cleanHtml = sanitizeHtml(rawHtml, {
		allowedTags: README_ALLOWED_TAGS,
		allowedAttributes: README_ALLOWED_ATTRIBUTES,
		allowedSchemes: ["http", "https", "mailto"],
		allowProtocolRelative: false,
		exclusiveFilter(frame) {
			if (frame.tag === "input" && frame.attribs.type !== "checkbox") {
				return true;
			}
			return false;
		},
		transformTags: {
			a: (_tagName, attribs) => {
				const resolved = resolveGithubRelativeUrl(
					attribs.href || "",
					repoFullName,
					branch,
					"blob",
				);
				const nextAttribs: Record<string, string> = {};
				if (attribs.title) nextAttribs.title = attribs.title;
				if (resolved) {
					nextAttribs.href = resolved;
					if (/^https?:\/\//i.test(resolved)) {
						nextAttribs.target = "_blank";
						nextAttribs.rel = "noopener noreferrer";
					}
				}
				return { tagName: "a", attribs: nextAttribs };
			},
			img: (_tagName, attribs) => {
				const resolved = resolveGithubRelativeUrl(
					attribs.src || "",
					repoFullName,
					branch,
					"raw",
				);
				const nextAttribs: Record<string, string> = {
					src: resolved,
					alt: attribs.alt ?? "",
					loading: "lazy",
					decoding: "async",
				};
				if (attribs.title) nextAttribs.title = attribs.title;
				if (attribs.width) nextAttribs.width = attribs.width;
				if (attribs.height) nextAttribs.height = attribs.height;
				return { tagName: "img", attribs: nextAttribs };
			},
			source: (_tagName, attribs) => {
				const nextAttribs: Record<string, string> = {};
				if (attribs.srcset) {
					const rewritten = rewriteSrcset(attribs.srcset, repoFullName, branch);
					if (rewritten) nextAttribs.srcset = rewritten;
				}
				if (attribs.media) nextAttribs.media = attribs.media;
				if (attribs.type) nextAttribs.type = attribs.type;
				return { tagName: "source", attribs: nextAttribs };
			},
			input: (_tagName, attribs) => {
				const nextAttribs: Record<string, string> = {
					type: "checkbox",
					disabled: "",
				};
				if (attribs.checked !== undefined) {
					nextAttribs.checked = "";
				}
				return { tagName: "input", attribs: nextAttribs };
			},
		},
	});

	return { html: cleanHtml, headings };
}

function extractGithubRepoFromUrl(rawUrl: string): string | null {
	try {
		const parsed = new URL(rawUrl);
		if (parsed.hostname.toLowerCase() !== "github.com") return null;
		const segments = parsed.pathname.split("/").filter(Boolean);
		if (segments.length < 2) return null;
		const repo = segments[1].replace(/\.git$/i, "");
		return `${segments[0]}/${repo}`.toLowerCase();
	} catch {
		return null;
	}
}

function mapGithubStatus(repo: GithubProjectRepo): string {
	if (repo.isArchived) return "archived";
	const topicSet = new Set(repo.topics.map((t) => t.toLowerCase()));
	if (topicSet.has("planning") || topicSet.has("planned")) {
		return "planning";
	}
	if (
		topicSet.has("wip") ||
		topicSet.has("developing") ||
		topicSet.has("in-progress")
	) {
		return "developing";
	}
	return "published";
}

function deduplicateTags(items: string[]): string[] {
	const seen = new Set<string>();
	const result: string[] = [];
	for (const item of items) {
		const trimmed = item.trim();
		if (!trimmed) continue;
		const key = trimmed.toLowerCase();
		if (seen.has(key)) continue;
		seen.add(key);
		result.push(trimmed);
	}
	return result;
}

function buildGithubLinks(repo: GithubProjectRepo): ProjectLink[] {
	const links: ProjectLink[] = [
		{
			label: "GitHub",
			icon: "fa7-brands:github",
			value: repo.url,
		},
	];
	if (repo.homepageUrl) {
		links.push({
			label: "Demo",
			icon: "material-symbols:open-in-new-rounded",
			value: repo.homepageUrl,
		});
	}
	return links;
}

/**
 * Load and merge local Markdown projects with GitHub GraphQL repositories.
 */
export async function getUnifiedProjects(): Promise<UnifiedProjectItem[]> {
	const [mdEntries, githubRepos] = await Promise.all([
		getSortedProjects(),
		fetchGithubProjects(),
	]);

	const repoBySlug = new Map<string, GithubProjectRepo>();
	const repoByFullName = new Map<string, GithubProjectRepo>();
	for (const repo of githubRepos) {
		repoBySlug.set(repo.name.toLowerCase(), repo);
		repoByFullName.set(repo.nameWithOwner.toLowerCase(), repo);
	}

	const matchedRepoFullNames = new Set<string>();
	const usedIds = new Set<string>();
	const unified: UnifiedProjectItem[] = [];

	for (const entry of mdEntries) {
		const id = removeFileExtension(entry.id);
		usedIds.add(id.toLowerCase());

		let matchedRepo: GithubProjectRepo | undefined = repoBySlug.get(
			id.toLowerCase(),
		);
		if (!matchedRepo) {
			for (const linkItem of entry.data.link || []) {
				const fullName = extractGithubRepoFromUrl(linkItem.value);
				if (fullName && repoByFullName.has(fullName)) {
					matchedRepo = repoByFullName.get(fullName);
					break;
				}
			}
		}

		if (matchedRepo) {
			matchedRepoFullNames.add(matchedRepo.nameWithOwner.toLowerCase());
			const fallbackTags = deduplicateTags([
				...(matchedRepo.primaryLanguage
					? [matchedRepo.primaryLanguage.name]
					: []),
				...matchedRepo.topics,
			]);
			unified.push({
				id,
				source: "hybrid",
				title: entry.data.title,
				description: entry.data.description,
				image: entry.data.image,
				basePath: getFileDirFromPath(entry.filePath || ""),
				tags: entry.data.tags.length > 0 ? entry.data.tags : fallbackTags,
				published: entry.data.published,
				link: entry.data.link,
				status: entry.data.status,
				lang: entry.data.lang,
				order: entry.data.order,
				markdownEntry: entry,
				github: {
					stars: matchedRepo.stargazerCount,
					forks: matchedRepo.forkCount,
					language: matchedRepo.primaryLanguage?.name ?? null,
					languageColor: matchedRepo.primaryLanguage?.color ?? null,
					pinned: matchedRepo.isPinned,
					repoFullName: matchedRepo.nameWithOwner,
					defaultBranch: matchedRepo.defaultBranch,
				},
			});
		} else {
			unified.push({
				id,
				source: "markdown",
				title: entry.data.title,
				description: entry.data.description,
				image: entry.data.image,
				basePath: getFileDirFromPath(entry.filePath || ""),
				tags: entry.data.tags,
				published: entry.data.published,
				link: entry.data.link,
				status: entry.data.status,
				lang: entry.data.lang,
				order: entry.data.order,
				markdownEntry: entry,
			});
		}
	}

	for (const repo of githubRepos) {
		if (matchedRepoFullNames.has(repo.nameWithOwner.toLowerCase())) {
			continue;
		}

		let id = repo.slug;
		if (usedIds.has(id.toLowerCase())) {
			id = `${id}-gh`;
		}
		usedIds.add(id.toLowerCase());

		const renderedReadme = repo.readmeMarkdown
			? renderGithubReadme(
					repo.readmeMarkdown,
					repo.nameWithOwner,
					repo.defaultBranch,
				)
			: null;

		unified.push({
			id,
			source: "github",
			title: repo.name,
			description: repo.description,
			image: repo.openGraphImageUrl,
			basePath: "/",
			tags: deduplicateTags([
				...(repo.primaryLanguage ? [repo.primaryLanguage.name] : []),
				...repo.topics,
			]),
			published: new Date(repo.pushedAt || repo.createdAt),
			link: buildGithubLinks(repo),
			status: mapGithubStatus(repo),
			lang: "",
			github: {
				stars: repo.stargazerCount,
				forks: repo.forkCount,
				language: repo.primaryLanguage?.name ?? null,
				languageColor: repo.primaryLanguage?.color ?? null,
				pinned: repo.isPinned,
				repoFullName: repo.nameWithOwner,
				defaultBranch: repo.defaultBranch,
			},
			readmeHtml: renderedReadme?.html,
			readmeHeadings: renderedReadme?.headings ?? [],
		});
	}

	return unified.sort((a, b) => {
		const ao = a.order;
		const bo = b.order;
		if (ao !== undefined && bo !== undefined) {
			if (ao !== bo) return bo - ao;
		} else if (ao === undefined && bo !== undefined) {
			return 1;
		} else if (ao !== undefined && bo === undefined) {
			return -1;
		}

		const ap = a.github?.pinned ? 1 : 0;
		const bp = b.github?.pinned ? 1 : 0;
		if (ap !== bp) return bp - ap;

		if (ap === 1 && bp === 1) {
			const starDiff = (b.github?.stars ?? 0) - (a.github?.stars ?? 0);
			if (starDiff !== 0) return starDiff;
		}

		return (
			b.published.getTime() - a.published.getTime() ||
			a.title.localeCompare(b.title)
		);
	});
}
