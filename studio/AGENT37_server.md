# AGENT37 — static review of `studio/server.py`

Scope: static review only (76 lines). No edit to `server.py`, no restart, no
request to the running server on 8321. Behaviour of stdlib
`translate_path` / server defaults verified locally on Python 3.11.9 by
instantiating the handler class without a socket.

Severities are calibrated for a loopback-only local dev server (nothing here
is remotely exploitable as bound — see F10 positive).

## Findings

### F1 — Medium — Whole workspace served, directory listing fallback, no auth / no Host check
`studio/server.py:10`, `:15`, `:67`, `:76`
`ROOT` is the workspace root (parent of `studio/`), and non-range GETs fall
through to `SimpleHTTPRequestHandler.do_GET()`, which serves *any* file under
ROOT and lists any directory under ROOT that has no `index.html`. There is no
authentication and no `Host` validation anywhere in `do_GET` (`:22-36`).
Consequences: (a) any local process / local user account can read every file
in the workspace tree, including anything sensitive checked in beside the
studio (documented intent at `:2-3`, but broader than the studio needs);
(b) the loopback bind does not stop DNS-rebinding — a page whose hostname
rebinds to 127.0.0.1 is same-origin with the server and can read responses.
Fix direction: serve only the directories the studio needs, disable
`list_directory`, and allowlist `Host` ∈ {`127.0.0.1`, `localhost`}.

### F2 — Medium — Range with `end < start` emits invalid 206 with negative/zero Content-Length
`studio/server.py:44-54`
`end` is clamped to `size-1` (`:45`) but never checked against `start`.
`bytes=500-400` on a 1000-byte file → `Content-Range: bytes 500-400/1000`,
`Content-Length: -99`, empty body (loop at `:60` never runs). `bytes=500-499`
→ `Content-Length: 0` with an invalid range. Correct response is 416.
Normal cases (open-ended `:44`, `end > size-1`, `start >= size` → 416 at
`:46-50`) are handled correctly.

### F3 — Medium-Low — Range serving: unhandled I/O errors and silent short body
`studio/server.py:39-65`
(a) `isfile`/`getsize` (`:39-43`) then `open` (`:57`) is a TOCTOU race: a file
deleted/replaced in between raises after headers are already sent (`:56`),
abruptly closing the connection.
(b) Client aborts mid-seek (routine for `<video>`) raise
`BrokenPipeError`/`ConnectionResetError` at `wfile.write` (`:64`) — uncaught,
thread dies with a traceback printed by socketserver despite `log_message`
suppression (`:69-70` hides access logs but not `handle_error` tracebacks).
(c) If the file shrinks mid-read, `break` at `:62-63` sends fewer bytes than
the declared `Content-Length` (`:54`). Wrap the copy loop in
`try/except (BrokenPipeError, ConnectionResetError, OSError)` and treat
short EOF as a truncated/aborted response.

### F4 — Low (conditional Medium) — No symlink/junction containment check; lexical traversal itself is OK
`studio/server.py:38-39`, `:67`
Positive: traversal via `..`, `%2e%2e`, `%5c..%5c`, `..%2f`, absolute drive
paths (`/C:/Windows/...`) is neutralised by stdlib `translate_path` —
verified on 3.11.9: `..`/curdir/drive-laden words are dropped and the result
always joins under `ROOT`. No lexical escape found.
Gap: nothing checks `realpath` containment before `open()` (`:57`) or
`super().do_GET()` (`:67`), so a symlink/junction placed inside ROOT pointing
outside would be followed transparently. None exists in the current tree
(scan found 0 links), so this is latent. Add a
`commonpath(realpath(p), realpath(ROOT))` assertion in both paths if links
are ever introduced.

### F5 — Low — Range grammar gaps fall back to full 200 body
`studio/server.py:40`, `:67`
Regex `bytes=(\d+)-(\d*)$` accepts only a single explicit-start range:
suffix ranges (`bytes=-500`), multi-ranges (`bytes=0-100,200-300`),
whitespace inside, and case variants (`Bytes=`) do not match and silently
fall through to a full-file 200. Spec-tolerable (invalid ranges may be
ignored) but suffix/multi-range clients lose seeking. Also an absurd digit
count (>4300 digits) makes `int()` at `:42` raise `ValueError` (3.11 limit),
dropping that connection. HEAD is not range-aware at all (no `do_HEAD`
override; inherited HEAD returns full-file headers), so HEAD probes under-report.

### F6 — Low — Range branch bypasses cache validators; stale-splice possible during re-encode
`studio/server.py:51-56` (vs stdlib `send_head` used at `:67`)
The 206 path emits no `Last-Modified`/`ETag` and ignores `If-Range` /
`If-Modified-Since`, while the full-file path honours `If-Modified-Since`.
If an encode file is rewritten while the studio is playing/seeking it, the
client can splice bytes from two versions of the file with no validator to
detect the change. Add `Last-Modified` (and honour `If-Range`) on 206s, or
at minimum include mtime+size so clients can detect replacement.

