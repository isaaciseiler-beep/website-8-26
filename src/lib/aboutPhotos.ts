/** The four photos beside About's conversation: top left, top right, bottom left, bottom right. The owner chose them.
 * Each is a square JPEG in public/project-images with its light copies beside it, and no camera or location data. Search engines rank the JPEG's address, so never rename one.
 * `focus` is the part of the photo that stays in view when it is cropped, across and then down. */
export interface AboutPhoto { src: string; alt: string; focus: string }

export const ABOUT_PHOTOS: AboutPhoto[] = [
  { src: "/project-images/isaac-seiler-portrait.jpg", alt: "Isaac Seiler laughing, with one hand over half of his face", focus: "41% 35%" },
  { src: "/project-images/isaac-seiler-mirror.jpg", alt: "Isaac Seiler taking a photo in a mirror, in red light", focus: "48% 25%" },
  { src: "/project-images/isaac-seiler-cafe.jpg", alt: "Isaac Seiler looking down at a glass on a marble café table", focus: "30% 25%" },
  { src: "/project-images/isaac-seiler-helicopter.jpg", alt: "Isaac Seiler in red sunglasses, standing on snow in front of a helicopter", focus: "50% 25%" },
];
