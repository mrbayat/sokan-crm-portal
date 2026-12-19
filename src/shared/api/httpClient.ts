import { HttpError, normalizeProblemDetails } from './problemDetails';

export interface HttpClientConfig {
  baseUrl: string;
  timeoutMs?: number;
  onUnauthorized?: () => void;
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  timeoutMs?: number;
  skipUnauthorizedHook?: boolean;
}

const DEFAULT_TIMEOUT_MS = 15_000;

let clientConfig: HttpClientConfig = {
  baseUrl: '/api/v1',
};

let refreshInFlight: Promise<boolean> | null = null;

async function tryRefreshSession(): Promise<boolean> {
  if (refreshInFlight) {
    return refreshInFlight;
  }
  refreshInFlight = (async () => {
    try {
      const response = await fetch(buildUrl('/auth/refresh'), {
        method: 'POST',
        headers: { Accept: 'application/json, application/problem+json' },
        credentials: 'include',
        signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
      });
      return response.ok;
    } catch {
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

export function configureHttpClient(config: HttpClientConfig): void {
  clientConfig = config;
}

function buildUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  const base = clientConfig.baseUrl.replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}

function buildSignal(callerSignal: AbortSignal | null | undefined, timeoutMs: number): AbortSignal {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  if (!callerSignal) {
    return timeoutSignal;
  }
  return AbortSignal.any([callerSignal, timeoutSignal]);
}

async function parseResponseBody(response: Response): Promise<unknown> {
  const contentType = response.headers.get('content-type') ?? '';
  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return undefined;
  }
  if (
    contentType.includes('application/json') ||
    contentType.includes('application/problem+json')
  ) {
    return response.json();
  }
  return response.text();
}

export async function httpRequest<TResponse>(
  path: string,
  options: RequestOptions = {},
): Promise<TResponse> {
  const {
    body,
    headers: customHeaders,
    signal: callerSignal,
    timeoutMs = clientConfig.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    skipUnauthorizedHook = false,
    ...restInit
  } = options;

  const headers = new Headers(customHeaders);
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json, application/problem+json');
  }

  let serializedBody: BodyInit | undefined;
  if (body !== undefined) {
    if (body instanceof FormData || typeof body === 'string') {
      serializedBody = body;
    } else {
      if (!headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      serializedBody = JSON.stringify(body);
    }
  }

  const requestInit: RequestInit = {
    ...restInit,
    headers,
    // TODO(auth): Refactor auth transport if moving from HttpOnly cookie sessions to bearer tokens.
    credentials: 'include',
    signal: buildSignal(callerSignal, timeoutMs),
  };

  if (serializedBody !== undefined) {
    requestInit.body = serializedBody;
  }

  let response = await fetch(buildUrl(path), requestInit);

  if (response.status === 401 && !skipUnauthorizedHook && !path.startsWith('/auth/refresh')) {
    const refreshed = await tryRefreshSession();
    if (refreshed) {
      response = await fetch(buildUrl(path), {
        ...requestInit,
        signal: buildSignal(callerSignal, timeoutMs),
      });
    }
  }

  const parsedBody = await parseResponseBody(response);

  if (!response.ok) {
    if (response.status === 401 && !skipUnauthorizedHook) {
      clientConfig.onUnauthorized?.();
    }
    throw new HttpError(normalizeProblemDetails(parsedBody, response.status));
  }

  return parsedBody as TResponse;
}

export const httpClient = {
  get: <TResponse>(path: string, options?: RequestOptions) =>
    httpRequest<TResponse>(path, { ...options, method: 'GET' }),
  post: <TResponse>(path: string, body?: unknown, options?: RequestOptions) =>
    httpRequest<TResponse>(path, { ...options, method: 'POST', body }),
  put: <TResponse>(path: string, body?: unknown, options?: RequestOptions) =>
    httpRequest<TResponse>(path, { ...options, method: 'PUT', body }),
  patch: <TResponse>(path: string, body?: unknown, options?: RequestOptions) =>
    httpRequest<TResponse>(path, { ...options, method: 'PATCH', body }),
  delete: <TResponse>(path: string, options?: RequestOptions) =>
    httpRequest<TResponse>(path, { ...options, method: 'DELETE' }),
};
