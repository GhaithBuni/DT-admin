const API_URL = process.env.NEXT_PUBLIC_API_URL!;
const base = (p: string) => `${API_URL}${p.startsWith("/") ? "" : "/"}${p}`;

export const api = {
  login: (username: string, password: string) =>
    fetch(base("/admin/login"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    }),
  registerAdmin: (username: string, password: string) =>
    fetch(base("/admin/register"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    }),
};
