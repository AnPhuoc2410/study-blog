# Repository Guidelines

## Project Structure & Module Organization

Firefly is an Astro 7 site with Svelte islands and TypeScript configuration. Main source code lives in `src/`: routes in `src/pages`, layouts in `src/layouts`, reusable UI in `src/components`, styles in `src/styles`, content in `src/content`, helpers in `src/utils`, and Markdown/HTML plugins in `src/plugins`. Site configuration is split across `src/config` with matching type definitions in `src/types`; prefer imports from `@/config` when available. Static files served directly belong in `public`, source-managed images in `src/assets`, docs in `docs` and `Firefly-Docs`, and automation in `scripts`.

## Build, Test, and Development Commands

Use `pnpm`; the `preinstall` script enforces it.

- `pnpm dev` or `pnpm start`: run the local Astro dev server.
- `pnpm check`: run Astro diagnostics.
- `pnpm type-check`: run TypeScript with `--noEmit`.
- `pnpm format`: format `src` with Biome.
- `pnpm lint`: run Biome checks and safe fixes on `src`.
- `pnpm build`: generate icons, LQIPs, the Astro build, font subsets, and Pagefind search output in `dist`.
- `pnpm preview`: preview the production build locally.
- `pnpm new-post`: scaffold a new content post.

## Coding Style & Naming Conventions

Biome is the formatter and linter. It uses tabs for indentation and double quotes for JavaScript/TypeScript strings. Keep Astro and Svelte components in `PascalCase` (`PostCard.astro`, `Search.svelte`), config modules in `camelCase` ending with `Config.ts`, and utilities in descriptive kebab case such as `date-utils.ts`. Keep `src/types` aligned with `src/config`. Avoid unrelated formatting churn.

## Testing Guidelines

There is no dedicated unit-test framework configured. Before submitting changes, run `pnpm check`, `pnpm type-check`, and `pnpm build` for rendering, content, or generated asset work. For visual or interactive changes, verify with `pnpm dev` or `pnpm preview` and include screenshots in the PR. Name future tests near the feature they cover, using the local file name as the stem.

## Commit & Pull Request Guidelines

Use Conventional Commits, matching the current history: `feat: ...`, `fix: ...`, and `chore: ...`. Keep commits and PRs focused on one concern. PRs should include a concise summary, linked issues when relevant, validation commands run, and screenshots for UI changes. Discuss major features or design changes in an issue or discussion before implementation.

## Security & Configuration Tips

Do not commit secrets, tokens, or service keys in config files. Keep deployment-specific settings in the target platform environment, and review generated files such as `dist`, `src/constants/lqips.json`, and `src/constants/icons.ts` before committing them.

## Agent Skill Routing & Default Workflows

Use the routing rules below so overlapping skills do not conflict and multi-skill workflows run automatically without the user naming every skill.

### Default Workflows (Auto-Applied)

