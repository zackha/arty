const IMAGE_SIZE = 512;

// A square of `source` drawn at `size`, with the browser's best filter
const drawSquare = (source: CanvasImageSource, x: number, y: number, side: number, size: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d")!;
  context.imageSmoothingQuality = "high";
  context.drawImage(source, x, y, side, side, 0, 0, size, size);
  return canvas;
};

// An avatar, logo or group icon as it is stored: the centre square of the picture, at most 512 px (sharp on Retina and
// 3x phone screens), so a 16 px avatar doesn't download a 5 MB photo. Drawn from an <img>, which applies a phone
// photo's EXIF rotation. PNG when the picture has transparent pixels (a cut-out logo), JPEG otherwise; both open
// everywhere, Windows notifications and Outlook included.
export const squareImage = async (file: File) => {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();

    // Shrunk in halves: a canvas filter keeps fine detail within a factor of two per step, one big jump blurs it. The
    // first step lands on the size's largest power-of-two multiple below the photo, so a big photo never needs a
    // full-size canvas.
    const side = Math.min(image.naturalWidth, image.naturalHeight);
    const size = Math.min(IMAGE_SIZE, side);
    const start = size * 2 ** Math.floor(Math.log2(side / size));
    let canvas = drawSquare(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, start);
    while (canvas.width > size) canvas = drawSquare(canvas, 0, 0, canvas.width, canvas.width / 2);

    const { data } = canvas.getContext("2d")!.getImageData(0, 0, size, size);
    let transparent = false;
    for (let i = 3; i < data.length && !transparent; i += 4) transparent = data[i]! < 255;

    const type = transparent ? "image/png" : "image/jpeg";
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.9));
    if (!blob) throw new Error("Görsel işlenemedi.");
    return new File([blob], `${file.name.replace(/\.[^.]*$/, "")}.${transparent ? "png" : "jpg"}`, { type });
  } finally {
    URL.revokeObjectURL(url);
  }
};
