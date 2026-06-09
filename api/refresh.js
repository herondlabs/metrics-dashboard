// Vercel Serverless Function — triggers a Vercel deploy hook to rebuild the
// site with fresh BigQuery data. The deploy hook URL is stored in the
// VERCEL_DEPLOY_HOOK_URL environment variable (same one the GitHub Actions
// daily cron uses).
//
// POST /api/refresh  → triggers rebuild, returns { triggered, timestamp }
// GET  /api/refresh  → returns the current build-meta.json timestamp so the
//                       client can detect when a new build has landed.

export default async function handler(req, res) {
	res.setHeader('Cache-Control', 'no-store');

	if (req.method === 'GET') {
		try {
			const origin = `${req.headers['x-forwarded-proto'] || 'https'}://${req.headers.host}`;
			const metaRes = await fetch(`${origin}/build-meta.json`);
			if (!metaRes.ok) {
				return res.status(200).json({ builtAt: null });
			}
			const meta = await metaRes.json();
			return res.status(200).json(meta);
		} catch {
			return res.status(200).json({ builtAt: null });
		}
	}

	if (req.method !== 'POST') {
		return res.status(405).json({ error: 'Method not allowed' });
	}

	const hookUrl = process.env.VERCEL_DEPLOY_HOOK_URL;
	if (!hookUrl) {
		return res.status(500).json({
			error: 'VERCEL_DEPLOY_HOOK_URL environment variable not configured'
		});
	}

	try {
		const response = await fetch(hookUrl, { method: 'POST' });
		if (!response.ok) {
			return res.status(502).json({
				error: `Deploy hook returned HTTP ${response.status}`
			});
		}
		const body = await response.json().catch(() => ({}));
		return res.status(200).json({
			triggered: true,
			timestamp: new Date().toISOString(),
			job: body
		});
	} catch (err) {
		return res.status(502).json({ error: err.message });
	}
}
