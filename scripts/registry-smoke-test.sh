#!/usr/bin/env bash
#
# Registry consume smoke test -- the single most valuable gate in this repo.
#
# It is the ONLY check that exercises the real distribution path: build the
# registry, serve it, install every item into a clean project with the shadcn
# CLI, and typecheck the result. Nothing else catches a malformed registry item,
# a missing registryDependency, or a broken import alias before a consumer does.
#
# It has already caught two real defects:
#   - components installed without lib/utils.ts (undeclared registryDependency)
#   - an `interface ... extends` collision with the native `prefix` attribute
#
# It checks WHERE each file lands as well as whether the result compiles. An
# install that drops every pattern into the consumer's ui/ typechecks perfectly
# -- shadcn rewrites the imports to match wherever it decided to put the file --
# so a clean tsc is no evidence that a file is in the right directory. That is
# how 71 mis-targeted items reached a consumer. Both consumer shapes below
# assert the destination of every file against the target the registry declares.
#
# Usage: scripts/registry-smoke-test.sh
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WWW="$ROOT/apps/www"
PORT="${SMOKE_PORT:-4599}"
WORKDIR="$(mktemp -d)"
VIPDIR="$WORKDIR.vendored"
SERVER_PID=""

cleanup() {
  [ -n "$SERVER_PID" ] && kill "$SERVER_PID" 2>/dev/null || true
  rm -rf "$WORKDIR" "$VIPDIR"
}
trap cleanup EXIT

echo "==> Building tokens and registry"
pnpm --filter @vianova/tokens build >/dev/null
(cd "$WWW" && pnpm registry:build >/dev/null)

# Fail loudly on a stale server from an interrupted run: otherwise the install
# step silently talks to the old registry and the failure looks like a code bug.
if lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then
  echo "ERROR: port $PORT is already in use (likely a server left by an interrupted run)." >&2
  echo "       Free it with: pkill -f \"http.server $PORT\"   — or set SMOKE_PORT to another port." >&2
  exit 1
fi

echo "==> Serving registry on :$PORT"
(cd "$WWW/public" && python3 -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1) &
SERVER_PID=$!
for _ in $(seq 1 30); do
  curl -sf "http://127.0.0.1:$PORT/r/registry.json" >/dev/null 2>&1 && break
  curl -sf "http://127.0.0.1:$PORT/r/button.json" >/dev/null 2>&1 && break
  sleep 0.5
done

# Every registry:ui / registry:lib item, derived -- never hand-listed.
ITEMS="$(python3 -c "
import json,sys
d=json.load(open('$WWW/registry.json'))
print(' '.join('@vianova/'+i['name'] for i in d['items'] if i['type']!='registry:theme'))
")"
THEME="$(python3 -c "
import json
d=json.load(open('$WWW/registry.json'))
print(next(('@vianova/'+i['name'] for i in d['items'] if i['type']=='registry:theme'), ''))
")"
echo "    items: $ITEMS"

echo "==> Scaffolding a clean consumer"
cd "$WORKDIR"
mkdir -p app lib
cat > package.json <<'JSON'
{ "name": "registry-smoke", "version": "0.0.0", "private": true, "type": "module" }
JSON
cat > tsconfig.json <<'JSON'
{
  "compilerOptions": {
    "target": "ES2022", "lib": ["DOM","DOM.Iterable","ES2022"],
    "jsx": "preserve", "module": "ESNext", "moduleResolution": "Bundler",
    "strict": true, "noEmit": true, "esModuleInterop": true, "skipLibCheck": true,
    "allowJs": true, "isolatedModules": true, "resolveJsonModule": true,
    "baseUrl": ".", "paths": { "@/*": ["./*"] }
  },
  "include": ["**/*.ts", "**/*.tsx"]
}
JSON
cat > components.json <<JSON
{
  "\$schema": "https://ui.shadcn.com/schema.json",
  "style": "new-york", "rsc": true, "tsx": true,
  "tailwind": { "config": "", "css": "app/globals.css", "baseColor": "neutral", "cssVariables": true },
  "iconLibrary": "lucide",
  "aliases": { "components": "@/components", "ui": "@/components/ui", "lib": "@/lib", "hooks": "@/hooks", "utils": "@/lib/utils" },
  "registries": { "@vianova": "http://127.0.0.1:$PORT/r/{name}.json" }
}
JSON
printf '@import "tailwindcss";\n' > app/globals.css

