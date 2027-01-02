import { render, screen, waitFor } from '@testing-library/react';
import { Component, type ReactNode, Suspense } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { lazyPart } from '@/lib/lazyPart';

class Caught extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  render() { return this.state.failed ? <p>Error page</p> : this.props.children; }
}
const show = (load: () => Promise<{ default: () => JSX.Element }>) => {
  const Part = lazyPart(load);
  render(<Caught><Suspense fallback={<p>Loading</p>}><Part /></Suspense></Caught>);
};
const gone = () => Promise.reject(new Error('Failed to fetch dynamically imported module'));
afterEach(() => { delete window.reloadOnce; });

it('asks again when a request is dropped', async () => {
  window.reloadOnce = vi.fn(() => true);
  show(vi.fn(() => Promise.resolve({ default: () => <p>Here</p> })).mockImplementationOnce(gone));
  await screen.findByText('Here', {}, { timeout: 3000 });
  expect(window.reloadOnce).not.toHaveBeenCalled();
});

it('reloads for files an update replaced, without showing an error first', async () => {
  window.reloadOnce = vi.fn(() => true);
  show(gone);
  await waitFor(() => expect(window.reloadOnce).toHaveBeenCalledOnce(), { timeout: 3000 });
  expect(screen.getByText('Loading')).toBeInTheDocument();
});

it('shows the error page when a reload has not helped', async () => {
  window.reloadOnce = () => false;
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  show(gone);
  await screen.findByText('Error page', {}, { timeout: 3000 });
});
