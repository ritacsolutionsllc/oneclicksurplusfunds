// Retired temporary diagnostic. Inert: always returns 410. Safe to delete from the Base44 dashboard.
Deno.serve(() => new Response(JSON.stringify({ error: 'gone' }), { status: 410, headers: { 'content-type': 'application/json' } }));
