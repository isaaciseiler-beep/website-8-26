import { Fragment, memo, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import CopyButton from '@/components/CopyButton';
import type { Entry } from './entries';
import type { Block, Token } from './parse';

const local = (href: string) => href.replace(/^https:\/\/seiler\.page(?=\/)/, '');

/** Neighbouring tokens of the same link become one anchor. */
function linked(tokens: Token[], links: string[], draw: (token: Token, index: number) => ReactNode, anchor: (href: string, children: ReactNode, key: number, link: number) => ReactNode) {
  const out: ReactNode[] = [];
  for (let at = 0; at < tokens.length;) {
    const { link } = tokens[at];
    const from = at;
    while (at < tokens.length && tokens[at].link === link) at += 1;
    const parts = tokens.slice(from, at).map((token, index) => <Fragment key={index}>{draw(token, from + index)}</Fragment>);
    out.push(link === undefined ? <span key={from}>{parts}</span> : anchor(local(links[link]), parts, from, link));
  }
  return out;
}

const rawToken = (token: Token) => token.kind === 'word' ? <span data-word="">{token.text}</span> : token.kind === 'mark' ? <span className="file-mark">{token.text}</span> : token.text;

const Raw = memo(function Raw({ block }: { block: Block }) {
  return (
    <div className="file-raw">
      {linked(block.tokens, block.links,
        rawToken,
        (href, _, key, link) => {
          // The address is its own piece, so it alone can be cut short.
          const own = block.tokens.filter(token => token.link === link);
          const cut = own.findIndex(token => token.kind === 'url');
          const piece = (part: Token[]) => part.length > 0 && <span>{part.map((token, index) => <Fragment key={index}>{rawToken(token)}</Fragment>)}</span>;
          return <a key={key} href={href} data-link={link}>{cut < 0 ? piece(own) : <>{piece(own.slice(0, cut))}<span className="file-url file-mark">{own[cut].text}</span>{piece(own.slice(cut + 1))}</>}</a>;
        })}
      {'\n'}
    </div>
  );
});

/** The same words in the site's own type. It repeats the file for the eye only, so it is hidden from everything that reads. */
const SetType = memo(function SetType({ block }: { block: Block }) {
  const tokens = block.tokens.filter(token => token.kind === 'word' || token.kind === 'space');
  const word = (token: Token) => token.kind === 'space' ? ' ' : <span className="file-word">{token.text}</span>;
  const line = (part: Token[]) => linked(part, block.links, word, (href, children, key, link) => <a key={key} href={href} tabIndex={-1} data-link={link}>{children}</a>);
  if (block.kind === 'rule' || block.kind === 'rowline') return <i className="file-rule" />;
  if (block.kind === 'row' || block.kind === 'rowhead') {
    // A mark stands between cells.
    const cells: Token[][] = [];
    for (const token of block.tokens) { if (token.kind === 'mark') cells.push([]); else cells[cells.length - 1].push(token); }
    return <>{cells.slice(0, -1).map((cell, index) => <span key={index}>{line(cell)}</span>)}</>;
  }
  if (block.kind === 'stat') {
    const cut = block.tokens.findIndex(token => token.text === ': ');
    return <><span>{line(block.tokens.slice(1, cut))}</span><span>{line(block.tokens.slice(cut + 1))}</span></>;
  }
  if (block.kind === 'quote') {
    const cut = block.tokens.map(token => token.text.startsWith('\n')).lastIndexOf(true);
    const words = (part: Token[]) => line(part.filter(token => token.kind !== 'mark'));
    return <><span>{words(block.tokens.slice(0, cut))}</span><small>{words(block.tokens.slice(cut + 1))}</small></>;
  }
  return <>{line(tokens)}</>;
});

/** One line or paragraph of the file. Its height is always the raw text's, so nothing around it ever moves. */
export const FileBlock = memo(function FileBlock({ block, index, on, width, travels, entry }: { block: Block; index: number; on: boolean; width: number; travels: boolean; entry?: Entry }) {
  const root = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState(false);
  const [set, setSet] = useState(false);
  const [played, setPlayed] = useState(false);
  const [focused, setFocused] = useState<string>();
  if (on && !drawn) setDrawn(true);

  // Each word starts where it stands in the file. offsetLeft ignores transforms, so this holds even mid-flight.
  useLayoutEffect(() => {
    if (!travels || !drawn || !root.current) return;
    const from = root.current.querySelectorAll<HTMLElement>('[data-word]');
    const to = root.current.querySelectorAll<HTMLElement>('.file-word');
    const layer = root.current.querySelector<HTMLElement>('.file-set')!;
    // Words set in type take less room. The first width that needs no more lines than the file keeps the two in step.
    if (block.kind === 'text') {
      const rows = root.current.querySelector<HTMLElement>('.file-raw')!.offsetHeight;
      for (const share of ['86%', '90%', '94%', '100%']) { layer.style.width = share; if (layer.offsetHeight <= rows) break; }
    }
    const places = Array.from(to, (word, at) => {
      const raw = from[at];
      if (!raw) return null;
      return [
        raw.offsetLeft - layer.offsetLeft - word.offsetLeft,
        raw.offsetTop + raw.offsetHeight / 2 - layer.offsetTop - word.offsetTop - word.offsetHeight / 2,
        // A raw word that wraps reports its first line only, so the scale comes from the type, not the box.
        parseFloat(getComputedStyle(raw).fontSize) / parseFloat(getComputedStyle(word).fontSize),
      ];
    });
    places.forEach((place, at) => {
      if (!place) return;
      // A word that lands on another line would cross the ones between, so it fades in where it belongs.
      to[at].style.setProperty('--from', Math.abs(place[1]) > 14 ? 'none' : `translate(${place[0]}px, ${place[1]}px) scale(${place[2].toFixed(3)})`);
      to[at].style.setProperty('--wait', `${Math.min(at * 5, 110)}ms`);
    });
  }, [drawn, width, block, travels]);

  // The first frame shows the words still in the file, so there is something to travel from.
  useLayoutEffect(() => {
    if (!drawn || !travels) return;
    if (!on) { setSet(false); return; }
    let second = 0;
    const first = requestAnimationFrame(() => { second = requestAnimationFrame(() => { setSet(true); setPlayed(true); }); });
    return () => { cancelAnimationFrame(first); cancelAnimationFrame(second); };
  }, [drawn, on, travels]);

  return (
    <div ref={root} id={entry?.id} tabIndex={entry ? -1 : undefined} className="file-block" data-kind={block.kind} data-linked={block.links.length > 0 || undefined} data-index={index} data-set={(travels ? set : on) || undefined} data-played={played || undefined} data-focused={focused}
      onFocus={event => setFocused((event.target as HTMLElement).dataset.link)} onBlur={() => setFocused(undefined)}>
      <Raw block={block} />
      {block.blanks > 0 && <div className="file-blank">{'\n'.repeat(block.blanks)}</div>}
      {drawn && <div className="file-set" aria-hidden="true"><SetType block={block} /></div>}
      {entry && <div className="file-copy"><CopyButton text={entry.text} label={entry.name} /></div>}
    </div>
  );
});
