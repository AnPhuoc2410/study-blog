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
  1. **Structure & Template:** Pick the matching blueprint from `.agents/skills/blog/templates/` (e.g. `tutorial.md`, `how-to-guide.md`, `comparison.md`, `product-review.md`, `listicle.md`, `case-study.md`, `pillar-page.md`, `thought-leadership.md`) and consult `.agents/skills/blog/references/content-rules.md` as guidance. Match existing Firefly post frontmatter in `src/content/posts/`. **Important:** `.agents/skills/blog` is installed standalone without sibling sub-skills (`blog-write`, etc.) or `claude-blog` Python scripts (`blog_preflight.py`, `blog_render.py`, `load_untrusted_root.py`), so use its `templates/` and `references/` directly and never fail or block on missing scripts/sub-skills.
  2. **Prose & Voice Pass (required):** Run a `humanizer` pass on the drafted prose to remove AI tells, filler, and robotic phrasing while preserving facts, code blocks, links, and YAML frontmatter.
  3. **Visuals (when helpful):** When explaining architectures, algorithms, workflows, data flows, or comparisons where a visual clarifies more than text, create an editorial SVG/HTML diagram with `diagram-design` instead of generic Mermaid.
  4. **On-Page & AI-Search Polish:** Apply lightweight on-page checks from `seo-audit` (title, meta description, H1→H2→H3 hierarchy, image alt text, internal links) and clear answer-first takeaways from `ai-seo`.
- **Revising or polishing an existing post:**
  - Natural voice / remove AI phrasing → `humanizer`
  - Line-by-line documentation style audit (`file:line`) → `writing-guidelines`
  - Technical/on-page Google SEO diagnosis → `seo-audit`
  - AI search citation & extractability optimization (ChatGPT, Perplexity, AI Overviews) → `ai-seo`
- **Designing or improving blog UI:**
  1. Check `modern-web-guidance` first for modern HTML/CSS/client-side web APIs.
  2. Use `impeccable` as the **primary** UI design and polish skill (use `Read` mode for article/blog reading layouts; use sub-playbooks like `typeset`, `layout`, `polish`, `animate`, `critique`, `audit`). Do not load `frontend-design` in parallel with `impeccable` for the same task unless the user explicitly requests `frontend-design`.
  3. Run `web-design-guidelines` after UI edits to audit accessibility, contrast, responsiveness, and interface polish.
  4. Verify rendered UI changes visually with `agent-browser` (or available browser tooling) against the local dev/preview server.

### Skill Responsibility Matrix (No Overlap)

| Skill | Primary Role | Do NOT Use For / Conflict Guard |
|---|---|---|
| `blog` | Source of 12 post structural templates (`templates/`) and editorial references (`references/`). | Do not invoke missing `/blog` sibling sub-skills or Python preflight/render scripts; defer SEO/AI-SEO/humanizing execution to the dedicated skills below. |
| `content-strategy` | Topic ideation, editorial calendars, topic clusters, deciding what to write next. | Do not use for drafting full articles or UI copy. |
| `humanizer` | Final prose editing pass to make blog posts sound natural and human (removes AI tells). | Do not use for structural SEO audits or altering code/frontmatter/facts. |
| `writing-guidelines` | Strict documentation/prose compliance review outputting `file:line` findings. | Do not use for drafting new blog posts or casual tone rewriting (use `humanizer`). |
| `copywriting` | Conversion & page copy (homepage, about page, hero headlines, CTAs, landing sections). | Do not use for long-form educational/review blog articles. |
| `doc-coauthoring` | Interactive multi-stage co-authoring for technical specs, RFCs, proposals, and decision docs. | Do not auto-trigger for normal blog posts unless the user explicitly asks to co-author step-by-step. |
| `seo-audit` | Traditional technical & on-page Google SEO (indexing, meta tags, headings, CWV, canonicals, internal links). | Defer AI citation / GEO / AEO questions to `ai-seo`. |
| `ai-seo` | AI search visibility & citations (Google AI Overviews, ChatGPT, Perplexity, GEO/AEO, `llms.txt`). | Defer traditional crawl/index/technical SEO audits to `seo-audit`. |
| `diagram-design` | Editorial HTML/SVG diagrams (54 visual types) embedded in posts or docs. | Do not use when a simple table, bullet list, or short paragraph is clearer. |
| `impeccable` | Primary UI/UX design, redesign, typography, layout, animation, critique, and polish (`Read` mode for blog articles). | Primary over `frontend-design` so design directives do not collide. |
| `frontend-design` | Fallback / standalone aesthetic direction for greenfield visual concepts. | Skip when `impeccable` is already active unless explicitly requested by the user. |
| `web-design-guidelines` | Post-implementation UI code compliance audit (accessibility, UX, interface guidelines). | Audit/review only; use `impeccable` to plan and build visual changes. |
| `modern-web-guidance` | Up-to-date HTML/CSS/DOM/browser API best practices (global skill). | Standards reference only, not visual art direction. |
| `agent-browser` | Browser automation, visual QA, screenshots, and interactive testing of local/live pages. | Testing/verification only. |
| `find-skills` | Discovering and installing new agent skills from `skills.sh`. | Only when searching for new capabilities. |
| `improve-codebase-architecture` | Deep codebase refactoring audit (`disable-model-invocation: true`). | Manual invocation only. |
