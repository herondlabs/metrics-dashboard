<script>
	import '@evidence-dev/tailwind/fonts.css';
	import '../app.css';
	import { EvidenceDefaultLayout } from '@evidence-dev/core-components';
	import { page } from '$app/stores';
	export let data;

	// Nav links shown in the header. VC page is intentionally excluded.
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
		</nav>
		<slot />
	</div>
</EvidenceDefaultLayout>

<style>
	:global(.herond-topnav) {
		display: flex;
		gap: 2rem;
		margin: -0.25rem 0 1.5rem;
		box-shadow: inset 0 -1px 0 hsl(var(--twc-base-300));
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
