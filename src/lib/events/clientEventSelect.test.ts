import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  CATALOG_EVENT_COLUMNS,
  PUBLIC_EVENT_SELECT_COLUMNS,
} from "@/lib/events/catalogEventColumns";

const SRC = path.resolve(process.cwd(), "src");
const PUBLIC_COLUMNS = new Set<string>(PUBLIC_EVENT_SELECT_COLUMNS);

function walk(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(full));
      continue;
    }
    if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.includes(".test.")) {
      files.push(full);
    }
  }
  return files;
}

function browserEventSources(): { file: string; source: string }[] {
  return walk(SRC)
    .map((file) => ({ file, source: readFileSync(file, "utf8") }))
    .filter(({ source }) => source.includes("@/utils/supabaseClient"))
    .filter(
      ({ source }) =>
        /\.from\(\s*['"]events['"]\s*\)/.test(source) || /\bevents\s*\(/.test(source)
    );
}

function statementWindow(source: string, start: number): string {
  const rest = source.slice(start, start + 800);
  const boundary = rest.search(/;|\n\s*\.from\(|\n\s*supabase\s*\.from\(/);
  return boundary === -1 ? rest : rest.slice(0, boundary);
}

function selectArguments(source: string): string[] {
  const args: string[] = [];
  const fromRe = /\.from\(\s*(['"])events\1\s*\)/g;
  let match: RegExpExecArray | null;
  while ((match = fromRe.exec(source))) {
    const window = statementWindow(source, match.index + match[0].length);
    const select = window.match(/\.select\(\s*([\s\S]*?)\)/);
    if (select) args.push(select[1].trim());
  }
  const embedRe = /\bevents\s*\(\s*([\s\S]*?)\)/g;
  while ((match = embedRe.exec(source))) {
    args.push(match[1].trim());
  }
  return args;
}

function columnsFromSelect(argument: string): string[] | "catalog" {
  if (argument === "columns") return "catalog";
  const quoted = argument.match(/^(['"`])([\s\S]*?)\1/);
  if (quoted) {
    return quoted[2]
      .split(",")
      .map((column) => column.trim())
      .filter(Boolean);
  }
  return argument
    .split(",")
    .map((column) => column.replace(/\/\*[\s\S]*?\*\//g, "").trim())
    .filter(Boolean);
}

describe("browser reads of public.events", () => {
  it("never selects every column or the organiser contact number", () => {
    const files = browserEventSources();
    expect(files.length).toBeGreaterThan(0);

    for (const { file, source } of files) {
      const relative = path.relative(SRC, file);
      for (const argument of selectArguments(source)) {
        const columns = columnsFromSelect(argument);
        if (columns === "catalog") {
          expect(CATALOG_EVENT_COLUMNS, relative).not.toContain("organizer_contact_phone");
          expect(CATALOG_EVENT_COLUMNS, relative).not.toContain("*");
          continue;
        }
        expect(columns, `${relative}: ${argument}`).not.toContain("*");
        expect(columns, relative).not.toContain("organizer_contact_phone");
        for (const column of columns) {
          expect(PUBLIC_COLUMNS.has(column), `${relative} selects ${column}`).toBe(true);
        }
      }
    }
  });
});
