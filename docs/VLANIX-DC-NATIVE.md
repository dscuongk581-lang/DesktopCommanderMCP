# VLANIX DC Native — P0.2 candidate

Based on upstream Desktop Commander 0.3.4 (MIT); retain LICENSE and attribution.
Local stdio only. No HQ credentials, public MCP listener, or remote relay is introduced.

## Build and run in an isolated non-root lab

- Node.js >= 22.12.0. Provision locked dependencies with `npm ci --ignore-scripts` in a dedicated build environment; inspect and provision required native binaries separately.
- Run `npm run build`.
- Focused test: `node --test test/test-vlanix-native.js`.
- Upstream regression: `npm test`.
- Start: `node scripts/vlanix-native.mjs` with an MCP stdio client. Use a dedicated OS user and an empty, private HOME. Do not use upstream setup/remote/install commands for this candidate.

Native mode uses separate config path, disables known telemetry capture, skips upstream feature-flag fetch and cache, disables onboarding and startup Chrome provisioning, denies feedback tool and URL reads. It reuses the existing local engine. Upstream ordinary launch remains unchanged.

## Limits and acceptance

This is a source-level candidate, not a verified offline build or production-ready authorization boundary. Remote implementation remains in the tree; do not launch it. No claim that every transitive module or tool is network-free. Local commands, document rendering, and file operations can have additional side effects. Run worker under a dedicated non-root identity, isolated filesystem and network namespace with no external egress. Do not rely on environment flags or application directory/command filters as a sandbox. No root or production data during P0.2/P0.3.

P0.3 must verify initialize/tools/list, fixture file read/write/search and benign process start/read/stop, direct feedback rejection, URL read denial, no external connection attempts including startup and child processes, and full regression. Record build SHA and test evidence; verify the network guard itself with a negative control. Preserve upstream main. HQ authentication and node authorization are separate P0.4 gates; never publish raw stdio as a public HTTP shell.
