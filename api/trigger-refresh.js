// Vercel Serverless Function — proxy for the Vercel Deploy Hook.
// Keeps VERCEL_DEPLOY_HOOK_URL server-side so it never leaks to the client.
//
// POST /api/trigger-refresh → triggers a new Vercel build
// GET  /api/trigger-refresh → returns current build-info for polling

export default async function handler(req, res) {
	res.setHeader('Content-Type', 'application/json');

	if (req.method === 'GET') {
		// Let the client poll /build-info.json directly — no extra state needed here.
		// This endpoint just confirms the function is reachable.
		return res.status(200).json({ ok: true });
	}

	if (req.method !== 'POST') {
		return res.status(405).json({ error: 'Method not allowed' });
	}

	const hookUrl = process.env.VERCEL_DEPLOY_HOOK_URL;
	if (!hookUrl) {
		return res.status(503).json({ error: 'VERCEL_DEPLOY_HOOK_URL not configured' });
	}

	try {
		const response = await fetch(hookUrl, { method: 'POST' });
		if (!response.ok) {
			return res.status(502).json({ error: `Deploy hook returned HTTP ${response.status}` });
		}
		return res.status(200).json({ triggered: true });
	} catch (err) {
		return res.status(500).json({ error: err.message ?? 'Unknown error' });
	}
}
