import { describe, expect, test } from "vitest";
import { legacyProfilePath } from "./legacy";

describe("legacyProfilePath", () => {
  test("sends an old profile.html link to the member's profile", () => {
    expect(legacyProfilePath("?discordId=1345687715102068769")).toBe(
      "/profile/1345687715102068769",
    );
  });
  test("sends a link without a usable id to the profile list", () => {
    expect(legacyProfilePath("")).toBe("/profile");
    expect(legacyProfilePath("?discordId=abc")).toBe("/profile");
    expect(legacyProfilePath("?discordId=..%2F..%2Fanalytics")).toBe(
      "/profile",
    );
  });
});
