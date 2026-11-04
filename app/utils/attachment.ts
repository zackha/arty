// Only what a browser can draw: a HEIC photo, say, is listed as a file instead of a broken image.
export const isImageAttachment = (item: { name: string; mime?: string | null; type?: string }) =>
  /^image\/(png|jpe?g|gif|webp|bmp|svg\+xml)$/i.test(item.mime || item.type || "") || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(item.name);

export const attachmentExtension = (name: string) => (name.includes(".") ? name.split(".").pop()!.toUpperCase() : "DOSYA");

export const formatFileSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} MB`;

// Saved through a blob, not the link itself: the file keeps the name it was uploaded under whatever its type, and a dead
// link ends in a message instead of replacing the page. Attachments are at most MAX_ATTACHMENT_SIZE, so memory is no concern.
// An image written into text lives on another site that may not let this page read it (no CORS): it opens in a tab to be
// saved from there, right away, as a tab opened after waiting on the network can be blocked as a popup.
export const downloadAttachment = async (item: Attachment) => {
  if (/^https?:/i.test(item.path)) return void window.open(item.path, "_blank", "noopener,noreferrer");
  try {
    if (!item.url) throw new Error("Attachment has no link");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(await $fetch<Blob>(item.url, { responseType: "blob" }));
    link.download = item.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  } catch {
    push.error("Dosya indirilemedi");
  }
};

// A PDF reads fine in a new tab; anything else is only useful once saved.
export const openAttachmentFile = (item: Attachment) => {
  if (item.url && /\.pdf$/i.test(item.name)) window.open(item.url, "_blank", "noopener,noreferrer");
  else downloadAttachment(item);
};
