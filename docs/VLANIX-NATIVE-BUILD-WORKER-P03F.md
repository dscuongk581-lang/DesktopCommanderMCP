# P0.3F — Independent build worker enrollment / administrative handoff

Status: PROPOSAL_ONLY — not an enrollment, grant, signed mission, deployment or authorization to execute. This document complements P0.3A. It does not change the existing LAB recipe or HQ deployment HOLD. A rejected sandbox setup request is not permission to retry it using a different route.

## Immutable candidate
- Source commit: 60da0329749e629a7be491fff6ae6e9d7df6fa13
- package.json git blob: 8165a7ad1f31bad022df4b593071d5b9cc906410
- package-lock.json git blob: bb49e09899880d7266eee515eb6232849b25f1ee
- package.json SHA-256: ea89f4928c804dd1f3b6c7afbc1486810dd39bf7b90d5c7bbd925c1c5f0d22cf
- package-lock.json SHA-256: 1316e836c2c5b490bb955902de514f744269282fa12cb80e003bf7a00777fa0f
- Node >=22.12.0; pin actual runtime and npm versions plus toolchain hashes in the receipt.

## Proposed allocation
Independent non-production build workspace, one worker, dedicated non-root identity (not rescue/admin account), no sudo or Docker daemon access, no HQ credentials, no access to host home or production volumes. Initial proposal: 1 CPU, 1 GiB RAM, 15 min deadline, 8 GiB workspace quota; fail safely on exhaustion. Capacity and limit enforcement must be confirmed by administrator; adjust only via reviewed recipe revision. Build host and LAB runtime target may differ; do not enroll or route to any host inferred from this document.

## Two-stage recipe
1. Dependency provisioning: separately reviewed restricted egress to approved registry; pinned lock and integrity checks, npm ci --ignore-scripts --no-audit --no-fund. Review native binaries and any necessary install steps explicitly. Do not reuse operator npm credentials or caches. Produce a hashed dependency snapshot.
2. Build and verification: provisioned offline dependencies and fixed source, no network; npm run build, node --test test/test-vlanix-native.js, npm test. Run separately reviewed synthetic MCP smoke test (initialize, list tools, fixture read/write/search, benign process lifecycle, feedback and URL refusal). Do not publish raw stdio. Full regression may need a separate reviewed fixture runner; record skips and failures, never silently weaken tests.

## Enrollment gates (all mandatory)
G1 Administrator selects dedicated host, identity and approved isolation mechanism; explicit review of trust boundaries and capacity.
G2 Verify read-only source and dependency pins, approved toolchain, no secret mounts/environment, restricted writable workspace.
G3 Prove actual sandbox enforcement using harmless negative controls: host filesystem fixture inaccessible, non-root/effective caps verified, no privilege escalation, no production socket, outbound traffic denied in offline phase, bounded processes/memory/CPU/time/disk. Merely creating namespaces is not sufficient.
G4 Register exact fixed recipe via authorized administrative process; no arbitrary shell strings, URLs or node selectors accepted from caller. HQ signature, audience, expiry, non-replay and node binding required for future HQ-dispatched missions. Do not expand the current fixed LAB broker.
G5 Independent review/approval before execution; no automatic grant or signing. If using a separately authorized manual lab build, record its authority separately and do not claim Owner Binding or HQ-dispatched execution.
G6 Record real exit codes, test counts, unexpected network attempts, resource limits, source SHA, recipe digest, runtime versions, dependency snapshot digest, artifact digest, receipt time and actor/worker identity. Unsigned local evidence is not an HQ-verified signed receipt.

## Acceptance and rollback
Any denied capability, missing approval, failed negative control, hash mismatch, test failure, unexpected egress, missing evidence or timeout => HOLD. Stop isolated job and discard only its disposable workspace through the approved lifecycle. Keep previous services, routing, policies and credentials unchanged. A successful independent build is not authorization to deploy DC Native or grant Owner privileges.

Current state: source pin previously verified on an existing build candidate; dependency provisioning, sandbox enrollment, actual build, regression and MCP runtime acceptance NOT verified. The existing HQ authorization HOLD and LAB restrictions remain in force.
