export const cache = <T extends (...a: never[]) => unknown>(fn: T) => fn;
