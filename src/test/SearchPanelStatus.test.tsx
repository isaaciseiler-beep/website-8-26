import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { SearchResults } from '@/components/SidebarSearch';
import type { SearchGroup } from '@/lib/searchIndex';

afterEach(cleanup);

it('keeps one persistent status region through waiting, results, empty and closed states', () => {
  const groups: SearchGroup[] = [{ category: 'projects', label: 'Work', results: [{
    id: 'taiwan', category: 'projects', title: 'Taiwan', subtitle: '', description: '',
    href: '/projects/fulbright-focus-group-sponsored-by-openai', topics: [], tags: [], keywords: [], score: 1, reason: '',
  }] }];
  const props = { groups: [] as SearchGroup[], active: true, ready: false, onSelect: vi.fn() };
  const view = render(<MemoryRouter><SearchResults {...props}/></MemoryRouter>);
  const status = screen.getByRole('status');
  expect(status).toHaveTextContent('Searching…');
  view.rerender(<MemoryRouter><SearchResults {...props} groups={groups} ready/></MemoryRouter>);
  expect(screen.getByRole('status')).toBe(status);
  expect(status).toHaveTextContent('1 result available.');
  view.rerender(<MemoryRouter><SearchResults {...props} ready/></MemoryRouter>);
  expect(screen.getByRole('status')).toBe(status);
  expect(status).toHaveTextContent('No matches. Try a project, topic, or location.');
  expect(screen.getAllByRole('status')).toHaveLength(1);
  view.rerender(<MemoryRouter><SearchResults {...props} active={false} ready/></MemoryRouter>);
  expect(status).toBeEmptyDOMElement();
});
