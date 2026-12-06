interface PagesFunctionContext {
  request: Request;
  env: {
    API_ORIGIN?: string;
  };
}

function getApiOrigin(rawOrigin: string | undefined): URL | null {
  if (!rawOrigin) return null;

  try {
    const url = new URL(rawOrigin);
    if (
      (url.protocol !== 'https:' &&
        !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) ||
      url.username ||
      url.password ||
      (url.pathname !== '/' && url.pathname !== '') ||
      url.search ||
      url.hash
    ) {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}

export async function onRequest({ request, env }: PagesFunctionContext): Promise<Response> {
  const apiOrigin = getApiOrigin(env.API_ORIGIN);
  if (!apiOrigin) {
    return Response.json(
      { error: 'API_ORIGIN_NOT_CONFIGURED', message: 'The store API origin is not configured.' },
      { status: 503 },
    );
  }

  const incomingUrl = new URL(request.url);
  const upstreamUrl = new URL(`${incomingUrl.pathname}${incomingUrl.search}`, apiOrigin);
  const headers = new Headers(request.headers);
  headers.delete('host');
  headers.set('x-forwarded-host', incomingUrl.host);
  headers.set('x-forwarded-proto', incomingUrl.protocol.slice(0, -1));

  const init: RequestInit & { duplex?: 'half' } = {
    method: request.method,
    headers,
    redirect: 'manual',
  };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = request.body;
    init.duplex = 'half';
  }

  try {
    return await fetch(new Request(upstreamUrl, init));
  } catch {
    return Response.json(
      { error: 'API_UNAVAILABLE', message: 'The store API is temporarily unavailable.' },
      { status: 502 },
    );
  }
}
