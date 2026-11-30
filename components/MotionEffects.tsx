"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";

export function MotionEffects() {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;

    const lenis = new Lenis({
      lerp: 0.12,
      smoothWheel: true,
      syncTouch: true,
      touchMultiplier: 1.12,
      gestureOrientation: "vertical",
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
      lenis.scrollTo(0, { immediate: true });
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

  return null;
}
