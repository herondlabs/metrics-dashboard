<script>
	import '@evidence-dev/tailwind/fonts.css';
	import '../app.css';
	import { EvidenceDefaultLayout } from '@evidence-dev/core-components';
	import { page } from '$app/stores';
	import RefreshButton from '../components/RefreshButton.svelte';
	export let data;

	// Nav links shown in the header. /snapshot is intentionally excluded
	// from the menu (the page itself also opts out via `hide_topnav: true`).
	const navLinks = [
		{ href: '/', label: 'Browser' },
		{ href: '/wallet', label: 'Wallet' }
	];

	// Normalize: strip trailing slash so '/wallet/' and '/wallet' both match '/wallet'.
	// Keep '/' as-is for the root route.
	$: currentPath = (() => {
		const p = $page.url.pathname || '/';
		return p.length > 1 && p.endsWith('/') ? p.slice(0, -1) : p;
	})();

	// Pages may opt out of the top nav with `hide_topnav: true` in frontmatter.
	// We rebuild a {route → frontmatter} lookup from the pages manifest, the
	// same pattern Evidence's own layout uses for `hide_sidebar` etc.
	function buildFrontMatterMap(tree) {
		const map = new Map();
		function walk(node, prefix) {
			const href = node?.href || prefix;
			if (node?.isPage) map.set(decodeURI(href || '/'), node.frontMatter);
			if (node?.children) {
				for (const [key, child] of Object.entries(node.children)) {
					walk(child, `${href}/${key}`);
				}
			}
		}
		if (tree) walk(tree, '');
		return map;
	}
	$: frontMatterMap = buildFrontMatterMap(data?.pagesManifest);
	$: hideTopNav = !!frontMatterMap.get($page.route.id)?.hide_topnav;
</script>

<EvidenceDefaultLayout
	{data}
	title="Herond Metrics"
	logo="/herond-logo.svg"
	builtWithEvidence={false}
	hideSidebar={true}
	hideBreadcrumbs={true}
>
	<div slot="content">
		{#if !hideTopNav}
			<nav class="herond-topnav">
				{#each navLinks as link}
					<a
						href={link.href}
						class="herond-topnav-link"
						class:active={currentPath === link.href}
						data-sveltekit-preload-data="hover"
					>
						{link.label}
					</a>
				{/each}
				<RefreshButton />
			</nav>
		{/if}
		<slot />
	</div>
</EvidenceDefaultLayout>

<style>
	/* ─────────────────────────────────────────────────────────
	 * Shared dashboard styles
	 * Defined here so every page (Browser, Wallet, future
	 * pages) gets a consistent look without duplicating CSS.
	 * Individual pages may override specific rules locally
	 * (vc.md does this for its tighter subhead spacing).
	 * ───────────────────────────────────────────────────────── */

	/* Tighten Evidence's outer padding (default px-6/8/12) */
	:global(.px-6.sm\:px-8.md\:px-12) {
		padding-left: 1rem !important;
		padding-right: 1rem !important;
	}

	/* Section heading — Level 1: page-level dividers */
	:global(.section-heading) {
		font-size: 1.5rem;
		font-weight: 700;
		color: hsl(var(--twc-base-heading));
		border-left: 4px solid hsl(var(--twc-primary));
		padding-left: 0.75rem;
		margin-top: 2.5rem;
		margin-bottom: 1rem;
		letter-spacing: -0.01em;
	}
	/* Subsection heading — Level 2: chart/group label */
	:global(.subsection-heading) {
		font-size: 0.75rem;
		font-weight: 600;
		color: hsl(var(--twc-base-content-muted));
		text-transform: uppercase;
		letter-spacing: 0.08em;
		margin-top: 1rem;
		margin-bottom: 0.5rem;
	}

	/* BigValue scorecards — polished card chrome.
	   Selector targets BigValue's outer div by its unique Tailwind signature. */
	:global(.pt-2.pb-3.pl-0.mr-3) {
		background: hsl(var(--twc-base-100));
		border: 1px solid hsl(var(--twc-base-300));
		border-radius: 0.625rem;
		padding: 1.1rem 1.25rem !important;
		margin: 0 !important;
		display: block !important;
		box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
		transition: box-shadow 0.2s, border-color 0.2s;
		box-sizing: border-box;
		min-height: 4.75rem;
		overflow: hidden;
	}
	:global(.pt-2.pb-3.pl-0.mr-3:hover) {
		box-shadow: 0 4px 10px rgba(15, 23, 42, 0.06);
		border-color: hsl(var(--twc-base-content-muted));
	}
	:global(.pt-2.pb-3.pl-0.mr-3 > p.text-sm) {
		font-size: 0.7rem !important;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: hsl(var(--twc-base-content-muted)) !important;
		font-weight: 600;
		line-height: 1.2 !important;
		margin-bottom: 0.25rem;
	}
	:global(.pt-2.pb-3.pl-0.mr-3 > div.text-xl) {
		font-size: 1.875rem !important;
		font-weight: 700 !important;
		margin-top: 0.4rem !important;
		line-height: 1.05;
		color: hsl(var(--twc-base-heading));
		letter-spacing: -0.02em;
	}

	/* Apply button (date-filter commit) */
	:global(.apply-btn) {
		display: inline-flex;
		align-items: center;
		padding: 0.4rem 0.9rem;
		font-size: 0.875rem;
		font-weight: 500;
		background: hsl(var(--twc-primary));
		color: hsl(var(--twc-primary-content));
		border-radius: 0.375rem;
		margin-left: 0.5rem;
		cursor: pointer;
		border: none;
		transition: filter 0.15s;
	}
	:global(.apply-btn:hover) { filter: brightness(1.1); }
	:global(.apply-btn:disabled) { opacity: 0.5; cursor: not-allowed; }

	/* ─────────────────────────────────────────────────────────
	 * Top nav
	 * ───────────────────────────────────────────────────────── */
	:global(.herond-topnav) {
		display: flex;
		align-items: center;
		gap: 2rem;
		margin: -0.25rem 0 1.5rem;
		box-shadow: inset 0 -1px 0 hsl(var(--twc-base-300));
		overflow: visible;
	}
	:global(.herond-topnav-link) {
		font-size: 0.95rem;
		font-weight: 600;
		color: hsl(var(--twc-base-content-muted));
		text-decoration: none;
		padding: 0.6rem 0.25rem;
		border-bottom: 2px solid transparent;
		transition: color 0.15s, border-color 0.15s;
	}
	:global(.herond-topnav-link:hover) {
		color: hsl(var(--twc-base-content));
	}
	:global(a.herond-topnav-link.active) {
		color: hsl(var(--twc-primary)) !important;
		border-bottom-color: hsl(var(--twc-primary)) !important;
	}
</style>
