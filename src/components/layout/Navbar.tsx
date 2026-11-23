"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Logo } from "@/components/ui/Logo";
import { SocialIcon } from "@/components/ui/SocialIcon";
import { brand } from "@/config/brand";
import { authLinks, navLinks } from "@/config/site";
import { useSignedIn } from "@/lib/supabase/use-signed-in";
import { cn } from "@/lib/utils";

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const progressRef = useRef<HTMLDivElement>(null);
  const signedIn = useSignedIn();

  // Glass background + reading-progress bar. Written straight to the DOM (no re-render per scroll).
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      setScrolled(y > 12);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <Container className="pt-3">
        <nav
          aria-label="Main"
          className={cn(
            "relative flex h-16 items-center justify-between overflow-hidden rounded-2xl px-3 transition duration-500 sm:px-5",
            scrolled || open ? "glass shadow-card" : "border border-transparent",
          )}
        >
          <Link href="/" aria-label="Go to homepage" className="relative z-10 rounded-lg">
            <Logo size={36} />
          </Link>

          <ul className="relative z-10 hidden items-center gap-0.5 rounded-full p-1 xl:flex">
            {navLinks.map((link) => {
              const active = isActive(link.href);
              return (
                <li key={link.href} className="relative">
                  {active ? (
                    <motion.span
                      layoutId="nav-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-brand-purple/10"
                    />
                  ) : null}
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative block rounded-full px-4 py-2 text-sm font-medium transition",
                      active ? "text-brand-purple" : "text-ink-soft hover:text-ink",
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="relative z-10 hidden items-center gap-2 xl:flex">
            {signedIn ? (
              <Button href="/dashboard" size="sm">
                Dashboard
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            ) : (
              <>
                <Button href={authLinks.login.href} variant="ghost" size="sm">
                  {authLinks.login.label}
                </Button>
                <Button href={authLinks.register.href} size="sm">
                  {authLinks.register.label}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              </>
            )}
          </div>

          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((value) => !value)}
            className="relative z-10 flex size-11 items-center justify-center rounded-xl text-ink transition hover:bg-ink/5 xl:hidden"
          >
            {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>

          {/* Reading progress */}
          <div
            ref={progressRef}
            aria-hidden="true"
            className={cn("absolute inset-x-0 bottom-0 h-[2px] origin-left bg-brand-gradient transition-opacity", scrolled ? "opacity-100" : "opacity-0")}
            style={{ transform: "scaleX(0)" }}
          />
        </nav>

        <AnimatePresence>
          {open ? (
            <motion.div
              id="mobile-menu"
              key="mobile-menu"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="mt-2 flex max-h-[calc(100dvh-6rem)] flex-col overflow-y-auto rounded-3xl border border-ink/5 bg-white p-3 shadow-lift xl:hidden"
            >
              <ul className="flex flex-col gap-1">
                {navLinks.map((link, index) => {
                  const active = isActive(link.href);
                  return (
                    <motion.li
                      key={link.href}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.04 * index, duration: 0.25 }}
                    >
                      <Link
                        href={link.href}
                        onClick={() => setOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex min-h-13 items-center justify-between rounded-2xl px-4 text-[1.05rem] font-semibold transition",
                          active ? "bg-brand-purple/10 text-brand-purple" : "text-ink hover:bg-mist",
                        )}
                      >
                        {link.label}
                        <ArrowRight className={cn("size-4", active ? "opacity-100" : "opacity-30")} aria-hidden="true" />
                      </Link>
                    </motion.li>
                  );
                })}
              </ul>
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-ink/5 pt-3">
                {signedIn ? (
                  <Button href="/dashboard" className="col-span-2" onClick={() => setOpen(false)}>
                    Go to Dashboard
                  </Button>
                ) : (
                  <>
                    <Button href={authLinks.login.href} variant="secondary" onClick={() => setOpen(false)}>
                      {authLinks.login.label}
                    </Button>
                    <Button href={authLinks.register.href} onClick={() => setOpen(false)}>
                      Get Started
                    </Button>
                  </>
                )}
              </div>
              <div className="mt-3 flex items-center justify-between rounded-2xl bg-mist px-4 py-3">
                <span className="text-xs font-medium text-ink-soft">Follow {brand.shortName}</span>
                <span className="flex gap-1">
                  {brand.socials.map((social) => (
                    <a
                      key={social.platform}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.label}
                      className="flex size-10 items-center justify-center rounded-full text-ink-soft hover:bg-white hover:text-brand-purple"
                    >
                      <SocialIcon platform={social.platform} className="size-4" />
                    </a>
                  ))}
                </span>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </Container>
    </header>
  );
}
