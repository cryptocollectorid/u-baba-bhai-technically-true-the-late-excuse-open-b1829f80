// Technically True: The Late Excuse Open — make.fun bounty entry.
// Writes one line (1-180 chars) to /output/entry.txt, falling back to
// ./output/entry.txt when /output is not writable (local runs).
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const ENTRY =
  "Sorry I'm late — relativity is on my side: moving faster slowed my clock, so I genuinely experienced less of this delay than you did.";

function validate(entry: string): void {
  const fail = (msg: string): never => {
    throw new Error(`invalid entry: ${msg}`);
  };
  if (entry.length === 0) fail("empty");
  if ([...entry].length > 180) fail(`too long: ${[...entry].length} code points > 180`);
  if (/[\r\n]/.test(entry)) fail("must be a single line");
  if (entry.includes("\t")) fail("must not contain tabs");
  if (entry.includes("  ")) fail("must not contain double spaces");
  if (entry !== entry.trim()) fail("must not have leading/trailing whitespace");
  if (!entry.endsWith(".")) fail("must end with a period");
  // One sentence: no sentence-ending punctuation before the final period.
  if (/[.!?]\s/.test(entry.slice(0, -1))) fail("must be a single sentence");
}

async function writeEntry(): Promise<string> {
  validate(ENTRY);
  const candidates = ["/output/entry.txt", join(process.cwd(), "output", "entry.txt")];
  let lastError: unknown;
  for (const target of candidates) {
    try {
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, ENTRY + "\n", "utf8");
      return target;
    } catch (err) {
      lastError = err;
      console.error(`could not write ${target}: ${(err as Error).message}`);
    }
  }
  throw lastError instanceof Error ? lastError : new Error("could not write entry anywhere");
}

async function verifyWritten(target: string): Promise<void> {
  // Read back and require an exact byte-for-byte match with ENTRY + "\n",
  // so a truncated or mangled write can never pass silently.
  const written = await readFile(target, "utf8");
  if (written !== ENTRY + "\n") {
    throw new Error(
      `read-back mismatch at ${target}: expected ${JSON.stringify(ENTRY + "\n")}, got ${JSON.stringify(written)}`,
    );
  }
  const codePoints = [...ENTRY].length;
  const bytes = Buffer.byteLength(ENTRY, "utf8");
  console.error(
    `verified ${target}: ${codePoints} code points (${bytes} UTF-8 bytes), limit 180, headroom ${180 - codePoints}`,
  );
}

try {
  const target = await writeEntry();
  await verifyWritten(target);
  console.error(`wrote entry to ${target}`);
} catch (err) {
  console.error(`fatal: ${(err as Error).message}`);
  process.exit(1);
}
