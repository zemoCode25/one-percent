// Where to go after signing in. Only same-site paths are allowed, so a
// crafted /login?next=https://evil.example can't bounce the user off-site.
export function safeNext(value: unknown): string {
  if (typeof value !== "string") return "/";
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return "/";
  if (/[\r\n\t]/.test(value) || value === "/login" || value.startsWith("/login?")) return "/";
  return value;
}
