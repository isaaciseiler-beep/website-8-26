import { useEffect, useRef, useState } from 'react';
import type { Picture } from './pictures';

/** The picture for the passage, in the empty left side. Each waits until it can be drawn, then fades over the last. */
export function FilePicture({ picture }: { picture: Picture | null }) {
  const [shown, setShown] = useState<(Picture & { key: number })[]>([]);
  const [open, setOpen] = useState(false);
  const key = useRef(0);
  const src = picture?.src;
  useEffect(() => {
    if (!src || !picture) { setOpen(false); return; }
    let current = true;
    const image = new Image();
    image.src = src;
    image.decode().then(() => {
      if (!current) return;
      setShown(list => list[list.length - 1]?.src === src ? list : [...list.slice(-2), { ...picture, key: key.current += 1 }]);
      setOpen(true);
    }, () => { if (current) setOpen(false); });
    return () => { current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);
  return (
    <div className="file-picture" data-open={open || undefined} aria-hidden="true">
      {shown.map(({ src: each, square, key: id }, index) => <img key={id} src={each} alt="" data-square={square || undefined} data-top={index === shown.length - 1 || undefined} draggable={false} />)}
    </div>
  );
}
