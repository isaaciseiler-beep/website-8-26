import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Link, MemoryRouter, useLocation } from 'react-router-dom';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import AskBox from '@/components/AskBox';
import SiteChromeProvider from '@/components/SiteChromeProvider';
import { apps, details } from '@/lib/agentPages.mjs';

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
    expect(pane.querySelectorAll('.terminal-grid li')).toHaveLength(9);
    for (const { does } of apps) expect(screen.getByRole('link', { name: does })).toBeInTheDocument();
    for (const { name } of details) expect(screen.getByRole('button', { name })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close Terminal' }));
    expect(isOpen()).toBe(false);
  });

  it('opens from its own address, at the part the link names, and goes away on the next page', async () => {
    page('/agents#api');
    expect(await screen.findByRole('heading', { name: 'API' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: 'Work' }));
    await waitFor(() => expect(isOpen()).toBe(false));
  });

  it('follows the link where there is no pane', () => {
    page('/photos', false);
    fireEvent.click(screen.getByRole('link', { name: 'Terminal' }));
    expect(screen.getByTestId('where')).toHaveTextContent('/agents');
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
