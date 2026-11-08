const IMAGE_SIZE = 256;

// An avatar, logo or group icon as it is stored: the centre square of the picture, at most 256 px (100 px on a Retina
// screen is the largest it is shown), so a 16 px avatar doesn't download a 5 MB photo. Drawn from an <img>, which
// applies a phone photo's EXIF rotation. PNG when the picture has transparent pixels (a cut-out logo), JPEG otherwise;
// both open everywhere, Windows notifications and Outlook included.
export const squareImage = async (file: File) => {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();

    const side = Math.min(image.naturalWidth, image.naturalHeight);
    const size = Math.min(IMAGE_SIZE, side);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const context = canvas.getContext("2d")!;
    context.imageSmoothingQuality = "high";
    context.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, size, size);

    const { data } = context.getImageData(0, 0, size, size);
    let transparent = false;
    for (let i = 3; i < data.length && !transparent; i += 4) transparent = data[i]! < 255;

    const type = transparent ? "image/png" : "image/jpeg";
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
    if (!blob) throw new Error("Görsel işlenemedi.");
    return new File([blob], `${file.name.replace(/\.[^.]*$/, "")}.${transparent ? "png" : "jpg"}`, { type });
  } finally {
    URL.revokeObjectURL(url);
  }
};
