import { featuredPhotos } from "../src/lib/photoAlbums.js";
import { SITE_URL } from "../src/lib/site.js";
import { photoText } from "./photo-text.js";

/** The ones that read best in letters come first: a low sun, mountains, and graffiti, as on the site card. */
const FIRST = ["39", "11", "10"];
const photos = featuredPhotos.map(({ folder, location, photo, large }) => ({ folder, location, photo, id: large.slice(-8, -6) }));
const inOrder = [...FIRST.flatMap(id => photos.filter(photo => photo.id === id)), ...photos.filter(({ id }) => !FIRST.includes(id))];
const plain = (words: string) => words.toLowerCase().replace(/[^a-z0-9]/g, "");

/** One album photo drawn in letters, with the links to the real one. The drawings are made ahead of time by scripts/make-photo-text.mjs. */
export function showPhoto(place?: string, number = 1) {
  const wanted = plain(place ?? "");
  const found = wanted ? inOrder.filter(({ folder, location }) => plain(folder).includes(wanted) || plain(location).includes(wanted)) : inOrder;
  if (!found.length) return { text: `No drawn photo from there. Try one of these: ${[...new Set(photos.map(({ location }) => location))].join(", ")}. get_album has the links to every photo.`, isError: true };
  const index = (number - 1) % found.length;
  const { folder, location, photo, id } = found[index];
  return { text: `\`\`\`\n${photoText[Number(id)]}\n\`\`\`\n${location}, photographed by Isaac Seiler (${index + 1} of ${found.length})\nPhoto: ${photo}\nAlbum: ${SITE_URL}/photos?album=${encodeURIComponent(folder)}`, isError: false };
}
