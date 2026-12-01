import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const ROAST_LINE =
  "We automated the job with AI, then hired six prompt engineers, two fact-checkers, and one human whose entire job is apologizing for it.";

const DEFAULT_OUTPUT_PATH = "/output/entry.txt";
const MAX_GATE_CHARS = 160;
const EXPECTED_LINE_CHARS = 135;
const EXPECTED_PAYLOAD_BYTES = 136;

function resolveOutputPath(argv: readonly string[]): string {
  const outFlagIndex = argv.indexOf("--out");
  if (outFlagIndex !== -1 && argv[outFlagIndex + 1]) {
    return argv[outFlagIndex + 1];
  }
  return DEFAULT_OUTPUT_PATH;
}

function buildPayload(line: string): Buffer {
  const trimmed = line.trim();
  if (trimmed.length === 0) {
    throw new Error("Entry line must not be empty or whitespace-only.");
  }
  if (/[\r\n]/.test(line)) {
    throw new Error("Entry line must be a single line with no embedded newlines.");
  }
  if (line.length > MAX_GATE_CHARS) {
    throw new Error(`Entry exceeds gate limit of ${MAX_GATE_CHARS} characters (got ${line.length}).`);
  }
  if (line.length !== EXPECTED_LINE_CHARS) {
    throw new Error(`Expected exact ${EXPECTED_LINE_CHARS}-character line (got ${line.length}).`);
  }
  const payload = Buffer.from(`${line}\n`, "utf8");
  if (payload.byteLength !== EXPECTED_PAYLOAD_BYTES) {
    throw new Error(`Expected ${EXPECTED_PAYLOAD_BYTES} UTF-8 bytes (got ${payload.byteLength}).`);
  }
  return payload;
}

function writeAndVerify(outputPath: string, payload: Buffer): void {
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, payload, { mode: 0o644 });
  const written = readFileSync(outputPath);
  if (!written.equals(payload)) {
    throw new Error(`Post-write verification failed for ${outputPath}.`);
  }
}

function main(): void {
  const outputPath = resolveOutputPath(process.argv.slice(2));
  const payload = buildPayload(ROAST_LINE);
  writeAndVerify(outputPath, payload);
}

main();
