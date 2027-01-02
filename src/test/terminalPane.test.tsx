import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Link, MemoryRouter, useLocation } from 'react-router-dom';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import AskBox, { forgetConversation } from '@/components/AskBox';
import SiteChromeProvider from '@/components/SiteChromeProvider';
import { apps, details } from '@/lib/agentPages.mjs';
import { setupAsked, tileReply } from '@/lib/siteSetup';

const Where = () => <p data-testid="where">{useLocation().pathname}</p>;
const page = (path: string, pane = true) => render(
  <MemoryRouter initialEntries={[path]}><SiteChromeProvider>
    <Link to="/agents">Terminal</Link><Link to="/work">Work</Link><Where />
    {pane && <div className="home-pane"><div className="home-pane-inner"><AskBox /></div></div>}
  </SiteChromeProvider></MemoryRouter>,
);
const isOpen = () => document.body.hasAttribute('data-terminal-open');

describe('Terminal in the pane', () => {
  beforeAll(() => { Element.prototype.scrollTo ??= vi.fn(); });

  it('opens beside the page you are on, and closes', async () => {
    page('/about');
    fireEvent.click(screen.getByRole('link', { name: 'Terminal' }));
    const pane = await screen.findByRole('region', { name: 'Terminal' });
    expect(screen.getByTestId('where')).toHaveTextContent('/about');
    expect(pane.querySelectorAll('.terminal-block li')).toHaveLength(7);
    for (const { does } of apps) expect(screen.getByRole('link', { name: does })).toBeInTheDocument();
    for (const { name } of details) expect(screen.getByRole('button', { name })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close Terminal' }));
    expect(isOpen()).toBe(false);
  });

  it('sends the question of a tile and answers it without the AI, and never stacks copies', async () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    page('/about');
    const tap = async (name: string) => {
      fireEvent.click(screen.getByRole('link', { name: 'Terminal' }));
      await screen.findByRole('region', { name: 'Terminal' });
      fireEvent.click(screen.getByRole('button', { name }));
      expect(isOpen()).toBe(false);
    };
    for (const { name, text } of details) { await tap(name); await screen.findByText(text, {}, { timeout: 5000 }); }
    const log = screen.getByRole('log');
    // Files was last, so it isn't asked again. MCP was further up, so it moves down.
    await tap('Files');
    await tap('MCP');
    await waitFor(() => expect(log.querySelector('.ask-row:last-child')).toHaveTextContent('Connect your AI to this site'), { timeout: 5000 });
    for (const { ask, text } of details) for (const words of [ask, text]) expect(within(log).getAllByText(words)).toHaveLength(1);
    // The follow-up has one right answer, so it doesn't need the AI either.
    const field = screen.getByRole('textbox');
    fireEvent.change(field, { target: { value: 'how do I add it to Codex?' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(await within(log).findByText('codex mcp add isaac --url https://seiler.page/mcp', {}, { timeout: 5000 })).toBeInTheDocument();
    expect(fetcher).not.toHaveBeenCalled();
    fireEvent.click(within(log).getAllByRole('button', { name: 'Back' }).at(-1)!);
    expect(isOpen()).toBe(true);
    cleanup();
    forgetConversation();
    vi.unstubAllGlobals();
  }, 30000);

  it('opens from its own address, at the part the link names, and goes away on the next page', async () => {
    page('/agents#api');
    expect(await screen.findByText('Is there an API?')).toBeInTheDocument();
    expect(isOpen()).toBe(false);
    cleanup();
    forgetConversation();
    page('/agents');
    await screen.findByRole('region', { name: 'Terminal' });
    fireEvent.click(screen.getByRole('link', { name: 'Work' }));
    await waitFor(() => expect(isOpen()).toBe(false));
  });

  it('brings a pane to a page that has none, and never leaves that page', async () => {
    page('/photos', false);
    const pane = () => document.querySelector('.visiting');
    fireEvent.click(screen.getByRole('link', { name: 'Terminal' }));
    await screen.findByRole('region', { name: 'Terminal' });
    expect(screen.getByTestId('where')).toHaveTextContent('/photos');
    fireEvent.click(screen.getByRole('button', { name: 'Files' }));
    expect(isOpen()).toBe(false);
    expect(pane()).not.toHaveAttribute('data-leaving');
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(pane()).toBeNull());
    expect(screen.getByTestId('where')).toHaveTextContent('/photos');
  });

  it('gives its place to the conversation', async () => {
    page('/agents');
    await screen.findByRole('region', { name: 'Terminal' });
    const field = screen.getByRole('textbox');
    fireEvent.change(field, { target: { value: 'hello' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(isOpen()).toBe(false);
  });
});

it('answers setup questions only when they are about this site', () => {
  const mcp = tileReply('mcp');
  expect(setupAsked('How do I add it to Claude Code?', mcp)?.copy).toMatch(/^claude mcp add/);
  expect(setupAsked('what about grok build', mcp)?.link?.href).toMatch(/^cursor:/);
  expect(setupAsked('How do I install it in Codex?', tileReply('other'))?.copy).toMatch(/skills add .* codex/);
  expect(setupAsked('how do I connect the MCP server to Claude?')?.link?.label).toBe('Add to Claude');
  for (const { id, ask } of details) expect(setupAsked(ask)?.id).toBe(id);
  for (const question of ['How do I use Codex?', 'How does Isaac use Claude Code?', 'Does Isaac like Cursor?', 'What is an MCP server?']) expect(setupAsked(question)).toBeUndefined();
  expect(setupAsked('How does Isaac use Claude Code?', mcp)).toBeUndefined();
});
