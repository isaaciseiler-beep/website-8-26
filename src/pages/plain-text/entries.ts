import type { Block } from './parse';

export type Entry = { index: number; id: string; name: string; text: string; parts: Entry[] };

const slug = (name: string) => name.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const nameOf = (block: Block) => block.source.replace(/^#+ /, '');
const cut = (blocks: Block[]) => blocks.map(block => block.source + '\n'.repeat(block.blanks + 1)).join('').replace(/\n+(---\n+)?$/, '\n');

/** The pages of the file and the parts of each, with the exact Markdown each one covers. */
export function outline(blocks: Block[]): Entry[] {
  const seen = new Map<string, number>();
  const entry = (index: number, end: number, prefix = ''): Entry => {
    const base = prefix + slug(nameOf(blocks[index]));
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return { index, id: count > 1 ? `${base}-${count}` : base, name: nameOf(blocks[index]), text: cut(blocks.slice(index, end)), parts: [] };
  };
  const titles = blocks.flatMap((block, index) => block.source.startsWith('## ') ? [index] : []);
  return titles.map((start, at) => {
    const end = titles[at + 1] ?? blocks.length;
    const page = entry(start, end);
    const parts = blocks.flatMap((block, index) => index > start && index < end && block.kind === 'heading' ? [index] : []);
    page.parts = parts.map((index, order) => entry(index, parts[order + 1] ?? end, `${page.id}-`));
    return page;
  });
}