- **Writing a new blog post** (e.g. "write a blog post about…", "viết bài blog về…"):
  1. **Research & Fact-Check:** When the topic needs current docs, specs, benchmarks, or context beyond the user's rough notes, use `deep-research` (parallel `research`/`browser` subagents combined with **Parallel MCP** `parallel_parallel-search`: `web_search`, `web_fetch`). For standalone deep-research reports that benefit from charts, cutaways, or illustrations, pair with `research-visuals`. Before finalizing, verify numbers, product specs, software versions, and technical claims with `fact-checker`.
  2. **Structure & Template:** Pick the matching blueprint from `.agents/skills/blog/templates/` (e.g. `tutorial.md`, `how-to-guide.md`, `comparison.md`, `product-review.md`, `listicle.md`, `case-study.md`, `pillar-page.md`, `thought-leadership.md`) and consult `.agents/skills/blog/references/content-rules.md` as guidance. Match existing Firefly post frontmatter in `src/content/posts/`. **Important:** `.agents/skills/blog` is installed standalone without sibling sub-skills (`blog-write`, etc.) or `claude-blog` Python scripts (`blog_preflight.py`, `blog_render.py`, `load_untrusted_root.py`), so use its `templates/` and `references/` directly and never fail or block on missing scripts/sub-skills.
  3. **Voice, Vietnamese Craft & Storytelling (required):**
     - Read `.agents/voice-profile.md` first and select **Mode A (Tech/Study)** or **Mode B (Gear/Personal Story)**.
     - Apply `vietnamese-tech-writing` for natural Vietnamese technical prose (no translationese) and `data-storytelling` when turning specs, benchmarks, or comparisons into an engaging narrative.
     - Run a final `humanizer` pass on the drafted prose to strip remaining AI tells, filler, and robotic phrasing while preserving facts, code blocks, links, and YAML frontmatter.
  4. **Visuals & Interactive Media (when helpful):**
     - Architecture, algorithm, workflow, or comparison diagrams → `diagram-design` (editorial HTML/SVG instead of generic Mermaid).
     - Study summary infographics → `baoyu-infographic` (use built-in `image-generator` to render if external CLI/API is not configured).
     - Cohesive cover / thumbnail matching Dracula Purple (`hue: 275`) → `baoyu-cover-image` + built-in `image-generator` when a new cover image is needed.
     - Interactive visualizers or widgets inside posts (e.g. DSA, System Design, React demos) → `svelte-core-bestpractices` (Svelte 5 island components).
  5. **SEO, AI Search & Schema Polish:** Apply lightweight on-page checks from `seo-audit` (title, meta description, H1→H2→H3 hierarchy, image alt text, internal links), extractable answer-first takeaways from `ai-seo`, and structured JSON-LD conventions from `schema` (`BlogPosting`, `Review`, `BreadcrumbList`, `Series`) when adding or auditing structured data.
- **Revising or polishing an existing post:**
  - Natural voice / remove AI phrasing → `.agents/voice-profile.md` + `vietnamese-tech-writing` + `humanizer`
  - Verify outdated specs, versions, or claims → **Parallel MCP** + `fact-checker`
  - Line-by-line documentation style audit (`file:line`) → `writing-guidelines`
  - Technical/on-page Google SEO diagnosis → `seo-audit`
  - AI search citation & extractability optimization (ChatGPT, Perplexity, AI Overviews) → `ai-seo`
  - Structured data / rich results (JSON-LD) → `schema`
- **Designing or improving blog UI:**
  1. Check `modern-web-guidance` first for modern HTML/CSS/client-side web APIs.
  2. Use `impeccable` as the **primary** skill for refining, auditing, and polishing existing Firefly blog UI (use `Read` mode for article/blog reading layouts; use sub-playbooks like `typeset`, `layout`, `polish`, `animate`, `critique`, `audit`). Use `gemini-frontend-design` for greenfield pages, interactive showcase demos, or full visual redesigns. Do not load `gemini-frontend-design` and `impeccable` in parallel on the same task unless explicitly requested. Use `svelte-core-bestpractices` when authoring or refactoring `.svelte` islands.
  3. Run `web-design-guidelines` after UI edits to audit accessibility, contrast, responsiveness, and interface polish.
  4. Verify rendered UI changes visually with `agent-browser` (or available browser tooling) against the local dev/preview server.

### Skill Responsibility Matrix (No Overlap)

