import { albumPhotos, albums, featuredPhotos } from '@/lib/photoAlbums';
import { photoText } from '../../server/photo-text';
import { CallToolResultSchema } from '@modelcontextprotocol/sdk/types.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createPortfolioMcpServer, PORTFOLIO_APP_URI } from '../../api/mcp';
import { readPortableView } from '@/lib/portfolioView';
import { mcpTools } from '@/lib/agentPages.mjs';
import { TAIWAN_ID } from '@/lib/genui';

describe('portfolio MCP protocol', () => {
  let server: ReturnType<typeof createPortfolioMcpServer>; let client: Client;
  const call = async (args: Parameters<Client['callTool']>[0]) => CallToolResultSchema.parse(await client.callTool(args));
  beforeEach(async () => {
    server = createPortfolioMcpServer(); client = new Client({ name: 'portfolio-test', version: '1' });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  });
  afterEach(async () => { await client.close(); await server.close(); });
  it('discovers the app and maintains public tool compatibility', async () => {
    const { tools } = await client.listTools();
    expect(tools.map(tool => tool.name)).toEqual(expect.arrayContaining(['get_profile', 'search_content', 'get_project', 'list_albums', 'get_album', 'create_portfolio_view', 'apply_portfolio_action']));
    expect(tools.find(tool => tool.name === 'create_portfolio_view')?._meta?.ui).toMatchObject({ resourceUri: PORTFOLIO_APP_URI });
    expect((await call({ name: 'get_project', arguments: { id: TAIWAN_ID } })).isError).toBe(false);
    const whole = await call({ name: 'read_site', arguments: {} });
    expect(whole.content[0]).toMatchObject({ type: 'text', text: expect.stringContaining('# Isaac Seiler: the whole site') });
    const asked = await call({ name: 'ask_site', arguments: { question: 'What did Isaac do in Taiwan?' } });
    expect(asked.isError).toBe(false);
    expect(asked.content[0]).toMatchObject({ text: expect.stringContaining('Taiwan') });
    expect((await client.listResources()).resources.map(resource => resource.uri)).toContain(PORTFOLIO_APP_URI);
  });
  it('draws a photo in text, with the link to the real one', async () => {
    const draw = async (args: Record<string, unknown>) => { const { content, isError } = await call({ name: 'show_photo', arguments: args }); return { text: (content as { text: string }[])[0].text, isError }; };
    expect(photoText).toHaveLength(featuredPhotos.length);
    for (let number = 1; number <= featuredPhotos.length; number++) {
      const { text } = await draw({ number });
      const [, drawing, rest] = text.split('```');
      expect(Math.max(...drawing.split('\n').map(line => line.length))).toBeLessThanOrEqual(78);
      expect(text.length).toBeLessThan(4200);
      const photo = rest.match(/Photo: (\S+)/)![1];
      const drawn = featuredPhotos.find(featured => featured.photo === photo)!;
      expect(albums.some(album => albumPhotos(album).includes(photo))).toBe(true);
      expect(drawing.trim()).toBe(photoText[featuredPhotos.indexOf(drawn)].trim());
    }
    expect((await draw({ place: 'new zealand' })).text).toContain('New Zealand, photographed by Isaac Seiler');
    expect(await draw({ place: 'Atlantis' })).toMatchObject({ isError: true, text: expect.stringContaining('Taiwan') });
  });
  it('matches the tools the Terminal page lists', async () => {
    const { tools } = await client.listTools();
    const real = tools.map(({ name, inputSchema }) => `${name}(${Object.keys(inputSchema.properties ?? {}).map(input => inputSchema.required?.includes(input) ? input : `${input}?`).join(', ')})`);
    expect(mcpTools.map(({ name, input }) => `${name}(${input})`).sort()).toEqual(real.sort());
  });
  it('roundtrips a typed view and returns actionable protocol errors', async () => {
    const result = await call({ name: 'create_portfolio_view', arguments: { modules: [{ kind: 'story', projectIds: [TAIWAN_ID], focus: 'process' }] } });
    expect(result.isError).not.toBe(true);
    const view = readPortableView(result.structuredContent?.view);
    expect(view.composition.blocks[0].layout).toBe('project-process');
    expect(result.structuredContent?.shareUrl).toMatch(/^https:\/\/seiler.page\/#view=/);
    const edited = await call({ name: 'apply_portfolio_action', arguments: { view, action: { type: 'update_module', index: 0, changes: { focus: 'outcomes' } } } });
    expect(readPortableView(edited.structuredContent?.view).composition.blocks[0].focus).toBe('outcomes');
    expect(edited.structuredContent?.basedOn).toBeTruthy();
    expect((await call({ name: 'create_portfolio_view', arguments: { modules: [{ kind: 'story', projectIds: ['unknown'] }] } })).isError).toBe(true);
  });
});
