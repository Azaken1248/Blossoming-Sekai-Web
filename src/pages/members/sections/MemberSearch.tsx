import { useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAsync } from "../../../hooks/useAsync";
import { avatarOf } from "../../../lib/flair";
import { searchMembers } from "../../../lib/profile";
import type { Member } from "../../../lib/types";

export const SEARCH_DELAY_MS = 250;

const runSearch = async (term: string): Promise<readonly Member[]> => (await searchMembers(term.slice(1))).items;

const MemberSearch = () => {
  const navigate = useNavigate();
  const listId = useId();
  const box = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState("");
  const [term, setTerm] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const { data, loading } = useAsync(term, runSearch);

  useEffect(() => {
    const timer = setTimeout(() => setTerm(`q${typed}`), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [typed]);

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const go = (member: Member) => {
    setOpen(false);
    setTyped("");
    navigate(`/profile/${encodeURIComponent(member.discordId)}`);
  };

  const results = data ?? [];
  return (
    <div ref={box} className="relative w-full sm:max-w-md">
      <label htmlFor={`${listId}-input`} className="sr-only">
        Find a member
      </label>
      <i
        className="fa-solid fa-magnifying-glass pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-(--ctp-subtext0)"
        aria-hidden="true"
      ></i>
      <input
        id={`${listId}-input`}
        type="search"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        autoComplete="off"
        placeholder="Find a member by name or ID"
        value={typed}
        onChange={(event) => {
          setTyped(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
          if (event.key === "Enter" && results[0]) go(results[0]);
        }}
        className="w-full rounded-xl border border-(--ctp-surface2) bg-(--ctp-mantle) py-2.5 pl-10 pr-3 text-(--ctp-text) outline-none transition-colors placeholder:text-(--ctp-overlay1) focus:border-(--miku-primary)"
      />
      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Members"
          className="absolute left-0 right-0 top-full z-50 m-0 mt-2 max-h-80 list-none overflow-y-auto rounded-xl border border-(--ctp-surface1) bg-(--ctp-surface0) p-1 shadow-[0_12px_30px_rgba(0,0,0,0.4)]"
        >
          {loading && <li className="px-3 py-3 text-center text-[0.85rem] text-(--ctp-subtext0)">Searching…</li>}
          {!loading && results.length === 0 && (
            <li className="px-3 py-3 text-center text-[0.85rem] text-(--ctp-subtext0)">No members found</li>
          )}
          {!loading &&
            results.map((member) => (
              <li key={member.discordId} role="option" aria-selected={false}>
                <button
                  type="button"
                  onClick={() => go(member)}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-(--ctp-surface1)"
                >
                  <img
                    src={avatarOf(member.discordId, member.avatarUrl)}
                    alt=""
                    className="h-8 w-8 shrink-0 rounded-lg bg-(--ctp-mantle) object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-(--ctp-text)">{member.username || "Unknown"}</span>
                    <span className="block truncate font-mono text-[0.72rem] text-(--ctp-subtext0)">{member.discordId}</span>
                  </span>
                  {member.profileVisibility === "private" && (
                    <span className="inline-flex shrink-0 items-center gap-1 text-[0.72rem] text-(--ctp-subtext0)">
                      <i className="fa-solid fa-lock" aria-hidden="true"></i> Private
                    </span>
                  )}
                  {member.isDeboarded && (
                    <span className="shrink-0 text-[0.72rem] text-(--miku-primary)">Moved on</span>
                  )}
                </button>
              </li>
            ))}
        </ul>
      )}
    </div>
  );
};

export default MemberSearch;
