import { albumPhotos, albums, coverFor, type Album } from "@/lib/photoAlbums";
import { isLowDataConnection, preloadImages } from "@/lib/imagePreload";
import { sizedPhoto } from "@/lib/photoSize";

export const shuffleArray = <T,>(arr: T[]) => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

// One order per document load. The cover comes first.
const orders = new Map<string, string[]>();
const orderOf = (album: Album) => {
  const known = orders.get(album.folder);
  if (known) return known;
  const order = [coverFor(album), ...shuffleArray(albumPhotos(album).filter(photo => photo !== coverFor(album)))];
  orders.set(album.folder, order);
  return order;
};

/** An album's photographs in the order they are shown. The one that was clicked on Home comes first. */
export const albumOrder = (album: Album, lead?: string) => {
  const order = orderOf(album);
  return lead && order.includes(lead) ? [lead, ...order.filter(photo => photo !== lead)] : order;
};

/** Loads the photographs at the top of an album. */
export const prepareAlbum = (album: Album, lead?: string) =>
  isLowDataConnection() ? Promise.resolve() : preloadImages(albumOrder(album, lead).slice(0, 4).map(photo => sizedPhoto(photo, "tile")), { decode: true, fetchPriority: "high" });

/** Resolves when an album's first photographs are ready to show, or after a moment if they are slow. */
export const albumReady = (folder: string | null, lead?: string) => {
  const album = albums.find(each => each.folder === folder);
  return album ? Promise.race([prepareAlbum(album, lead), new Promise(resolve => window.setTimeout(resolve, 400))]) : Promise.resolve();
};
