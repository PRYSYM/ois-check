#!/usr/bin/env node
// ois-check — fingerprint a file, key, domain, or text as OIS symbols.
//
// Imported via relative path so the CLI runs straight from a clone with no
// install. When published, this resolves to the "@ois/check" package instead.
import { check, CONTEXTS } from "../../check-core/src/index.js";
import { readFileSync, existsSync, statSync } from "node:fs";

const HELP = `ois-check — human-readable visual fingerprints

USAGE
  ois-check [input] [options]

  input            a string, a file path, or "-" for stdin.
                   If it is an existing file path, context defaults to "file".
                   Otherwise context defaults to "text".

OPTIONS
  -c, --context <ctx>   ${CONTEXTS.join(" | ")}   (default: auto)
  -l, --length <n>      symbols to emit, 1..8                (default: 6)
  -p, --pool <name>     full | clear | distinct             (default: distinct)
      --json            print the full result as JSON
  -h, --help            this help

EXAMPLES
  ois-check ./release.tar.gz
  ois-check -c domain example.com
  ois-check -c ssh-key ~/.ssh/id_ed25519.pub
  echo -n "hello" | ois-check -
  ois-check -c text -p full -l 5 "compare me"
`;

function parse(argv) {
  const o = { context: null, length: 6, pool: "distinct", json: false, input: undefined };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-h" || a === "--help") return { help: true };
    else if (a === "-c" || a === "--context") o.context = argv[++i];
    else if (a === "-l" || a === "--length") o.length = parseInt(argv[++i], 10);
    else if (a === "-p" || a === "--pool") o.pool = argv[++i];
    else if (a === "--json") o.json = true;
    else if (o.input === undefined) o.input = a;
    else { throw new Error("unexpected argument: " + a); }
  }
  return o;
}

function readStdin() {
  try { return new Uint8Array(readFileSync(0)); }
  catch { return new Uint8Array(0); }
}

async function main() {
  const o = parse(process.argv.slice(2));
  if (o.help || o.input === undefined && process.stdin.isTTY) {
    process.stdout.write(HELP);
    return;
  }

  let context = o.context;
  let input;

  if (o.input === "-" || o.input === undefined) {
    const bytes = readStdin();
    if (!context) context = "bytes";
    input = (context === "text" || context === "domain" || context === "ssh-key")
      ? new TextDecoder().decode(bytes) : bytes;
  } else if (!context && existsSync(o.input) && statSync(o.input).isFile()) {
    context = "file";
    input = new Uint8Array(readFileSync(o.input));
  } else if (context === "file") {
    input = new Uint8Array(readFileSync(o.input));
  } else if (context === "ssh-key" && existsSync(o.input)) {
    input = readFileSync(o.input, "utf8");
  } else {
    if (!context) context = "text";
    input = o.input;
  }

  const r = await check(input, { context, length: o.length, pool: o.pool });
  if (o.json) { process.stdout.write(JSON.stringify(r, null, 2) + "\n"); return; }
  process.stdout.write(`${r.symbols}\n${r.alias}\n${r.pool} · ${r.length} symbols · ~${r.bits} bits · ${r.context}\n`);
}

main().catch((e) => { process.stderr.write("ois-check: " + (e && e.message ? e.message : e) + "\n"); process.exit(1); });
