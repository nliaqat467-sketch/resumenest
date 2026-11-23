// Stand-in types for third-party packages that can't be installed here (network blocked).
// Values are typed loosely so only OUR code is checked; signatures that affect control flow are exact.
declare module "react" {
  export type ReactNode = any;
  export type ReactElement = any;
  export type CSSProperties = Record<string, any>;
  export type ComponentProps<T> = any;
  export type ComponentPropsWithoutRef<T> = any;
  export type ComponentType<P = any> = any;
  export type FC<P = any> = any;
  export type ElementType = any;
  export type Ref<T> = any;
  export type RefObject<T> = { current: T };
  export type MutableRefObject<T> = { current: T };
  export type Dispatch<A> = (a: A) => void;
  export type SetStateAction<S> = S | ((prev: S) => S);
  export type FormEvent<T = any> = any;
  export type ChangeEvent<T = any> = any;
  export type KeyboardEvent<T = any> = any;
  export type MouseEvent<T = any> = any;
  export type PointerEvent<T = any> = any;
  export type FocusEvent<T = any> = any;
  export type DragEvent<T = any> = any;
  export type TouchEvent<T = any> = any;
  export type ButtonHTMLAttributes<T> = Record<string, any>;
  export type InputHTMLAttributes<T> = Record<string, any>;
  export type TextareaHTMLAttributes<T> = Record<string, any>;
  export type SelectHTMLAttributes<T> = Record<string, any>;
  export type HTMLAttributes<T> = Record<string, any>;
  export type AnchorHTMLAttributes<T> = Record<string, any>;
  export type SVGProps<T> = Record<string, any>;
  export type JSX = any;
  export function useState<S>(init: S | (() => S)): [S, Dispatch<SetStateAction<S>>];
  export function useState<S = undefined>(): [S | undefined, Dispatch<SetStateAction<S | undefined>>];
  export function useRef<T>(init: T): MutableRefObject<T>;
  export function useRef<T>(init: T | null): RefObject<T | null>;
  export function useRef<T = undefined>(): MutableRefObject<T | undefined>;
  export function useMemo<T>(f: () => T, deps: any[]): T;
  export function useCallback<T extends (...a: any[]) => any>(f: T, deps: any[]): T;
  export function useEffect(f: () => any, deps?: any[]): void;
  export function useLayoutEffect(f: () => any, deps?: any[]): void;
  export function useTransition(): [boolean, (f: () => any) => void];
  export function useActionState<S, P>(action: (s: S, p: P) => Promise<S>, init: S, permalink?: string): [S, (p: P) => void, boolean];
  export function useId(): string;
  export function useDeferredValue<T>(v: T): T;
  export function useReducer(...a: any[]): any;
  export function useContext<T>(c: any): T;
  export function useSyncExternalStore<T>(s: any, g: () => T, gs?: () => T): T;
  export function useOptimistic<T>(s: T, ...a: any[]): [T, (v: any) => void];
  export function createContext<T>(v: T): any;
  export function cache<T extends (...a: any[]) => any>(f: T): T;
  export function forwardRef<T, P = any>(f: any): any;
  export function memo<T>(c: T): T;
  export function startTransition(f: () => any): void;
  export const Fragment: any;
  export const StrictMode: any;
  export const Suspense: any;
  export const Children: any;
  export function isValidElement(x: any): boolean;
  export function cloneElement(...a: any[]): any;
  const React: any;
  export default React;
}
declare module "react-dom" { export function useFormStatus(): { pending: boolean }; export function createPortal(...a: any[]): any; export function flushSync(f: () => any): void; }
declare module "react-dom/client";
declare module "react/jsx-runtime";
declare module "next" { export type Metadata = any; export type Viewport = any; export type NextConfig = any; export namespace MetadataRoute { type Sitemap = any[]; type Robots = any; type Manifest = any } }
declare module "next/navigation" {
  export function redirect(url: string, type?: any): never;
  export function permanentRedirect(url: string): never;
  export function notFound(): never;
  export function useRouter(): any;
  export function usePathname(): string;
  export function useSearchParams(): any;
  export function useParams<T = any>(): T;
}
declare module "next/server" { export type NextRequest = any; export const NextResponse: any; export type NextResponse = any; export function after(f: () => any): void; }
declare module "next/headers" { export function headers(): Promise<any>; export function cookies(): Promise<any>; }
declare module "next/cache" { export function revalidatePath(p: string, t?: string): void; export function revalidateTag(t: string): void; export function unstable_cache<T>(f: T, ...a: any[]): T; }
declare module "next/link" { const Link: any; export default Link; }
declare module "next/image" { const Image: any; export default Image; }
declare module "next/font/google";
declare module "next/og" { export const ImageResponse: any; }
declare module "next/*";
declare module "framer-motion";
declare module "lucide-react";
declare module "@supabase/ssr";
declare module "@supabase/supabase-js" { export type User = any; export type Session = any; export type SupabaseClient<T = any> = any; export type AuthError = any; export type EmailOtpType = any; export function createClient<T = any>(...a: any[]): any; }
declare module "server-only";
declare namespace JSX {
  type Element = any;
  interface ElementClass { render: any }
  interface ElementAttributesProperty { props: {} }
  interface ElementChildrenAttribute { children: {} }
  interface IntrinsicAttributes { key?: any }
  interface IntrinsicElements { [name: string]: any }
}

declare namespace React { type ReactNode = any; type CSSProperties = Record<string, any>; type ComponentProps<T> = any; type ElementType = any; type FormEvent<T = any> = any; type ChangeEvent<T = any> = any; type KeyboardEvent<T = any> = any; type MouseEvent<T = any> = any; type PointerEvent<T = any> = any; type ReactElement = any; }
