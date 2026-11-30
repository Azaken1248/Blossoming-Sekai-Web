import { useState, type RefObject } from "react";
import { API_ORIGIN } from "../../../lib/api";
import { cardBlob, downloadBlob } from "./cardImage";

interface CardActionsProps {
  readonly cardRef: RefObject<HTMLDivElement | null>;
  readonly discordId: string;
  readonly name: string;
}

const buttonClass =
  "flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-(--ctp-surface2) bg-(--ctp-mantle) px-3 py-2 text-[0.85rem] font-semibold text-(--ctp-text) transition-colors hover:border-(--miku-primary) hover:text-(--miku-primary)";

const CardActions = ({ cardRef, discordId, name }: CardActionsProps) => {
  const [message, setMessage] = useState("");

  const run = async (work: () => Promise<string>) => {
    try {
      setMessage(await work());
    } catch {
      setMessage("That did not work. Please try again.");
    }
  };

  const card = () => {
    if (!cardRef.current) throw new Error("Card not ready");
    return cardBlob(cardRef.current);
  };

  const copyImage = () =>
    run(async () => {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": await card() })]);
      return "Card copied.";
    });

  const save = () =>
    run(async () => {
      downloadBlob(await card(), name);
      return "Download started.";
    });

  const copyLink = () =>
    run(async () => {
      await navigator.clipboard.writeText(`${window.location.origin}/profile/${encodeURIComponent(discordId)}`);
      return "Link copied.";
    });

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className={buttonClass} onClick={() => void copyImage()}>
          <i className="fa-solid fa-copy" aria-hidden="true"></i> Copy
        </button>
        <button type="button" className={buttonClass} onClick={() => void save()}>
          <i className="fa-solid fa-download" aria-hidden="true"></i> Save PNG
        </button>
        <button type="button" className={buttonClass} onClick={() => void copyLink()}>
          <i className="fa-solid fa-link" aria-hidden="true"></i> Copy link
        </button>
        <a
          className={`${buttonClass} no-underline`}
          href={`${API_ORIGIN}/api/v1/users/${encodeURIComponent(discordId)}/share`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <i className="fa-solid fa-share-nodes" aria-hidden="true"></i> Embed
        </a>
      </div>
      <p role="status" className="m-0 min-h-5 text-center text-[0.8rem] font-semibold text-(--miku-accent)">
        {message}
      </p>
    </div>
  );
};

export default CardActions;
