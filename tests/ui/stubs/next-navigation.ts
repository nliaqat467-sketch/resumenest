import { nav } from "./nav";

export function usePathname(): string {
  return (globalThis as unknown as { __PATHNAME?: string }).__PATHNAME ?? "/";
}

export function useSearchParams(): URLSearchParams {
  return new URLSearchParams((globalThis as unknown as { __SEARCH?: string }).__SEARCH ?? "");
}

export function useRouter() {
  return {
    push: (path: string) => void nav(path),
    replace: () => {},
    back: () => history.back(),
    refresh: () => window.setTimeout(() => location.reload(), 50),
  };
}

export function notFound(): never {
  throw new Error("NEXT_NOT_FOUND");
}
export function redirect(path: string): never {
  void nav(path);
  throw new Error("NEXT_REDIRECT");
}
