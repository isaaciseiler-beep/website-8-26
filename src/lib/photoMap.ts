import { R2_BASE, albums, albumPhotos, coverFor, featuredPhotos, type Album } from "@/lib/photoAlbums";

export type PhotoMapEntryKind = "album" | "photo";

export interface PhotoMapEntry {
  id: string;
  kind: PhotoMapEntryKind;
  title: string;
  location: string;
  coordinates: [number, number];
  coverImage: string;
  images: string[];
  /** Small image for the globe, where the photo has to read at about 60px. */
  globeImage: string;
  albumFolder?: Album["folder"];
  photoIds?: string[];
}

const albumCoordinates: Record<Album["folder"], [number, number]> = {
  Australia: [115.8605, -31.9505],
  GranCanaria: [-15.5474, 27.9202],
  HongKong: [114.1694, 22.3193],
  Iceland: [-19.0208, 64.9631],
  Indonesia: [115.1889, -8.4095],
  Japan: [135.7681, 35.0116],
  Korea: [126.5312, 33.4996],
  NewZealand: [170.5, -44],
  Portugal: [-8.2245, 39.3999],
  Taiwan: [120.9605, 23.6978],
  TaiwanStrait: [119.9499, 26.1602],
  Thailand: [98.3923, 7.8804],
  Vietnam: [105.8342, 21.0278],
  "kz-kyrgz": [74.5698, 42.8746],
  mongolia: [106.9057, 47.8864],
  "british-columbia": [-122.9574, 50.1163], // Album-level placement near Whistler.
  "washington-state": [-120.7401, 47.7511],
  missouri: [-92.5, 38.5], // State-level placement; individual photo locations are not specified.
  "washington-dc": [-77.0369, 38.9072],
};

// Photos from public/photo-strip that stay clear when small and round.
// Albums without one use their cover.
const globePhotoIds: Partial<Record<Album["folder"], string>> = {
  Australia: "01",
  GranCanaria: "02",
  HongKong: "03",
  Iceland: "06",
  Korea: "13",
  NewZealand: "16",
  Portugal: "23",
  Taiwan: "24",
  TaiwanStrait: "28",
  Thailand: "31",
  Vietnam: "32",
  "kz-kyrgz": "33",
  mongolia: "38",
  "washington-state": "41",
  missouri: "42",
  "washington-dc": "43",
};

const globeImageFor = (album: Album) =>
  featuredPhotos.find((photo) => photo.folder === album.folder && photo.small === `/photo-strip/${globePhotoIds[album.folder]}-s.jpg`)?.small ?? coverFor(album);

const miscUsPhoto = (fileName: string) => `${R2_BASE}/misc-USA/${fileName}`;

const standalonePhotoEntries: Omit<PhotoMapEntry, "globeImage">[] = [
  {
    id: "photo-athens",
    kind: "photo",
    title: "Athens, GA",
    location: "Athens, GA",
    coordinates: [-83.3773, 33.9519],
    coverImage: miscUsPhoto("ATHENS.JPG"),
    images: [miscUsPhoto("ATHENS.JPG")],
  },
  {
    id: "photo-dc",
    kind: "photo",
    title: "Washington, DC",
    location: "Washington, DC",
    coordinates: [-77.0369, 38.9072],
    coverImage: miscUsPhoto("DC.JPG"),
    images: [miscUsPhoto("DC.JPG")],
  },
  {
    id: "photo-glenhaven",
    kind: "photo",
    title: "Glen Haven",
    location: "Glen Haven",
    coordinates: [-85.9854, 44.9056],
    coverImage: miscUsPhoto("GLENHAVEN.JPG"),
    images: [miscUsPhoto("GLENHAVEN.JPG")],
  },
  {
    id: "photo-oakridge",
    kind: "photo",
    title: "Oak Ridge",
    location: "Oak Ridge",
    coordinates: [-84.2696, 36.0104],
    coverImage: miscUsPhoto("OAKRIDGE.JPG"),
    images: [miscUsPhoto("OAKRIDGE.JPG")],
  },
  {
    id: "photo-stl",
    kind: "photo",
    title: "St. Louis",
    location: "St. Louis",
    coordinates: [-90.1994, 38.627],
    coverImage: miscUsPhoto("STL.JPG"),
    images: [miscUsPhoto("STL.JPG")],
  },
];

const albumMapEntries: PhotoMapEntry[] = albums
  .map((album) => ({
    id: `album-${album.folder}`,
    kind: "album" as const,
    title: album.location,
    location: album.location,
    coordinates: albumCoordinates[album.folder],
    coverImage: coverFor(album),
    images: albumPhotos(album),
    globeImage: globeImageFor(album),
    albumFolder: album.folder,
    photoIds: album.photos,
  }))
  .filter((entry) => Boolean(entry.coordinates));

export const photoMapEntries: PhotoMapEntry[] = [
  ...albumMapEntries,
  ...standalonePhotoEntries.map((entry) => ({ ...entry, globeImage: entry.coverImage })),
];

export const photoMapInitialView = {
  center: [105, 26] as [number, number],
  zoom: 0.84,
  pitch: 0,
  bearing: 0,
};
