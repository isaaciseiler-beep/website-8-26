export const previewImageOptions = [
  {
    url: "https://seiler.page/share-isaac-seiler.jpg",
    width: 1200,
    height: 630,
    type: "image/jpeg",
    alt: "Isaac Seiler, beside a photograph of a road in Iceland",
  },
];

export const pickPreviewImage = () =>
  previewImageOptions[Math.floor(Math.random() * previewImageOptions.length)];
