export class RedirectSignal extends Error {
  constructor(public url: string) { super(`REDIRECT ${url}`); }
}
export function redirect(url: string): never { throw new RedirectSignal(url); }