echo "==> Installing every registry item"
# shellcheck disable=SC2086
npx --yes shadcn@latest add $ITEMS --yes >/dev/null
[ -n "$THEME" ] && npx --yes shadcn@latest add "$THEME" --yes >/dev/null

echo "==> Asserting every file landed where the registry says"
python3 - "$WWW/registry.json" "$WORKDIR" <<'PYPATHS'
import json, os, re, sys

# The consumer scaffolded above, exactly as its components.json declares it.
ALIAS_DIRS = {"components": "components", "ui": "components/ui", "lib": "lib", "hooks": "hooks"}

registry, root = sys.argv[1], sys.argv[2]
items = json.load(open(registry))["items"]

expected, problems = {}, []
for item in items:
    if item["type"] == "registry:theme":
        continue
    for f in item.get("files", []):
        target = f.get("target")
        if not target:
            problems.append(
                f"{item['name']}: {f['path']} declares no `target`, so shadcn guesses "
                f"the destination from its type and flattens the directory away"
            )
            continue
        m = re.match(r"^@(components|ui|lib|hooks)/(.+)$", target)
        if not m:
            problems.append(
                f"{item['name']}: target {target!r} is not alias-relative -- it must start "
                f"@components/, @ui/, @lib/ or @hooks/, or it resolves against the "
                f"consumer's project root and hardcodes our directory names"
            )
            continue
        # Derived from the source path, not from the generator's table: that way a
        # mapping which is merely self-consistent -- a pattern declaring @ui/, say,
        # which installs and compiles exactly as the old flattening bug did -- still
        # fails here. A new directory under registry/vianova/ gets its own
        # subdirectory under the components alias, as patterns/ and product/ do.
        src = re.match(r"^registry/vianova/([^/]+)/(.+)$", f["path"])
        if not src:
            problems.append(f"{item['name']}: file {f['path']} is not under registry/vianova/")
            continue
        src_dir, src_rest = src.groups()
        want = (f"@{src_dir}/{src_rest}" if src_dir in ("ui", "lib", "hooks")
                else f"@components/{src_dir}/{src_rest}")
        if target != want:
            problems.append(
                f"{item['name']}: {f['path']} declares target {target!r} but this repo keeps "
                f"it in {src_dir}/, so it must install to {want!r}"
            )
            continue
        alias, rest = m.groups()
        expected[os.path.normpath(os.path.join(ALIAS_DIRS[alias], rest))] = item["name"]

if problems:
    sys.exit("FAIL: registry items do not state where they install:\n  " + "\n  ".join(problems))

landed = set()
for dirpath, dirnames, filenames in os.walk(root):
    dirnames[:] = [d for d in dirnames if d != "node_modules"]
    for name in filenames:
        if name.endswith((".ts", ".tsx")):
            landed.add(os.path.relpath(os.path.join(dirpath, name), root))

missing = sorted(set(expected) - landed)
stray = sorted(landed - set(expected))
if missing or stray:
    out = ["FAIL: installed files are not where the registry says they go."]
    if missing:
        out.append("  declared, but nothing arrived there:")
        out += [f"    {p}   <- {expected[p]}" for p in missing]
    if stray:
        out.append("  arrived, but no item declares that path:")
        out += [f"    {p}" for p in stray]
    sys.exit("\n".join(out))

print(f"    paths OK: {len(expected)} files, each at the path its own item declares")
PYPATHS

echo "==> Asserting the theme delivered both modes"
python3 - <<'PY'
import re, sys
css = open("app/globals.css").read()
for sel in (":root", ".dark"):
    if not re.search(re.escape(sel) + r"\s*\{", css):
        sys.exit(f"FAIL: theme did not emit a {sel} block")
for var in ("--primary", "--origin", "--chart-1"):
    if css.count(var + ":") < 2:
        sys.exit(f"FAIL: {var} is not defined in both light and dark")
print("    theme OK: light + dark blocks present")
PY

