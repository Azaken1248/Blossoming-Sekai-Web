import { useState } from "react";
import { setVisibility, type Me, type Visibility } from "../lib/auth";

const LABEL: Readonly<Record<Visibility, string>> = {
  public: "Public: anyone with the link can see your profile",
  private: "Private: only you, managers and owners can see your profile",
};

const VisibilityToggle = ({ me }: { me: Me }) => {
  const [visibility, setShown] = useState<Visibility>(me.visibility ?? "private");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const other: Visibility = visibility === "public" ? "private" : "public";

  const change = async () => {
    setBusy(true);
    setFailed(false);
    try {
      setShown(await setVisibility(me, other));
    } catch {
      setFailed(true);
    }
    setBusy(false);
  };

  return (
    <div className="rounded-xl border border-(--ctp-surface1) bg-(--ctp-mantle) p-4 text-sm text-(--ctp-subtext0)">
      <p className="mb-3">{LABEL[visibility]}</p>
      <button
        type="button"
        disabled={busy}
        onClick={change}
        className="cursor-pointer rounded-lg border border-(--miku-primary) px-3 py-1.5 font-semibold text-(--miku-primary) disabled:opacity-50"
      >
        Make it {other}
      </button>
      {failed && <p className="mt-2 text-(--ctp-red)">That did not work. Please try again.</p>}
    </div>
  );
};

export default VisibilityToggle;
