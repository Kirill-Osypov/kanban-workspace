import { http, HttpResponse, type HttpResponseResolver, type JsonBodyType } from 'msw';
import { setupServer } from 'msw/node';

/** Must match the `baseUrl` that `baseApi` derives from `NEXT_PUBLIC_API_URL`. */
export const API_URL = 'http://localhost:4000/api';

export const server = setupServer();

type Method = 'get' | 'post' | 'patch' | 'delete';

export interface RecordedCall {
  body: unknown;
  params: Record<string, string>;
  search: URLSearchParams;
}

/** Requests captured by a stubbed route, in arrival order. */
export interface RequestLog {
  readonly calls: RecordedCall[];
}

/** A promise a test opens by hand, used to pin a request in flight. */
export interface Gate {
  readonly wait: Promise<void>;
  open(): void;
}

export interface StubOptions {
  /**
   * Holds the response back until the gate opens, so a test can inspect the
   * optimistic cache while the request is still in flight.
   */
  gate?: Gate;
}

export function createGate(): Gate {
  let open = (): void => {};
  const wait = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { wait, open };
}

function register(
  method: Method,
  path: string,
  respond: () => Response,
  { gate }: StubOptions = {},
): RequestLog {
  const calls: RecordedCall[] = [];

  const resolver: HttpResponseResolver = async ({ request, params }) => {
    const hasBody = request.method !== 'GET' && request.method !== 'DELETE';
    const body = hasBody
      ? await request
          .clone()
          .json()
          .catch(() => undefined)
      : undefined;

    calls.push({
      body,
      params: params as Record<string, string>,
      search: new URL(request.url).searchParams,
    });

    if (gate) {
      await gate.wait;
    }

    return respond();
  };

  server.use(http[method](`${API_URL}${path}`, resolver));
  return { calls };
}

/** Stubs a successful JSON response and records the requests that hit it. */
export function mockJson(
  method: Method,
  path: string,
  body: unknown,
  options: StubOptions & { status?: number } = {},
): RequestLog {
  const { status = 200, ...rest } = options;
  return register(method, path, () => HttpResponse.json(body as JsonBodyType, { status }), rest);
}

/** Stubs the backend's `{ error }` body for any 4xx/5xx. */
export function mockError(
  method: Method,
  path: string,
  status: number,
  message: string,
  options: StubOptions = {},
): RequestLog {
  return register(method, path, () => HttpResponse.json({ error: message }, { status }), options);
}

/** Stubs the empty 204 the API returns from DELETE routes. */
export function mockNoContent(method: Method, path: string, options: StubOptions = {}): RequestLog {
  return register(method, path, () => new HttpResponse(null, { status: 204 }), options);
}

/** Stubs a transport-level failure, which surfaces as `FETCH_ERROR`. */
export function mockNetworkError(method: Method, path: string): void {
  server.use(http[method](`${API_URL}${path}`, () => HttpResponse.error()));
}