# A second consumer, shaped like the VIP Solutions prototype: it vendors our
# tree verbatim, so its `ui` alias sits INSIDE its `components` alias. That
# nesting is what made the missing targets expensive -- every pattern and
# product component arrived a second time under registry/vianova/ui/, next to
# the copies already there. A dry run reports resolved destinations without
# writing a file or installing a dependency, so asserting this shape costs
# seconds.
echo "==> Asserting the same for a consumer that vendors our tree (dry run)"
mkdir -p "$VIPDIR/app"
cd "$VIPDIR"
cat > package.json <<'JSON'
{ "name": "registry-smoke-vendored", "version": "0.0.0", "private": true, "type": "module" }
JSON
cat > tsconfig.json <<'JSON'
{ "compilerOptions": { "baseUrl": ".", "paths": { "@/*": ["./*"] } } }
JSON
cat > components.json <<JSON
{
  "\$schema": "https://ui.shadcn.com/schema.json",
  "style": "new-york", "rsc": true, "tsx": true,
  "tailwind": { "config": "", "css": "app/globals.css", "baseColor": "neutral", "cssVariables": true },
  "iconLibrary": "lucide",
  "aliases": {
    "components": "@/registry/vianova",
    "ui": "@/registry/vianova/ui",
    "lib": "@/registry/vianova/lib",
    "hooks": "@/registry/vianova/hooks",
    "utils": "@/registry/vianova/lib/utils"
  },
  "registries": { "@vianova": "http://127.0.0.1:$PORT/r/{name}.json" }
}
JSON
printf '@import "tailwindcss";\n' > app/globals.css

# shellcheck disable=SC2086
npx --yes shadcn@latest add $ITEMS --yes --dry-run > dry-run.txt 2>&1 || {
  echo "FAIL: the dry run did not complete. See below." >&2
  tail -40 dry-run.txt >&2
  exit 1
}

python3 - "$WWW/registry.json" dry-run.txt <<'PYVIP'
import json, os, re, sys

# This consumer's components.json, as written above.
ALIAS_DIRS = {
    "components": "registry/vianova",
    "ui": "registry/vianova/ui",
    "lib": "registry/vianova/lib",
    "hooks": "registry/vianova/hooks",
}

registry, report = sys.argv[1], sys.argv[2]

expected = {}
for item in json.load(open(registry))["items"]:
    if item["type"] == "registry:theme":
        continue
    for f in item.get("files", []):
        alias, rest = re.match(r"^@([a-z]+)/(.+)$", f["target"]).groups()
        expected[os.path.normpath(os.path.join(ALIAS_DIRS[alias], rest))] = item["name"]

# "  + registry/vianova/patterns/tool-band.tsx   create", minus the colour codes.
plain = re.sub(r"\x1b\[[0-9;]*m", "", open(report).read())
planned = set(re.findall(r"([A-Za-z0-9_@./-]+\.tsx?)\s+(?:create|overwrite|update|unchanged)", plain))

if not planned:
    sys.exit("FAIL: the dry run reported no files -- the report format changed:\n" + plain[-2000:])

missing = sorted(set(expected) - planned)
stray = sorted(planned - set(expected))
if missing or stray:
    out = ["FAIL: a consumer that vendors our tree would not get the declared layout."]
    if missing:
        out.append("  declared, but not planned for that path:")
        out += [f"    {p}   <- {expected[p]}" for p in missing]
    if stray:
        out.append("  planned, but no item declares that path:")
        out += [f"    {p}" for p in stray]
    sys.exit("\n".join(out))

print(f"    paths OK: {len(expected)} files, nested `ui` alias and all")
PYVIP
cd "$WORKDIR"

echo "==> Installing peer dependencies"
npm i --silent --no-audit --no-fund \
  react@^19 react-dom@^19 @types/react@^19 @types/react-dom@^19 typescript@^5.7 \
  @radix-ui/react-slot @radix-ui/react-select class-variance-authority \
  clsx tailwind-merge lucide-react >/dev/null 2>&1

echo "==> Typechecking the consumer"
if npx tsc --noEmit; then
  echo
  echo "PASS: every registry item installs into a clean project and typechecks."
else
  echo
  echo "FAIL: the installed components do not compile. See errors above."
  exit 1
fi
