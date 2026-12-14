export interface MalalangConfig {
  appDir?: string;
  outDir?: string;
  server?: { port?: number; host?: string };
  experimental?: { typedRoutes?: boolean };
}
export interface ResolvedMalalangConfig {
  appDir: string;
  outDir: string;
  server: { port: number; host: string };
  experimental: { typedRoutes: boolean };
}
export function defineConfig(config: MalalangConfig): MalalangConfig { return config; }
export function resolveConfig(config: MalalangConfig = {}): ResolvedMalalangConfig {
  const port = config.server?.port ?? 3000;
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new RangeError("Malalang server port must be between 0 and 65535.");
  return {
    appDir: config.appDir ?? "src/app",
    outDir: config.outDir ?? ".malalang",
    server: { port, host: config.server?.host ?? "127.0.0.1" },
    experimental: { typedRoutes: config.experimental?.typedRoutes ?? false }
  };
}
