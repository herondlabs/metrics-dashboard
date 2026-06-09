<script>
	import { onMount } from 'svelte';

	/** @type {'idle' | 'triggering' | 'building' | 'done' | 'error'} */
	let state = 'idle';
	let builtAt = null;
	let errorMsg = '';
	let pollTimer = null;
	let elapsed = 0;
	let elapsedTimer = null;

	// Timestamp of the build that was live when the user clicked Refresh.
	// We poll until build-meta.json returns a newer timestamp.
	let baselineBuiltAt = null;

	onMount(async () => {
		try {
			const res = await fetch('/build-meta.json');
			if (res.ok) {
				const meta = await res.json();
				builtAt = meta.builtAt;
			}
		} catch {}
	});

	function formatAgo(isoString) {
		if (!isoString) return '';
		const diff = Date.now() - new Date(isoString).getTime();
		const mins = Math.floor(diff / 60_000);
		if (mins < 1) return 'just now';
		if (mins < 60) return `${mins}m ago`;
		const hours = Math.floor(mins / 60);
		if (hours < 24) return `${hours}h ago`;
		const days = Math.floor(hours / 24);
		return `${days}d ago`;
	}

	function formatTime(isoString) {
		if (!isoString) return '';
		return new Date(isoString).toLocaleString(undefined, {
			month: 'short',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	}

	async function triggerRefresh() {
		state = 'triggering';
		errorMsg = '';
		elapsed = 0;
		baselineBuiltAt = builtAt;

		try {
			const res = await fetch('/api/refresh', { method: 'POST' });
			if (!res.ok) {
				const body = await res.json().catch(() => ({}));
				throw new Error(body.error || `HTTP ${res.status}`);
			}
			state = 'building';
			startPolling();
			startElapsedCounter();
		} catch (err) {
			state = 'error';
			errorMsg = err.message;
		}
	}

	function startElapsedCounter() {
		elapsed = 0;
		elapsedTimer = setInterval(() => {
			elapsed += 1;
		}, 1000);
	}

	function startPolling() {
		// Poll every 15s for up to 10 minutes
		let attempts = 0;
		const maxAttempts = 40;

		pollTimer = setInterval(async () => {
			attempts++;
			if (attempts > maxAttempts) {
				clearInterval(pollTimer);
				clearInterval(elapsedTimer);
				state = 'error';
				errorMsg = 'Build timed out — check Vercel dashboard';
				return;
			}
			try {
				// Cache-bust the fetch
				const res = await fetch(`/build-meta.json?_t=${Date.now()}`);
				if (res.ok) {
					const meta = await res.json();
					if (meta.builtAt && meta.builtAt !== baselineBuiltAt) {
						clearInterval(pollTimer);
						clearInterval(elapsedTimer);
						builtAt = meta.builtAt;
						state = 'done';
						// Auto-reload after a brief pause so the user sees "Done"
						setTimeout(() => window.location.reload(), 1500);
					}
				}
			} catch {}
		}, 15_000);
	}

	function formatElapsed(s) {
		const m = Math.floor(s / 60);
		const sec = s % 60;
		return m > 0 ? `${m}m ${sec}s` : `${sec}s`;
	}
</script>

<div class="refresh-banner">
	<div class="refresh-left">
		{#if builtAt}
			<span class="refresh-timestamp" title={formatTime(builtAt)}>
				Data as of {formatAgo(builtAt)}
				<span class="refresh-full-time">({formatTime(builtAt)})</span>
			</span>
		{/if}
	</div>

	<div class="refresh-right">
		{#if state === 'idle' || state === 'error'}
			<button class="refresh-btn" on:click={triggerRefresh}>
				<svg width="14" height="14" viewBox="0 0 24 24" fill="none"
					stroke="currentColor" stroke-width="2" stroke-linecap="round"
					stroke-linejoin="round">
					<polyline points="23 4 23 10 17 10" />
					<polyline points="1 20 1 14 7 14" />
					<path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
				</svg>
				Refresh data
			</button>
			{#if state === 'error'}
				<span class="refresh-error">{errorMsg}</span>
			{/if}
		{:else if state === 'triggering'}
			<span class="refresh-status">
				<span class="spinner" /> Triggering rebuild…
			</span>
		{:else if state === 'building'}
			<span class="refresh-status">
				<span class="spinner" /> Rebuilding… {formatElapsed(elapsed)}
				<span class="refresh-hint">(typically 2–3 min)</span>
			</span>
		{:else if state === 'done'}
			<span class="refresh-status refresh-done">
				✓ Fresh data loaded — reloading…
			</span>
		{/if}
	</div>
</div>

<style>
	.refresh-banner {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.5rem 1rem;
		font-size: 0.8125rem;
		color: hsl(var(--twc-base-content-muted));
		border-bottom: 1px solid hsl(var(--twc-base-300));
		flex-wrap: wrap;
	}

	.refresh-left {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.refresh-right {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.refresh-timestamp {
		font-variant-numeric: tabular-nums;
	}

	.refresh-full-time {
		display: none;
	}
	.refresh-timestamp:hover .refresh-full-time {
		display: inline;
	}

	.refresh-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		padding: 0.3rem 0.75rem;
		font-size: 0.8125rem;
		font-weight: 500;
		color: hsl(var(--twc-primary));
		background: transparent;
		border: 1px solid hsl(var(--twc-base-300));
		border-radius: 0.375rem;
		cursor: pointer;
		transition: background 0.15s, border-color 0.15s;
	}
	.refresh-btn:hover {
		background: hsl(var(--twc-base-200));
		border-color: hsl(var(--twc-base-content-muted));
	}

	.refresh-status {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		font-variant-numeric: tabular-nums;
	}

	.refresh-hint {
		opacity: 0.6;
	}

	.refresh-done {
		color: hsl(var(--twc-positive));
		font-weight: 500;
	}

	.refresh-error {
		color: hsl(var(--twc-negative));
		font-size: 0.75rem;
	}

	.spinner {
		display: inline-block;
		width: 14px;
		height: 14px;
		border: 2px solid hsl(var(--twc-base-300));
		border-top-color: hsl(var(--twc-primary));
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}

	@keyframes spin {
		to { transform: rotate(360deg); }
	}
</style>