| Skill / Asset | Primary Role | Do NOT Use For / Conflict Guard |
|---|---|---|
| `deep-research` + **Parallel MCP** | Parallel multi-agent web/docs research with primary-source verification and inline citations before drafting or for standalone reports. | Do not skip primary sources; defer final claim verification to `fact-checker`. |
| `research-visuals` | Companion to `deep-research` for subtractive HTML/SVG charts, hardware cutaways, editorial/science illustrations, and maps in research reports. | Keep tables native; skip on text-only asks; prefer `diagram-design` / `baoyu-infographic` / `baoyu-cover-image` for Dracula-Purple Firefly blog posts. |
| `fact-checker` | Verifying technical specs, benchmarks, versions, prices, and factual claims pre-publish. | Verification only; do not rewrite the author's personal voice or opinions. |
| `blog` | Source of 12 post structural templates (`templates/`) and editorial references (`references/`). | Do not invoke missing `/blog` sibling sub-skills or Python preflight/render scripts; defer SEO/AI-SEO/humanizing execution to the dedicated skills below. |
| `content-strategy` | Topic ideation, editorial calendars, topic clusters, deciding what to write next. | Do not use for drafting full articles or UI copy. |
| `.agents/voice-profile.md` | An Phước's personal voice rules (Mode A Tech/Study vs Mode B Gear/Story) and Firefly frontmatter conventions. | Always loaded for blog posts; takes precedence over generic tone defaults. |
| `vietnamese-tech-writing` | Natural Vietnamese technical writing (proper IT term retention, zero translationese). | Language/clarity craft for Vietnamese; defer English/general AI-tell scrubbing to `humanizer`. |
| `data-storytelling` | Turning benchmarks, spec tables, and comparisons into compelling narrative arcs. | Narrative framing for data/comparisons; do not fabricate data. |
| `humanizer` | Final prose editing pass to remove AI tells and robotic rhythm. | Do not use for structural SEO audits or altering code/frontmatter/facts. |
| `writing-guidelines` | Strict documentation/prose compliance review outputting `file:line` findings. | Do not use for drafting new blog posts or casual tone rewriting (use `humanizer`). |
| `copywriting` | Conversion & page copy (homepage, about page, hero headlines, CTAs, landing sections). | Do not use for long-form educational/review blog articles. |
| `doc-coauthoring` | Interactive multi-stage co-authoring for technical specs, RFCs, proposals, and decision docs. | Do not auto-trigger for normal blog posts unless the user explicitly asks to co-author step-by-step. |
| `seo-audit` | Traditional technical & on-page Google SEO (indexing, meta tags, headings, CWV, canonicals, internal links). | Defer AI citation / GEO / AEO to `ai-seo` and JSON-LD markup to `schema`. |
| `ai-seo` | AI search visibility & citations (Google AI Overviews, ChatGPT, Perplexity, GEO/AEO, `llms.txt`). | Defer traditional technical SEO audits to `seo-audit` and JSON-LD to `schema`. |
| `schema` | JSON-LD structured data (`BlogPosting`, `Article`, `Review`, `BreadcrumbList`, `FAQPage`) for rich snippets & CTR. | Structured data only; defer broader SEO audits to `seo-audit`. |
| `diagram-design` | Editorial HTML/SVG diagrams (54 visual types) embedded in posts or docs. | Do not use when a simple table, bullet list, or short paragraph is clearer. |
| `baoyu-infographic` | Visual summary infographics for study/comparison posts (pair with built-in `image-generator` when rendering). | Infographics only; use `diagram-design` for clean inline technical SVG diagrams. |
| `baoyu-cover-image` | Cohesive cover/thumbnail art direction & prompts matching blog branding (pair with built-in `image-generator`). | Cover/hero artwork only; do not use for technical diagrams. |
| `svelte-core-bestpractices` | Svelte 5 best practices for interactive blog demos and Firefly Svelte islands. | Svelte component code only; defer visual direction to `impeccable`. |
| `impeccable` | Primary UI/UX refinement, typography, layout, animation, critique, audit, and polish for existing Firefly blog UI (`Read` mode for articles). | Primary over `gemini-frontend-design` for incremental blog UI work so design directives do not collide. |
| `gemini-frontend-design` | Gemini-tuned frontend design direction for greenfield pages, interactive demos, or full redesigns (layout, typography discipline, anti-clutter, visual QA). | Do not load in parallel with `impeccable` on the same task; use `impeccable` for incremental refinement/audit of existing Firefly UI. |
| `web-design-guidelines` | Post-implementation UI code compliance audit (accessibility, UX, interface guidelines). | Audit/review only; use `impeccable` to plan and build visual changes. |
| `modern-web-guidance` | Up-to-date HTML/CSS/DOM/browser API best practices (global skill). | Standards reference only, not visual art direction. |
| `agent-browser` | Browser automation, visual QA, screenshots, and interactive testing of local/live pages. | Testing/verification only. |
| `find-skills` | Discovering and installing new agent skills from `skills.sh`. | Only when searching for new capabilities. |
| `improve-codebase-architecture` | Deep codebase refactoring audit (`disable-model-invocation: true`). | Manual invocation only. |
