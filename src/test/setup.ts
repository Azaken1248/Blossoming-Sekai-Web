import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";
import { forgetMe } from "../hooks/useMe";

class NoIntersections {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  forgetMe();
  vi.stubGlobal("IntersectionObserver", NoIntersections);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
