import { useState } from 'react';
import { within, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SiteHeader from '@/components/SiteHeader';
import Sidebar from '@/components/Sidebar';
import { ThemeProvider } from '@/components/ThemeProvider';
import NotFound from '@/pages/NotFound';

function MenuHarness() {
  const [open, setOpen] = useState(false);
  const toggle = () => setOpen(value => !value);
  return <><div id="root"><main><button>Background action</button></main></div><Sidebar open={open} onToggle={toggle} onClose={() => setOpen(false)} showToggle={false} /><SiteHeader open={open} onToggle={toggle} /></>;
}

describe('portfolio navigation and recovery', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    const values = new Map<string,string>();
    Object.defineProperty(window, 'localStorage', { configurable: true, value: { getItem: (key:string) => values.get(key) ?? null, setItem: (key:string,value:string) => values.set(key,value) } });
  });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); document.body.removeAttribute('data-site-sidebar-open'); });

  it('searches inside the menu, and Escape clears the search before closing', async () => {
    render(<MemoryRouter><ThemeProvider><MenuHarness /></ThemeProvider></MemoryRouter>);
    const toggle = screen.getByRole('button', { name: 'Toggle menu' });
    fireEvent.click(toggle);
    expect(document.querySelector('main')).toHaveAttribute('inert');
    const search = screen.getByRole('button', { name: 'Search' });
    expect(search).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(search);
    const input = screen.getByRole('combobox', { name: 'Search the site' });
    fireEvent.change(input, { target: { value: 'Taiwan' } });
    expect((await screen.findAllByRole('option', { name: 'Leading AI Literacy Efforts in Taiwan' }, { timeout: 5000 }))[0]).toHaveAttribute('href', '/projects/fulbright-focus-group-sponsored-by-openai');
    const about = screen.getByRole('link', { name: 'About' });
    expect(about.closest('[inert]')).not.toBeNull();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(input).toHaveValue('');
    expect(search).toHaveAttribute('aria-expanded', 'true');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(search).toHaveAttribute('aria-expanded', 'false');
    expect(about.closest('[inert]')).toBeNull();
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(toggle).toHaveAttribute('aria-expanded', 'false'));
    expect(document.querySelector('main')).not.toHaveAttribute('inert');
  });

  it.each([['/photos', 'Photos'], ['/work', 'Work'], ['/projects/example', 'Work']])('offers real destination links and marks %s', (path, current) => {
    render(<MemoryRouter initialEntries={[path]}><ThemeProvider><Sidebar open onToggle={() => {}} onClose={() => {}} /></ThemeProvider></MemoryRouter>);
    expect(screen.getByRole('link', { name: 'Photos' })).toHaveAttribute('href', '/photos');
    expect(screen.getByRole('link', { name: 'Work' })).toHaveAttribute('href', '/work');
    expect(screen.getByRole('link', { name: current })).toHaveAttribute('aria-current', 'page');
    expect(screen.queryByRole('link', { name: 'Photo Map' })).not.toBeInTheDocument();
  });

  it('exposes a Home recovery link within the normal site shell', () => {
    render(<MemoryRouter><ThemeProvider><NotFound /></ThemeProvider></MemoryRouter>);
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    const pages = within(screen.getByRole('navigation', { name: 'Main pages' }));
    expect(pages.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
    for (const [name, href] of [['Work', '/work'], ['Photos', '/photos'], ['About', '/about']]) expect(pages.getByRole('link', { name })).toHaveAttribute('href', href);
    expect(screen.getByRole('button', { name: 'Toggle menu' })).toBeInTheDocument();
  });
});
