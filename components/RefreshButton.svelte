<script>
	import { onMount, onDestroy } from 'svelte';

	const COOLDOWN_SECS = 60;
	const POLL_INTERVAL = 15000;
	const HARD_TIMEOUT = 600000;
	const RING_R = 7;
	const RING_C = 2 * Math.PI * RING_R;

	// 'idle' | 'running' | 'cooldown' | 'success' | 'error'
	let status = 'idle';
	let initialBuiltAt = null;
	let errorMessage = '';
	let elapsedSeconds = 0;
	let cooldownLeft = 0;
	let pollTimer = null;
	let elapsedTimer = null;
	let cooldownTimer = null;

	function formatRelativeTime(iso) {
		if (!iso) return null;
		const diffMs = Date.now() - new Date(iso).getTime();
		const mins = Math.floor(diffMs / 60000);
		const hours = Math.floor(mins / 60);
		const days = Math.floor(hours / 24);
		if (mins < 1) return 'Updated just now';
		if (mins < 60) return `Updated ${mins}m ago`;
		if (hours < 24) return `Updated ${hours}h ago`;
		return `Updated ${days}d ago`;
	}

	function formatElapsed(s) {
		const m = Math.floor(s / 60);
		const sec = s % 60;
		return m > 0 ? `${m}:${String(sec).padStart(2, '0')}` : `${sec}s`;
	}

	$: relativeTime = formatRelativeTime(initialBuiltAt);
	$: cooldownDash = RING_C * (1 - cooldownLeft / COOLDOWN_SECS);
	$: isDisabled = status === 'running' || status === 'cooldown' || status === 'success';

	onMount(async () => {
		try {
			const res = await fetch('/build-info.json');
			if (res.ok) {
				const info = await res.json();
				initialBuiltAt = info.builtAt ?? null;
			}
		} catch {
			// not yet present
		}
	});

	onDestroy(() => {
		clearInterval(pollTimer);
		clearInterval(elapsedTimer);
		clearInterval(cooldownTimer);
	});

	function startCooldown() {
		cooldownLeft = COOLDOWN_SECS;
		status = 'cooldown';
		cooldownTimer = setInterval(() => {
			cooldownLeft--;
			if (cooldownLeft <= 0) {
				clearInterval(cooldownTimer);
				status = 'idle';
			}
		}, 1000);
	}

	async function handleRefresh() {
		if (isDisabled) return;
		status = 'running';
		elapsedSeconds = 0;
		errorMessage = '';

		try {
			const res = await fetch('/api/trigger-refresh', { method: 'POST' });
			if (!res.ok) {
				const body = await res.json().catch(() => ({}));
				errorMessage = body.error ?? `HTTP ${res.status}`;
				status = 'error';
				return;
			}
		} catch (err) {
			errorMessage = err.message ?? 'Network error';
			status = 'error';
			return;
		}

		elapsedTimer = setInterval(() => elapsedSeconds++, 1000);
		pollTimer = setInterval(pollForNewBuild, POLL_INTERVAL);

		setTimeout(() => {
			if (status === 'running') {
				clearInterval(pollTimer);
				clearInterval(elapsedTimer);
				status = 'error';
				errorMessage = 'Build timed out';
			}
		}, HARD_TIMEOUT);
	}

	async function pollForNewBuild() {
		try {
			const res = await fetch('/build-info.json?_=' + Date.now());
			if (!res.ok) return;
			const info = await res.json();
			if (info.builtAt && info.builtAt !== initialBuiltAt) {
				clearInterval(pollTimer);
				clearInterval(elapsedTimer);
				initialBuiltAt = info.builtAt;
				status = 'success';
				setTimeout(() => {
					startCooldown();
					window.location.reload();
				}, 2000);
			}
		} catch {
			// keep polling
		}
	}
</script>

