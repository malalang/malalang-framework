# Malalang development roadmap

## Milestone 0.1 — Framework foundation
- [x] pnpm monorepo and TypeScript base config
- [x] Core configuration contracts
- [x] Static, dynamic and catch-all route matching
- [x] Vite file-system route discovery
- [x] CLI command skeleton
- [x] Basic project generator
- [ ] Install and validate the full workspace in CI

## Milestone 0.2 — Usable client framework
- [x] Browser navigation and route parameter delivery in the generated client runtime
- [x] Nested layout discovery and composition
- [x] Unit tests for route matching and filesystem discovery
- [ ] Loading/error boundaries and HMR integration tests
- [ ] Production build fixture tests

## Milestone 0.3 — Server foundation
- [x] Node HTTP runtime package for explicit route tables
- [x] Automatic API route discovery and development-server dispatch
- [x] Production API route bundling and Node start integration
- [x] Production static client hosting with SPA fallback
- [x] HTTP method dispatch, request parsing and response handling
- [ ] Middleware lifecycle and request-scoped context

## Milestone 0.4 — React server rendering
- [ ] SSR and hydration
- [ ] Streaming with Suspense
- [ ] Static generation
- [ ] Server/client module boundary checks

## Milestone 0.5 — Production ecosystem
- [ ] Cache and revalidation primitives
- [ ] Plugin API
- [ ] Node and Vercel adapters
- [ ] Security and performance test suites

A capability is considered implemented only after tests exercise its public behavior.