### F7 — Low — Duplicate `Accept-Ranges` header on every 206
`studio/server.py:18`, `:55`
`end_headers()` adds `Accept-Ranges: bytes` unconditionally, and the range
branch adds it again at `:55`, producing two identical header lines on 206
responses. Harmless for browsers, invalid-ish for strict parsers. Drop `:55`.

### F8 — Low/Info — `Cache-Control: no-cache` semantics on all responses
`studio/server.py:17-20`
`no-cache` is applied to everything (206s, 302, 416, errors, `/api/health`):
it means "store but revalidate", not "do not store" — if the intent is
"never serve a stale studio asset", `no-store` is the header meant. Combined
with F6, every range/seek is an unconditional network 206 (no validator
exists to revalidate against), so media seeking always re-reads from disk —
correct for freshness, wasteful for large encodes. No
`X-Content-Type-Options: nosniff`; inherited `Server` header discloses
Python version (`SimpleHTTP/0.6 Python/3.11.9`). All minor at loopback scope.

### F9 — Low — `/api/health`: path disclosure, hand-rolled JSON, unconditional ok
`studio/server.py:29-36`
(a) Response leaks the absolute workspace path (`ROOT`, `:30`) to any caller
(local process or rebound origin, cf. F1) — unnecessary info disclosure.
(b) JSON is built by concatenation escaping only `\`; a `"` or control char
in the path would corrupt it — use `json.dumps` (Windows forbids `"` in path
names, so latent). (c) `{"ok":true}` is unconditional: no check that ROOT
exists or `studio/index.html` is readable, so it is liveness only, not
readiness. (d) Exact match only: `/api/health/` and encoded variants fall
through to file serving (404), and HEAD on the route 404s via inherited
`do_HEAD`. Query strings are fine (`urlparse`, `:23`).

### F10 — Positive / Info — Binding is loopback-only; port argument unvalidated
`studio/server.py:74-76`
`ThreadingHTTPServer(('127.0.0.1', port), H)` — correctly not `0.0.0.0`.
IPv6 `::1` is not bound, so `localhost` clients depend on IPv4 fallback.
`int(sys.argv[1])` (`:74`) is unvalidated: non-numeric or out-of-range values
crash with a traceback before bind; port `0` would print `http://127.0.0.1:0/`
(`:75`) while actually using an ephemeral port. Validate 1–65535.

### F11 — Low — Redirect logic: exact-`/` only, query dropped, stdlib 301 inconsistency
`studio/server.py:24-28`
`/` → 302 `/studio/index.html` is safe (fixed target, no open redirect) and
temporary is appropriate. Gaps: query string on `/` is discarded
(`/?x=1` loses it); `//` and encoded-slash variants bypass the rule and land
in stdlib handling; `/studio` (no slash) gets a permanent 301 from
`send_head` (which does preserve the query) — a cached 301 can go stale if
the studio dir is renamed, unlike the 302 above. Range/HEAD on `/` are
ignored/inconsistent (HEAD → stdlib directory handling). Cosmetic-to-low.

### F12 — Low — Threading: unbounded threads, no timeouts, HTTP/1.0, small backlog
`studio/server.py:8`, `:13`, `:76`
`ThreadingHTTPServer` spawns a daemon thread per connection with no cap and
no socket timeout (handler `timeout` is `None` by default): a client that
connects and stalls — or reads a 1 MiB chunk (`:61`) very slowly — holds a
thread/FD indefinitely, and enough such clients exhaust resources. Local-only
scope keeps this low. Also: default `protocol_version` is HTTP/1.0 (no
keep-alive → a thread + connection per request, more churn under seeking),
and `request_queue_size=5` can reset connections under short bursts.
Positives: no shared mutable state (per-request file handle at `:57`, `ROOT`
read-only), so concurrent seeks are race-safe; `log_message` suppression
(`:69-70`) is fine for a dev tool but removes audit visibility — errors still
surface via F3 tracebacks.

## Summary by area

- Range: F2, F3, F5, F6 — normal single ranges correct; `end<start`, abort/
  truncation handling, and validators are the real defects.
- Traversal: F1, F4 — lexical `../` blocked by stdlib (verified); exposure is
  breadth of ROOT + listing + no Host check, and latent symlink following.
- Headers: F7, F8 — duplicate `Accept-Ranges`; `no-cache` ≠ `no-store`.
- Binding: F10 (+F1) — loopback correct; port unvalidated; no Host allowlist.
- `/api/health`: F9. Redirect: F11. Threading: F12 (+F3).
- No Critical/High findings at loopback-only scope. Top fixes: F2 (one-line
  `end < start` → 416), F3 (try/except around `:57-65`), F1 (narrow ROOT /
  disable listing / Host check).
