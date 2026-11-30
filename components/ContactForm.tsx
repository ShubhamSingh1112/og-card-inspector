"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Check, LoaderCircle } from "lucide-react";

export function ContactForm() {
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("sending");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(form.entries())) });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Your message could not be sent.");
      setStatus("success"); setMessage("Your note is on its way. Thanks for reaching out."); event.currentTarget.reset();
    } catch (error) { setStatus("error"); setMessage(error instanceof Error ? error.message : "Please try again in a moment."); }
  };

  return <form className="contact-form" onSubmit={submit}>
    <label htmlFor="contact-name">Your name</label><input id="contact-name" name="name" autoComplete="name" maxLength={100} required placeholder="What should we call you?" />
    <label htmlFor="contact-email">Email address</label><input id="contact-email" name="email" type="email" autoComplete="email" maxLength={254} required placeholder="you@example.com" />
    <label htmlFor="contact-subject">What’s on your mind?</label><select id="contact-subject" name="subject" defaultValue="feedback"><option value="feedback">A little feedback</option><option value="support">I need a hand</option><option value="idea">An idea for the studio</option><option value="other">Something else</option></select>
    <label htmlFor="contact-message">Your message</label><textarea id="contact-message" name="message" rows={5} maxLength={4000} required placeholder="Tell us a little more…" />
    <button className="maker-download contact-submit" disabled={status === "sending"}>{status === "sending" ? <LoaderCircle size={17} className="animate-spin" /> : status === "success" ? <Check size={17} /> : <ArrowRight size={17} />}{status === "sending" ? "Sending your note…" : "Send your note"}</button>
    {message && <p className={`contact-feedback ${status}`} role={status === "error" ? "alert" : "status"}>{message}</p>}
    <p className="contact-privacy">By sending this message, you agree to our <a href="/privacy">Privacy Policy</a>.</p>
  </form>;
}
