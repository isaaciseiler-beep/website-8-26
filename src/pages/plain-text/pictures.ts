import { musicAlbums } from '@/lib/musicAlbums';
import { albums, coverFor, featuredPhotos } from '@/lib/photoAlbums';
import { projectItems } from '@/lib/siteContent';
import { profilePhotoAt } from '@/lib/tileImages';
import type { Block } from './parse';

export type Picture = { src: string; square?: boolean };

const album = (folder: string): Picture | null => {
  const found = albums.find(each => each.folder === folder);
  if (!found) return null;
  const local = featuredPhotos.find(photo => photo.folder === folder);
  return { src: local?.large ?? coverFor(found) };
};
const project = (path: string): Picture | null => {
  const image = projectItems.find(each => path === `/projects/${each.id}`)?.image;
  return image ? { src: image } : null;
};
const at = (address: string) => {
  const url = new URL(address, 'https://seiler.page');
  if (url.host !== 'seiler.page') return null;
  return url.searchParams.has('album') ? album(url.searchParams.get('album')!) : project(url.pathname);
};

/** The picture a line of the file stands for: its own link's, or else its page's. */
export function pictureFor(block: Block): Picture | null {
  if (block.page === '/music' && block.kind === 'item') {
    const found = musicAlbums.find(each => block.source === `- ${each.album}, ${each.artist}`);
    if (found) return { src: found.image, square: true };
  }
  for (const link of block.links) {
    const picture = at(link);
    if (picture) return picture;
  }
  if (block.page === '/about') return { src: profilePhotoAt(1080), square: true };
  if (block.page.startsWith('/projects/')) return project(block.page);
  if (block.page === '/photos') return album('Taiwan');
  if (block.page === '/music') return { src: musicAlbums[0].image, square: true };
  return null;
}
