/**
 * The letter of news on the title (owner, 15/12): CHANGELOG.md and
 * CHANGELOG.en.md, at the repository's root, read at build time and split
 * into one section per version, so a new entry in the file shows in the game
 * without a code change. The parser comes from the Prestes
 * (apps/game/src/ui/menu/changelog.ts, AGPL-3.0, same author; docs/REUSE.md).
 *
 * Pure: the node tests read it, and version-notes.ts draws what it gives.
 */

/** One line of a version's notes: a plain paragraph, a group title or a list entry. */
export interface ChangelogLine {
  kind: 'text' | 'group' | 'item';
  text: string;
}

export interface ChangelogVersion {
  /** "Alfa 0.1.0". */
  version: string;
  /** "13 de dezembro de 2026", or empty when the heading has no date. */
  date: string;
  lines: readonly ChangelogLine[];
}

/** Bold, italics, code and link marks off; the words stay. */
export function plain(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1$2')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .trim();
}

function splitHeading(heading: string): { version: string; date: string } {
  const match = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(heading);
  if (!match) return { version: plain(heading), date: '' };
  return { version: plain(match[1] ?? ''), date: plain(match[2] ?? '') };
}

/**
 * Every `## ` heading of the file is a version, in the file's order (newest
 * first). Text before the first heading (the file's preface) is left out. A
 * line that only holds bold text is a group title; `- ` starts a list entry
 * and indented lines carry it on; other lines join into paragraphs.
 */
export function parseChangelog(markdown: string): ChangelogVersion[] {
  const versions: ChangelogVersion[] = [];
  let current: { version: string; date: string; lines: ChangelogLine[] } | null = null;
  // The paragraph or entry still taking lines.
  let open: ChangelogLine | null = null;

  for (const raw of markdown.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trimEnd();
    const heading = /^##\s+(.+)$/.exec(line);
    if (heading) {
      current = { ...splitHeading(heading[1] ?? ''), lines: [] };
      versions.push(current);
      open = null;
      continue;
    }
    if (!current) continue;
    const trimmed = line.trim();
    if (trimmed === '' || /^-{3,}$/.test(trimmed) || /^#/.test(trimmed)) {
      open = null;
      continue;
    }
    const item = /^[-*]\s+(.*)$/.exec(trimmed);
    if (item && !/^\s/.test(line)) {
      open = { kind: 'item', text: plain(item[1] ?? '') };
      current.lines.push(open);
      continue;
    }
    const group = /^\*\*([^*]+)\*\*:?$/.exec(trimmed);
    if (group) {
      current.lines.push({ kind: 'group', text: plain(group[1] ?? '') });
      open = null;
      continue;
    }
    if (open) {
      open.text = `${open.text} ${plain(trimmed)}`;
      continue;
    }
    open = { kind: 'text', text: plain(trimmed) };
    current.lines.push(open);
  }
  return versions;
}

/** Breaks `text` into lines no wider than `width`, by whole words (a word wider than that gets a line of its own). */
export function wrapWords(text: string, width: number, measure: (s: string) => number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next) > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * The seal on the envelope: the version last read is not this one. A first
 * visit with nothing saved has no news to read, so it counts as read.
 */
export function hasNews(read: string | null, version: string, saved: boolean): boolean {
  if (read === null) return saved;
  return read !== version;
}
