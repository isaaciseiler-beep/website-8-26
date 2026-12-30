/** The four photos beside About's conversation: top left, top right, bottom left, bottom right. The owner chooses them.
 * Put each file in public/project-images and run scripts/make-picture-copies.mjs, so it arrives at the size it is drawn.
 * `focus` is the part of the photo that stays in view when it is cropped, across and then down. Until there is a `src`, its place is a plain grey. */
export interface AboutPhoto { src?: string; alt: string; focus: string }

export const ABOUT_PHOTOS: AboutPhoto[] = [
  { alt: "", focus: "50% 50%" },
  { alt: "", focus: "50% 50%" },
  { alt: "", focus: "50% 50%" },
  { alt: "", focus: "50% 50%" },
];
