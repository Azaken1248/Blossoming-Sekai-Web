export interface Flair {
  readonly label: string;
  readonly icon: string;
  readonly className: string;
}

const ARCHITECT: Flair = {
  label: "Architect",
  icon: "fa-solid fa-meteor",
  className:
    "bg-[rgba(203,166,247,0.1)] text-(--ctp-mauve) border-(--ctp-mauve) shadow-[0_0_8px_rgba(203,166,247,0.3)]",
};

const FOUNDER: Flair = {
  label: "Founder",
  icon: "fa-solid fa-gem",
  className:
    "bg-[rgba(249,226,175,0.1)] text-(--ctp-yellow) border-(--ctp-yellow) shadow-[0_0_8px_rgba(249,226,175,0.3)]",
};

const FLAIR: Readonly<Record<string, readonly Flair[]>> = {
  "1213817849693478972": [ARCHITECT],
  "657310325925740561": [FOUNDER],
  "799240925921542194": [FOUNDER],
};

const QUOTES: Readonly<Record<string, string>> = {
  "383329758697750528":
    "My confusion has expanded from the size of Miyamasuzaka Girls' Academy to the size of Shibuya, Tokyo.",
};

export const flairOf = (discordId: string): readonly Flair[] => FLAIR[discordId] ?? [];

export const quoteOf = (discordId: string, description: string | undefined, name: string): string =>
  QUOTES[discordId] ?? description ?? `✨ Exploring the Sekai with ${name}!`;

export const avatarOf = (discordId: string, avatarUrl: string | null | undefined): string =>
  avatarUrl ||
  `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(discordId)}&backgroundColor=313244&textColor=94e2d5`;
