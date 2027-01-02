/** A photograph that is already here shows at once, so it doesn't dip to grey while the last page fades. */
export const showIfLoaded = (image: HTMLImageElement | null) => {
  if (!image?.complete || !image.naturalWidth) return;
  image.dataset.loaded = "";
  if (image.naturalHeight > image.naturalWidth) image.dataset.tall = "";
};
