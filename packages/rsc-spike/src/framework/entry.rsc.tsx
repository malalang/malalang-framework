import { renderToReadableStream } from "@vitejs/plugin-rsc/rsc/server";
import { Root } from "../app/page.tsx";

const RSC_SUFFIX = "_.rsc";

export default { fetch: handleRequest };

async function handleRequest(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const isRscRequest = url.pathname.endsWith(RSC_SUFFIX);

  if (isRscRequest) {
    url.pathname = url.pathname.slice(0, -RSC_SUFFIX.length) || "/";
  }

  const payload = {
    root: <Root pathname={url.pathname} />
  };
  const flightStream = renderToReadableStream(payload);

  if (isRscRequest) {
    return new Response(flightStream, {
      headers: { "content-type": "text/x-component;charset=utf-8" }
    });
  }

  const ssrEntry = await import.meta.viteRsc.loadModule<
    typeof import("./entry.ssr.tsx")
  >("ssr", "index");
  const htmlStream = await ssrEntry.renderHTML(flightStream);

  return new Response(htmlStream, {
    headers: { "content-type": "text/html;charset=utf-8" }
  });
}

if (import.meta.hot) {
  import.meta.hot.accept();
}
