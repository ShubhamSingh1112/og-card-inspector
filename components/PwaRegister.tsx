"use client";

import { useEffect } from "react";

export function PwaRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      const serviceWorkerUrl = new URL("/sw.js", window.location.href).href;
      if (process.env.NODE_ENV !== "production") {
        void navigator.serviceWorker.getRegistrations().then((registrations) => Promise.all(
          registrations.filter((registration) => registration.active?.scriptURL === serviceWorkerUrl).map((registration) => registration.unregister()),
        ));
        void caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith("og-card-inspector-")).map((key) => caches.delete(key))));
        return;
      }
      void navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).then((registration) => registration.update()).catch((error: unknown) => {
        console.error("Service worker registration failed:", error);
      });
    }
  }, []);

  return null;
}
