import { API, API_ORIGIN, ApiProblem, type Fetcher, defaultFetch } from "./api";

export type Visibility = "public" | "private";

export interface Me {
  readonly id: string;
  readonly username: string;
  readonly role: "member" | "staff";
  readonly csrfToken: string;
  readonly visibility: Visibility | null;
  readonly avatarUrl?: string | null;
}

export const loginUrl = (returnPath: string) =>
  `${API_ORIGIN}/auth/discord/login?return=${encodeURIComponent(returnPath)}`;

export const LOGIN_OUTCOMES: Readonly<Record<string, string>> = {
  denied:
    "Only onboarded Blossoming Sekai crew can log in. Ask an owner if you think you should be onboarded.",
  unavailable: "Miku could not check the server just now. Please try again in a minute.",
  failed: "Logging in did not work. Please try again.",
  cancelled: "Login was cancelled.",
};

export const loginOutcome = (search: string): string | null => {
  const outcome = new URLSearchParams(search).get("login");
  return outcome ? (LOGIN_OUTCOMES[outcome] ?? null) : null;
};

const problemOf = async (response: Response) => {
  const body = await response.json().catch(() => null);
  return new ApiProblem(
    body && typeof body.code === "string"
      ? body
      : { status: response.status, code: "UNKNOWN", title: response.statusText || "Request failed" },
  );
};

export const getMe = async (fetcher: Fetcher = defaultFetch): Promise<Me | null> => {
  const response = await fetcher(`${API_ORIGIN}/auth/me`, { credentials: "include" });
  if (response.status === 401 || response.status === 503) return null;
  if (!response.ok) throw await problemOf(response);
  return (await response.json()).data as Me;
};

const send = async (url: string, init: RequestInit, fetcher: Fetcher) => {
  const response = await fetcher(url, { ...init, credentials: "include" });
  if (!response.ok) throw await problemOf(response);
  return response;
};

export const logout = async (me: Me, fetcher: Fetcher = defaultFetch): Promise<void> => {
  await send(`${API_ORIGIN}/auth/logout`, { method: "POST", headers: { "x-csrf-token": me.csrfToken } }, fetcher);
};

export const setVisibility = async (
  me: Me,
  visibility: Visibility,
  fetcher: Fetcher = defaultFetch,
): Promise<Visibility> => {
  const response = await send(
    `${API}/me/visibility`,
    {
      method: "PUT",
      headers: { "content-type": "application/json", "x-csrf-token": me.csrfToken },
      body: JSON.stringify({ visibility }),
    },
    fetcher,
  );
  return (await response.json()).data.visibility as Visibility;
};
