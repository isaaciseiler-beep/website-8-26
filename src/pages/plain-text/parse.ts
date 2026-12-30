/** Reads site.md into passages. Every character of the file stays in order, so the page's text is always the file. */
export type Token = { kind: 'mark' | 'word' | 'space' | 'url'; text: string; link?: number };
export type BlockKind = 'title' | 'heading' | 'text' | 'item' | 'stat' | 'meta' | 'year' | 'rule' | 'quote' | 'row' | 'rowhead' | 'rowline';
export type Block = { kind: BlockKind; tokens: Token[]; links: string[]; blanks: number; group: number; page: string; source: string };

const LINK = /\[([^\]]+)\]\(([^)]+)\)|(https?:\/\/[^\s)]+)/g;

function words(text: string, link?: number): Token[] {
  return (text.match(/\s+|\S+/g) ?? []).map((part): Token => ({ kind: /\s/.test(part) ? 'space' : 'word', text: part, link }));
}
const mark = (text: string, link?: number): Token => ({ kind: 'mark', text, link });

function inline(text: string, links: string[]): Token[] {
  const tokens: Token[] = [];
  let end = 0;
  for (const found of text.matchAll(LINK)) {
    tokens.push(...words(text.slice(end, found.index)));
    const link = links.push(found[2] ?? found[3]) - 1;
    if (found[3]) tokens.push({ kind: 'word', text: found[3], link });
    else tokens.push(mark('[', link), ...words(found[1], link), mark('](', link), { kind: 'url', text: found[2], link }, mark(')', link));
    end = found.index + found[0].length;
  }
  return [...tokens, ...words(text.slice(end))];
}

function read(source: string): Pick<Block, 'kind' | 'tokens' | 'links'> {
  const links: string[] = [];
  const as = (kind: BlockKind, tokens: Token[]) => ({ kind, tokens, links });
  if (source === '---') return as('rule', [mark(source)]);
  const heading = /^(#+ )(.*)$/.exec(source);
  if (heading) return as(heading[1].length < 4 ? 'title' : 'heading', [mark(heading[1]), ...words(heading[2])]);
  const year = /^(Year: )(.*)$/.exec(source);
  if (year) return as('year', [mark(year[1]), ...words(year[2])]);
  const canonical = /^(Canonical: )(\S+)$/.exec(source);
  if (canonical) return as('meta', [mark(canonical[1]), { kind: 'url', text: canonical[2], link: links.push(canonical[2]) - 1 }]);
  if (/^(Updated|Author): /.test(source)) return as('meta', [mark(source)]);
  if (/^\| -/.test(source)) return as('rowline', [mark(source)]);
  if (source.startsWith('|')) return as(source.startsWith('| Rank') ? 'rowhead' : 'row', source.split(/(\s*\|\s*)/).filter(Boolean).flatMap(part => part.includes('|') ? [mark(part)] : words(part)));
  if (source.startsWith('>')) return as('quote', source.split(/(^>[ \t]*|\n)/m).filter(Boolean).flatMap(part => /^(>|\n)/.test(part) ? [mark(part)] : words(part)));
  const stat = /^(- )(.+)(: )(\S{1,8})$/.exec(source);
  if (stat) return as('stat', [mark(stat[1]), ...words(stat[2]), mark(stat[3]), ...words(stat[4])]);
  if (source.startsWith('- ')) return as('item', [mark('- '), ...inline(source.slice(2), links)]);
  return as('text', inline(source, links));
}

export function parse(file: string): Block[] {
  const lines = file.replace(/\n+$/, '').split('\n');
  const blocks: Block[] = [];
  let group = 0;
  let page = '';
  for (let at = 0; at < lines.length;) {
    let source = lines[at++];
    while (source.startsWith('>') && lines[at]?.startsWith('>')) source += `\n${lines[at++]}`;
    let blanks = 0;
    while (at < lines.length && !lines[at]) { blanks += 1; at += 1; }
    const block = read(source);
    if (block.kind === 'title') page = '';
    // A new page's rule, title and dates belong together, and so does each heading with what it heads.
    if (blocks.length && (block.kind === 'rule' || block.kind === 'heading' || (block.kind === 'title' && blocks[blocks.length - 1].kind !== 'rule'))) group += 1;
    if (block.kind === 'meta' && block.links[0] && !page) {
      page = new URL(block.links[0]).pathname;
      for (let back = blocks.length - 1; back >= 0 && blocks[back].group === group; back -= 1) blocks[back].page = page;
    }
    if (source === '## Music') page = '/music';
    blocks.push({ ...block, blanks, group, page, source });
  }
  return blocks;
}
