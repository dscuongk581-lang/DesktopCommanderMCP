# VLANIX Native Mission Contract — P0.7B (draft LAB only)

Status: proposal for admission-only integration; not an enrolled or deployed HQ service.

The existing LAB pattern is a signed envelope with payload_b64 and signature_b64, Ed25519 verification over exact payload bytes, canonical JSON, bounded lifetime, node/action/scope checks, and durable replay protection. Native admission must remain separate from execution.

## Proposed first capability

Only release.describe under lab-read, adapter dc-native. Return release metadata from locally pinned, administrator-approved release state; no user path, command, URL, arbitrary tool dispatch, mutation, or production privileges. A successful admission is not proof that execution occurred.

Envelope: exactly payload_b64 and signature_b64, canonical standard Base64; payload at most 4096 bytes and signature exactly 64 bytes. The verifier uses an independently enrolled public key, never one supplied by the caller.

Payload fields: version (integer 1), mission_id (native- followed by 24 lowercase hex characters), nonce (32 lowercase hex characters), issued_at, expires_at (integer Unix seconds), node, adapter, action, scope, args. JSON encoded UTF-8 with keys sorted, compact separators, duplicate keys forbidden. Require positive lifetime at most 60 seconds, at most 5 seconds future issue skew, and now strictly before expiry. Node must equal local enrollment; adapter dc-native; action release.describe; scope lab-read. Args must contain exactly release (pinned 40-hex commit) and manifest_sha256 (pinned 64-hex digest). No paths or caller-supplied policy. Clock and pinned values come only from local trusted configuration.

## Admission sequence

1. Bound and parse envelope; validate the exact signature with enrolled public key.
2. Validate canonical payload, version, time, node, action, scope and release binding.
3. Atomically reserve mission_id and nonce in broker-owned durable SQLite with unique constraints, WAL and FULL synchronous mode. Any failure denies admission. Never automatically replay an admitted mission after a crash.
4. Future implementation may return bounded read-only release metadata via a separately authorized adapter. Admission prototype does not execute or dispatch anything.

## Gates

Synthetic tests must cover valid envelope, altered bytes, wrong key, duplicate ID/nonce, durable replay across reopening, wrong node/action/adapter/scope, wrong release/manifest, unknown fields, time bounds, malformed Base64, noncanonical JSON, duplicate keys and rejected mission not consuming replay state. Live HQ key enrollment, trusted clock, broker-owned ledger permissions, concurrency, crash behavior, independent receipt verification, OAuth Owner authorization, audience and introspection remain separate gates. Do not expose arbitrary terminal or install a public listener. Existing production HOLD remains in force.

No real key, token, machine identifier, network address, or private configuration is included in this document.
