// Route-level error helper: logs to stdout with the conventional
// `[route-name]` prefix and returns the project's standard 500 response.

/** Log + return 500. Use in API route catch blocks. Do NOT use for
 *  expected 4xx branches — those are user errors, not defects. */
export function apiErrorResponse(route: string, err: unknown): Response {
  console.error('[%s]', route, err);

  return new Response(JSON.stringify({ error: 'internal_error' }), {
    status: 500,
    headers: { 'Content-Type': 'application/json' },
  });
}
