import { useState } from "react";
import { setVisibility, type Me, type Visibility } from "../lib/auth";
import { forgetMe } from "../hooks/useMe";

const OPTIONS: readonly { readonly value: Visibility; readonly label: string; readonly icon: string }[] = [
  { value: "public", label: "Public", icon: "fa-solid fa-earth-asia" },
  { value: "private", label: "Private", icon: "fa-solid fa-lock" },
];

const MEANING: Readonly<Record<Visibility, string>> = {
  public: "Anyone with the link can see your profile.",
  private: "Only you, managers and owners can see your profile.",
};

const VisibilityToggle = ({ me }: { readonly me: Me }) => {
  const [visibility, setShown] = useState<Visibility>(me.visibility ?? "private");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const choose = async (wanted: Visibility) => {
    if (wanted === visibility || busy) return;
    setBusy(true);
    setFailed(false);
    try {
      setShown(await setVisibility(me, wanted));
      forgetMe();
    } catch {
      setFailed(true);
    }
    setBusy(false);
  };

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-(--ctp-surface1) bg-(--ctp-mantle) p-3 sm:min-w-64">
      <span id="visibility-label" className="text-[0.75rem] font-bold uppercase tracking-wide text-(--ctp-subtext0)">
        Profile visibility
      </span>
      <div
        role="radiogroup"
        aria-labelledby="visibility-label"
        className="grid grid-cols-2 gap-1 rounded-lg bg-(--ctp-crust) p-1"
      >
        {OPTIONS.map(({ value, label, icon }) => {
          const active = value === visibility;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={busy}
              onClick={() => void choose(value)}
              className={`flex cursor-pointer items-center justify-center gap-2 rounded-md px-3 py-1.5 text-[0.85rem] font-semibold transition-colors disabled:cursor-wait ${
                active
                  ? "bg-(--miku-primary) text-(--ctp-crust)"
                  : "text-(--ctp-subtext0) hover:text-(--ctp-text)"
              }`}
            >
              <i className={icon} aria-hidden="true"></i>
              {label}
            </button>
          );
        })}
      </div>
      <p className="m-0 text-[0.8rem] text-(--ctp-subtext0)">{MEANING[visibility]}</p>
      {failed && (
        <p role="alert" className="m-0 text-[0.8rem] text-(--ctp-red)">
          That did not save. Please try again.
        </p>
      )}
    </div>
  );
};

export default VisibilityToggle;
