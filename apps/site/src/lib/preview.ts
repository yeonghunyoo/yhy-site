/** Public, read-only Preview. No production storage or authentication bindings are available. */
export function serveStaticPreview(request: Request, assets: Pick<Fetcher, 'fetch'>): Response | Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: 405 });
  }
  const url = new URL(request.url);
  if (url.pathname === '/') {
    return Response.redirect(new URL('/ko/', url), 302);
  }
  // These routes need server-side bindings and are intentionally unavailable in Preview.
  if (/^\/(api|auth|admin|media)(?:\/|$)/.test(url.pathname) || /^\/(ko|en)\/blog(?:\/|$)/.test(url.pathname)) {
    return new Response(null, { status: 404 });
  }
  return assets.fetch(request);
}
