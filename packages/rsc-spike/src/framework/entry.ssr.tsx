import {
  createFromReadableStream,
  getClientEntryUrl
} from "@vitejs/plugin-rsc/ssr";
import React from "react";
import { renderToReadableStream } from "react-dom/server.edge";

interface RscPayload {
  root: React.ReactNode;
}

export async function renderHTML(
  flightStream: ReadableStream<Uint8Array>
): Promise<ReadableStream<Uint8Array>> {
  let payload: Promise<RscPayload> | undefined;

  function SsrRoot() {
    payload ??= createFromReadableStream<RscPayload>(flightStream);
    return React.use(payload).root;
  }

  return renderToReadableStream(
    <html lang="en">
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Malalang RSC compatibility spike</title>
      </head>
      <body>
        <div id="root">
          <SsrRoot />
        </div>
      </body>
    </html>,
    { bootstrapModules: [getClientEntryUrl()] }
  );
}
