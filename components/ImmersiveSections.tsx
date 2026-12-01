"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Check, Link2, Search, WandSparkles } from "lucide-react";

const workflow = [
  {
    step: "01",
    title: "Drop the link",
    copy: "Inspect any public page and see the metadata platforms are actually reading.",
    icon: Link2,
  },
  {
    step: "02",
    title: "Find the weak spot",
    copy: "Get an explainable score with the exact title, image, URL, or tag to fix.",
    icon: Search,
  },
  {
    step: "03",
    title: "Make it impossible to miss",
    copy: "Create a 1200 × 630 card, publish it, and verify the final social metadata.",
    icon: WandSparkles,
  },
] as const;

export function ImmersiveProofRail() {
  const reduceMotion = useReducedMotion();
  const items = ["META TAGS", "SOCIAL PREVIEW", "HEALTH SCORE", "OG IMAGE STUDIO", "PLATFORM CHECK"];

  return (
    <div className="proof-section" id="proof" data-gsap-reveal>
      <div className="proof-rail" aria-label="OG Inspector features">
        <div className={reduceMotion ? "proof-track proof-track-static" : "proof-track"}>
          {[0, 1, 2].map((copy) => (
            <div className="proof-track-copy" key={copy} aria-hidden={copy !== 0}>
              {items.map((item) => (
                <span key={`${copy}-${item}`}><Check size={14} /> {item}</span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ImmersiveWorkflow() {
  const reduceMotion = useReducedMotion();

  return (
    <section className="workflow-section" id="workflow" data-gsap-reveal>
      <div className="workflow-heading">
        <div>
          <p className="eyebrow">FROM LINK TO LANDING</p>
          <h2>One clean<br /><em>sharing loop.</em></h2>
        </div>
        <p>Inspect the signal. Fix the weak points. Create the visual. Ship with confidence.</p>
      </div>
      <div className="workflow-grid">
        {workflow.map(({ step, title, copy, icon: Icon }, index) => (
          <motion.article
            className="workflow-card"
            key={step}
            initial={reduceMotion ? false : { opacity: 0, y: 24 }}
            whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.48, delay: index * 0.08, ease: [0.2, 0.7, 0.2, 1] }}
            data-magnetic
          >
            <div className="workflow-card-top">
              <span className="workflow-step">{step}</span>
              <span className="workflow-icon"><Icon size={20} /></span>
            </div>
            <h3>{title}</h3>
            <p>{copy}</p>
            <ArrowUpRight className="workflow-arrow" size={22} aria-hidden="true" />
          </motion.article>
        ))}
      </div>
    </section>
  );
}
