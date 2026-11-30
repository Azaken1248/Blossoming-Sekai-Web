import { toBlob } from "html-to-image";

const CARD_WIDTH = 450;

const imagesLoaded = (card: HTMLElement) =>
  Promise.all(
    Array.from(card.querySelectorAll("img")).map(
      (img) =>
        new Promise<void>((resolve, reject) => {
          if (img.complete) resolve();
          else {
            img.onload = () => resolve();
            img.onerror = () => reject(new Error(`Failed to load image: ${img.src}`));
          }
        }),
    ),
  );

export const cardBlob = async (card: HTMLElement): Promise<Blob> => {
  await document.fonts.ready;
  await imagesLoaded(card);
  const blob = await toBlob(card, {
    backgroundColor: "#1e1e2e",
    pixelRatio: 2,
    width: CARD_WIDTH,
    skipAutoScale: true,
    style: { width: `${CARD_WIDTH}px`, minWidth: `${CARD_WIDTH}px`, maxWidth: `${CARD_WIDTH}px`, margin: "0", transform: "scale(1)" },
  });
  if (!blob) throw new Error("Failed to create image blob.");
  return blob;
};

const safeName = (name: string) => name.replace(/[^\w.-]+/g, "_").slice(0, 60) || "member";

export const downloadBlob = (blob: Blob, name: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `sekai-card-${safeName(name)}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};
