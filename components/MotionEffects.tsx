"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import Lenis from "lenis";

export function MotionEffects() {
  const pathname = usePathname();
  const router = useRouter();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;

    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.12,
      smoothWheel: true,
      syncTouch: true,
      touchMultiplier: 1.12,
      gestureOrientation: "vertical",
      anchors: true,
    });
    lenisRef.current = lenis;

    return () => {
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (lenis) {
      lenis.resize();
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let disposed = false;
    const elements = Array.from(document.querySelectorAll<HTMLElement>("[data-gsap-reveal]"));
    elements.forEach((element) => element.classList.add("motion-pending"));
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const element = entry.target as HTMLElement;
        element.classList.add("motion-visible");
        observer.unobserve(element);
        void import("gsap").then(({ default: gsap }) => {
          if (!disposed) gsap.fromTo(Array.from(element.children), { y: 9, opacity: 0.7 }, { y: 0, opacity: 1, duration: 0.48, stagger: 0.045, ease: "power2.out", clearProps: "transform,opacity" });
        });
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -4% 0px" });
    elements.forEach((element) => observer.observe(element));

    return () => {
      disposed = true;
      observer?.disconnect();
      elements.forEach((element) => element.classList.remove("motion-pending"));
    };
  }, [pathname]);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const pointerMove = (event: PointerEvent) => {
      document.documentElement.style.setProperty("--pointer-x", `${event.clientX}px`);
      document.documentElement.style.setProperty("--pointer-y", `${event.clientY}px`);
    };
    window.addEventListener("pointermove", pointerMove, { passive: true });

    if (!reduceMotion && window.matchMedia("(hover: hover)").matches) {
      const magneticElements = Array.from(document.querySelectorAll<HTMLElement>("[data-magnetic], .primary-button, .creator-link"));
      const cleanups = magneticElements.map((element) => {
        const move = (event: PointerEvent) => {
          const rect = element.getBoundingClientRect();
          const x = (event.clientX - (rect.left + rect.width / 2)) * 0.12;
          const y = (event.clientY - (rect.top + rect.height / 2)) * 0.12;
          element.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        };
        const reset = () => { element.style.transform = ""; };
        element.addEventListener("pointermove", move);
        element.addEventListener("pointerleave", reset);
        return () => {
          element.removeEventListener("pointermove", move);
          element.removeEventListener("pointerleave", reset);
        };
      });

      return () => {
        window.removeEventListener("pointermove", pointerMove);
        cleanups.forEach((cleanup) => cleanup());
      };
    }

    return () => window.removeEventListener("pointermove", pointerMove);
  }, [pathname]);

  useEffect(() => {
    if (!("startViewTransition" in document)) return;

    const handleClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(target instanceof HTMLAnchorElement)) return;

      const url = new URL(target.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;

      event.preventDefault();
      document.startViewTransition(() => {
        router.push(`${url.pathname}${url.search}${url.hash}`);
      });
    };

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [router]);

  return null;
}
