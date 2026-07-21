// Cloudflare Pages Function — replaces server.js.
// Lives at /api/leads because this file is at /functions/api/leads.js
// (Pages Functions use file-based routing, same idea as Next.js API routes).
//
// Requires a D1 database bound to this Pages project as "DB".
// See wrangler.toml and DEPLOY.md for setup.

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

// POST /api/leads — receive a quote-request submission and store it in D1
export async function onRequestPost(context) {
  const { request, env } = context;

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON body.' }, 400);
  }

  const { name, phone, email, zip, age_range, coverage_interest, submitted_at } = body || {};

  if (!name || !phone || !email || !zip) {
    return json({ error: 'name, phone, email, and zip are required.' }, 400);
  }
  if (!isValidEmail(email)) {
    return json({ error: 'Invalid email address.' }, 400);
  }

  try {
    const result = await env.DB.prepare(
      `INSERT INTO leads (name, phone, email, zip, age_range, coverage_interest, submitted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        String(name).trim(),
        String(phone).trim(),
        String(email).trim(),
        String(zip).trim(),
        age_range ? String(age_range) : null,
        coverage_interest ? String(coverage_interest) : null,
        submitted_at || new Date().toISOString()
      )
      .run();

    return json({ id: result.meta.last_row_id, status: 'saved' }, 201);
  } catch (err) {
    console.error('Failed to save lead:', err);
    return json({ error: 'Internal server error.' }, 500);
  }
}

// GET /api/leads — list stored leads.
// Protected with a simple shared-secret header so randos can't scrape your
// leads. Set ADMIN_KEY as a Pages secret (see DEPLOY.md), then request with:
//   curl -H "x-admin-key: YOUR_KEY" https://yoursite.pages.dev/api/leads
export async function onRequestGet(context) {
  const { request, env } = context;

  const providedKey = request.headers.get('x-admin-key');
  if (!env.ADMIN_KEY || providedKey !== env.ADMIN_KEY) {
    return json({ error: 'Unauthorized.' }, 401);
  }

  const { results } = await env.DB.prepare('SELECT * FROM leads ORDER BY id DESC').all();
  return json(results);
}
