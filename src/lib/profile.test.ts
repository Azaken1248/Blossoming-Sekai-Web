import { describe, expect, it } from "vitest";
import { getHistory, getRequests, getStats, getSummary, getTasks, PAGE_SIZE, searchMembers } from "./profile";

const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

const recorder = () => {
  const urls: string[] = [];
  const fetcher = async (url: string) => {
    urls.push(url.replace("https://sekaiapi.azaken.com/api/v1", ""));
    return json({ data: [], page: { next: null, limit: PAGE_SIZE } });
  };
  return { urls, fetcher };
};

describe("profile reads", () => {
  it("ask for one member's parts, twenty at a time", async () => {
    const { urls, fetcher } = recorder();
    await getSummary("1 2", fetcher);
    await getStats("1", fetcher);
    await getRequests("1", fetcher);
    await getTasks("1", null, null, fetcher);
    await getTasks("1", "LATE", "c", fetcher);
    await getHistory("1", "strikes", null, fetcher);
    await searchMembers("  len o ", fetcher);
    await searchMembers("", fetcher);
    expect(urls).toEqual([
      "/users/1%202/summary",
      "/users/1/stats",
      "/users/1/requests",
      "/users/1/tasks?limit=20",
      "/users/1/tasks?limit=20&status=LATE&cursor=c",
      "/users/1/history?type=strikes&limit=20",
      "/users?limit=20&search=len%20o",
      "/users?limit=20",
    ]);
  });
});
