import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { fakeApi, one, problem } from "../test/fakeApi";
import { member } from "../test/fixtures";
import { useAsync } from "./useAsync";
import { useMe } from "./useMe";

const later = <T,>() => {
  let settle: { resolve: (value: T) => void; reject: (error: unknown) => void } = { resolve: () => {}, reject: () => {} };
  const promise = new Promise<T>((resolve, reject) => {
    settle = { resolve, reject };
  });
  return { promise, ...settle };
};

describe("useAsync", () => {
  it("loads for a key, reports failures, and waits for no key", async () => {
    const load = vi.fn(async (key: string) => {
      if (key === "bad") throw new Error("nope");
      return `data for ${key}`;
    });
    const { result, rerender } = renderHook(({ key }) => useAsync(key, load), { initialProps: { key: "a" as string | null } });
    expect(result.current).toEqual({ data: null, error: null, loading: true });
    await waitFor(() => expect(result.current.data).toBe("data for a"));
    rerender({ key: "bad" });
    await waitFor(() => expect(result.current.error).toEqual(new Error("nope")));
    expect(result.current.loading).toBe(false);
    rerender({ key: null });
    expect(result.current).toEqual({ data: null, error: null, loading: false });
  });

  it("ignores an answer that arrives after it stopped caring", async () => {
    const pending = later<string>();
    const failing = later<string>();
    const first = renderHook(() => useAsync("a", () => pending.promise));
    const second = renderHook(() => useAsync("b", () => failing.promise));
    first.unmount();
    second.unmount();
    pending.resolve("late");
    failing.reject(new Error("late"));
    await Promise.resolve();
    expect(first.result.current.loading).toBe(true);
    expect(second.result.current.loading).toBe(true);
  });
});

describe("useMe", () => {
  it("asks once who is logged in, and ignores the answer after unmounting", async () => {
    const api = fakeApi({ "/auth/me": one(member()) });
    const early = renderHook(() => useMe());
    early.unmount();
    const { result } = renderHook(() => useMe());
    await waitFor(() => expect(result.current.checked).toBe(true));
    expect(result.current.me?.id).toBe(member().id);
    expect(early.result.current.checked).toBe(false);
    expect(api.calls).toHaveLength(1);
  });

  it("treats a failed check as nobody logged in", async () => {
    fakeApi({ "/auth/me": problem(500, "INTERNAL") });
    const { result } = renderHook(() => useMe());
    await waitFor(() => expect(result.current.checked).toBe(true));
    expect(result.current.me).toBeNull();
  });
});
