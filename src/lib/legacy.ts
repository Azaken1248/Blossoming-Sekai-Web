const DISCORD_ID = /^\d{17,20}$/;

export const legacyProfilePath = (search: string): string => {
  const discordId = new URLSearchParams(search).get("discordId") ?? "";
  return DISCORD_ID.test(discordId) ? `/profile/${discordId}` : "/profile";
};