<div class="rf">
	<button
		class="rf-btn"
		class:rf-running={status === 'running'}
		class:rf-cooldown={status === 'cooldown'}
		class:rf-success={status === 'success'}
		class:rf-error={status === 'error'}
		disabled={isDisabled}
		on:click={handleRefresh}
		title={status === 'error' ? errorMessage : 'Refresh data from BigQuery'}
	>
		<!-- Icon area -->
		<span class="rf-icon-wrap">
			{#if status === 'running'}
				<!-- Spinning ring -->
				<svg class="rf-spinner" viewBox="0 0 18 18" fill="none">
					<circle cx="9" cy="9" r={RING_R} stroke="currentColor" stroke-opacity="0.2" stroke-width="1.5" />
					<circle cx="9" cy="9" r={RING_R} stroke="currentColor" stroke-width="1.5"
						stroke-dasharray={RING_C} stroke-dashoffset={RING_C * 0.75}
						stroke-linecap="round" class="rf-ring-spin" />
				</svg>
			{:else if status === 'cooldown'}
				<!-- Countdown ring -->
				<svg class="rf-countdown-ring" viewBox="0 0 18 18" fill="none">
					<circle cx="9" cy="9" r={RING_R} stroke="currentColor" stroke-opacity="0.15" stroke-width="1.5" />
					<circle cx="9" cy="9" r={RING_R} stroke="currentColor" stroke-width="1.5"
						stroke-dasharray={RING_C} stroke-dashoffset={cooldownDash}
						stroke-linecap="round" transform="rotate(-90 9 9)" />
				</svg>
				<span class="rf-cd-num">{cooldownLeft}</span>
			{:else if status === 'success'}
				<svg class="rf-check" viewBox="0 0 18 18" fill="none">
					<path d="M5 9.5l3 3 5-6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
				</svg>
			{:else}
				<!-- Default refresh icon -->
				<svg class="rf-refresh-icon" viewBox="0 0 18 18" fill="none">
					<path d="M3.5 9a5.5 5.5 0 0 1 9.9-3.2M14.5 9a5.5 5.5 0 0 1-9.9 3.2"
						stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
					<path d="M13 3v3h-3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
					<path d="M5 15v-3h3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
				</svg>
			{/if}
		</span>

		<!-- Label -->
		<span class="rf-label">
			{#if status === 'idle' || status === 'error'}
				Refresh
			{:else if status === 'running'}
				Executing · {formatElapsed(elapsedSeconds)}
			{:else if status === 'cooldown'}
				{cooldownLeft}s
			{:else}
				Done
			{/if}
		</span>
	</button>

	<!-- Subtext -->
	<span class="rf-sub">
		{#if status === 'idle'}
			{relativeTime ?? ''}
		{:else if status === 'running'}
			Fetching from BigQuery…
		{:else if status === 'cooldown'}
			{relativeTime ?? 'Build deployed'}
		{:else if status === 'success'}
			Reloading…
		{:else}
			{errorMessage} · <button class="rf-retry-link" on:click={handleRefresh}>retry</button>
		{/if}
	</span>
</div>

<style>
	/* ── Wrapper ── */
	.rf {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 4px;
		margin-left: auto;
		padding: 0.3rem 0;
	}

	/* ── Button ── */
	.rf-btn {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		height: 30px;
		padding: 0 12px 0 8px;
		font-size: 12px;
		font-weight: 500;
		font-family: inherit;
		letter-spacing: 0.01em;
		white-space: nowrap;
		border: 1px solid hsl(var(--twc-base-300));
		border-radius: 6px;
		background: hsl(var(--twc-base-100));
		color: hsl(var(--twc-base-content-muted));
		cursor: pointer;
		transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
		position: relative;
		overflow: hidden;
	}

	.rf-btn::before {
		content: '';
		position: absolute;
		inset: 0;
		background: currentColor;
		opacity: 0;
		transition: opacity 0.2s;
	}

	.rf-btn:hover:not(:disabled)::before { opacity: 0.04; }
	.rf-btn:active:not(:disabled)::before { opacity: 0.08; }

	.rf-btn:hover:not(:disabled) {
		border-color: hsl(var(--twc-primary) / 0.5);
		color: hsl(var(--twc-primary));
	}

	.rf-btn:disabled {
		cursor: default;
	}

	/* ── Running state ── */
	.rf-btn.rf-running {
		border-color: hsl(var(--twc-primary) / 0.4);
		color: hsl(var(--twc-primary));
		background:
			linear-gradient(90deg, hsl(var(--twc-primary) / 0.06) 0%, hsl(var(--twc-primary) / 0.02) 100%);
	}

	/* Shimmer bar across bottom edge */
	.rf-btn.rf-running::after {
		content: '';
		position: absolute;
		bottom: 0; left: 0;
		height: 2px;
		width: 40%;
		background: hsl(var(--twc-primary));
		border-radius: 1px;
		animation: rf-shimmer 1.8s ease-in-out infinite;
	}

	@keyframes rf-shimmer {
		0%   { left: -40%; opacity: 0; }
		20%  { opacity: 1; }
		80%  { opacity: 1; }
		100% { left: 100%; opacity: 0; }
	}

	/* ── Cooldown state ── */
	.rf-btn.rf-cooldown {
		border-color: hsl(var(--twc-base-300));
		color: hsl(var(--twc-base-content-muted));
		opacity: 0.65;
	}

	/* ── Success state ── */
	.rf-btn.rf-success {
		border-color: #22c55e80;
		color: #22c55e;
		background: rgb(34 197 94 / 0.06);
	}

	/* ── Error state ── */
	.rf-btn.rf-error {
		border-color: #f8717180;
		color: #ef4444;
	}
	.rf-btn.rf-error:hover {
		border-color: #ef4444;
		background: rgb(239 68 68 / 0.06);
	}

	/* ── Icon wrapper ── */
	.rf-icon-wrap {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 18px;
		height: 18px;
		position: relative;
		flex-shrink: 0;
	}

	.rf-icon-wrap svg {
		width: 18px;
		height: 18px;
	}

	.rf-refresh-icon { transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
	.rf-btn:hover:not(:disabled) .rf-refresh-icon { transform: rotate(-45deg); }

	/* ── Spinner ── */
	.rf-spinner { animation: rf-rotate 0.9s linear infinite; }
	@keyframes rf-rotate { to { transform: rotate(360deg); } }

	.rf-ring-spin { opacity: 0.9; }

	/* ── Countdown ring ── */
	.rf-countdown-ring {
		transition: stroke-dashoffset 1s linear;
	}

	.rf-cd-num {
		position: absolute;
		font-size: 7px;
		font-weight: 700;
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}

	/* ── Check animation ── */
	.rf-check path {
		stroke-dasharray: 20;
		stroke-dashoffset: 20;
		animation: rf-draw 0.4s ease forwards 0.1s;
	}
	@keyframes rf-draw {
		to { stroke-dashoffset: 0; }
	}

	/* ── Label ── */
	.rf-label {
		font-variant-numeric: tabular-nums;
		position: relative;
	}

	/* ── Subtext ── */
	.rf-sub {
		font-size: 10px;
		font-weight: 400;
		color: hsl(var(--twc-base-content-muted));
		opacity: 0.6;
		white-space: nowrap;
		line-height: 1;
		letter-spacing: 0.01em;
	}

	.rf-retry-link {
		all: unset;
		cursor: pointer;
		text-decoration: underline;
		text-underline-offset: 2px;
		color: #ef4444;
	}
	.rf-retry-link:hover { opacity: 0.8; }
</style>
