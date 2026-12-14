import { createServer, type IncomingMessage, type RequestListener, type Server, type ServerResponse } from "node:http";
import { matchRoute, type RouteDefinition } from "@malalang/router";

export type HttpMethod = "GET" | "HEAD" | "POST" | "PUT" | "PATCH" | "DELETE" | "OPTIONS";

export interface RouteContext {
  params: Record<string, string>;
}

export type ApiHandler = (request: Request, context: RouteContext) => Response | Promise<Response>;

export interface ApiRouteDefinition extends RouteDefinition {
  methods: Partial<Record<HttpMethod, ApiHandler>>;
}

export interface NodeServerOptions {
  routes: ApiRouteDefinition[];
  bodyLimit?: number;
  onError?: (error: unknown, request?: Request) => void;
}

class PayloadTooLargeError extends Error {
  constructor(limit: number) {
    super(`Request body exceeds the configured ${limit} byte limit.`);
    this.name = "PayloadTooLargeError";
  }
}

async function readBody(request: IncomingMessage, limit: number): Promise<ArrayBuffer | undefined> {
  const chunks: Buffer[] = [];
  let size = 0;
  let tooLarge = false;

  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.byteLength;
    if (size > limit) {
      tooLarge = true;
      continue;
    }
    if (!tooLarge) chunks.push(buffer);
  }

  if (tooLarge) throw new PayloadTooLargeError(limit);
  if (size === 0) return undefined;
  const body = Buffer.concat(chunks);
  return body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength) as ArrayBuffer;
}

function toHeaders(request: IncomingMessage): Headers {
  const headers = new Headers();
  for (const [name, value] of Object.entries(request.headers)) {
    if (value === undefined) continue;
    headers.set(name, Array.isArray(value) ? value.join(", ") : value);
  }
  return headers;
}

function sendJson(response: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}): void {
  response.statusCode = status;
  response.setHeader("content-type", "application/json; charset=utf-8");
  for (const [name, value] of Object.entries(headers)) response.setHeader(name, value);
  response.end(JSON.stringify(body));
}

function allowedMethods(route: ApiRouteDefinition): HttpMethod[] {
  const methods = Object.keys(route.methods) as HttpMethod[];
  if (route.methods.GET && !methods.includes("HEAD")) methods.push("HEAD");
  if (!methods.includes("OPTIONS")) methods.push("OPTIONS");
  return methods;
}

async function handleRequest(
  incoming: IncomingMessage,
  outgoing: ServerResponse,
  options: NodeServerOptions
): Promise<void> {
  let request: Request | undefined;

  try {
    const method = (incoming.method ?? "GET").toUpperCase();
    const url = new URL(incoming.url ?? "/", "http://malalang.local");
    if (url.origin !== "http://malalang.local") {
      sendJson(outgoing, 400, { error: "Bad Request" });
      return;
    }
    const match = matchRoute(url.pathname, options.routes);

    if (!match) {
      sendJson(outgoing, 404, { error: "Not Found" });
      return;
    }

    const route = match.route;
    const allowed = allowedMethods(route);
    if (method === "OPTIONS" && !route.methods.OPTIONS) {
      outgoing.statusCode = 204;
      outgoing.setHeader("allow", allowed.join(", "));
      outgoing.end();
      return;
    }

    const handler = route.methods[method as HttpMethod] ??
      (method === "HEAD" ? route.methods.GET : undefined);

    if (!handler) {
      sendJson(outgoing, 405, { error: "Method Not Allowed" }, { allow: allowed.join(", ") });
      return;
    }

    const bodyLimit = options.bodyLimit ?? 1_048_576;
    if (!Number.isSafeInteger(bodyLimit) || bodyLimit < 0) {
      throw new RangeError("bodyLimit must be a non-negative safe integer.");
    }

    const rawBody = await readBody(incoming, bodyLimit);
    const body = method === "GET" || method === "HEAD" ? undefined : rawBody;

    const controller = new AbortController();
    incoming.once("aborted", () => controller.abort());

    request = new Request(url, {
      method,
      headers: toHeaders(incoming),
      ...(body ? { body } : {}),
      signal: controller.signal
    });

    const result = await handler(request, { params: match.params });
    outgoing.statusCode = result.status;
    result.headers.forEach((value, name) => outgoing.setHeader(name, value));

    if (method === "HEAD" || result.status === 204 || result.status === 304) {
      outgoing.end();
      return;
    }

    const responseBody = await result.arrayBuffer();
    outgoing.end(Buffer.from(responseBody));
  } catch (error) {
    try {
      options.onError?.(error, request);
    } catch {
      // An error reporter must not prevent the framework from sending a safe response.
    }
    if (outgoing.destroyed || outgoing.headersSent) {
      outgoing.destroy();
      return;
    }

    if (error instanceof PayloadTooLargeError) {
      sendJson(outgoing, 413, { error: "Payload Too Large" });
      return;
    }

    sendJson(outgoing, 500, { error: "Internal Server Error" });
  }
}

/** Create a Node HTTP request listener for explicit API route definitions. */
export function createNodeRequestListener(options: NodeServerOptions): RequestListener {
  const bodyLimit = options.bodyLimit ?? 1_048_576;
  if (!Number.isSafeInteger(bodyLimit) || bodyLimit < 0) {
    throw new RangeError("bodyLimit must be a non-negative safe integer.");
  }

  return (request, response) => {
    void handleRequest(request, response, options);
  };
}

/** Create a native Node HTTP server using the Malalang API route contract. */
export function createNodeServer(options: NodeServerOptions): Server {
  return createServer(createNodeRequestListener(options));
}
