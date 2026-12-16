import type { CollectionEntry } from "astro:content";
import type { MarkdownHeading } from "astro";

export interface ProjectLink {
	label: string;
	icon: string;
	value: string;
}

export interface GithubRepoStats {
	stars: number;
	forks: number;
	language: string | null;
	languageColor: string | null;
	pinned: boolean;
	repoFullName: string;
	defaultBranch: string;
}

export interface GithubProjectRepo {
	slug: string;
	name: string;
	nameWithOwner: string;
	description: string;
	url: string;
	homepageUrl: string | null;
	openGraphImageUrl: string;
	usesCustomOpenGraphImage: boolean;
	isArchived: boolean;
	isFork: boolean;
	isPinned: boolean;
	stargazerCount: number;
	forkCount: number;
	primaryLanguage: {
		name: string;
		color: string | null;
	} | null;
	topics: string[];
	pushedAt: string;
	createdAt: string;
	defaultBranch: string;
	readmeMarkdown: string | null;
}

export interface UnifiedProjectItem {
	id: string;
	source: "markdown" | "github" | "hybrid";
	title: string;
	description: string;
	image: string;
	basePath: string;
	tags: string[];
	published: Date;
	link: ProjectLink[];
	status: string;
	lang: string;
	order?: number;
	github?: GithubRepoStats;
	markdownEntry?: CollectionEntry<"projects">;
	readmeHtml?: string;
	readmeHeadings?: MarkdownHeading[];
}
