"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function BessFrameByFrame({ children }: { children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const section = root.current;
    const media = video.current;
    if (!section || !media) return;
    let alive = true;
    const fitTitle = () => {
      if (!alive) return;
      const heading = section.querySelector<HTMLElement>('#about-heading');
      if (!heading) return;
      const widths = Array.from(heading.querySelectorAll<HTMLElement>(':scope > .bess-letter-word')).map(line => line.offsetWidth);
      const widest = Math.max(...widths);
      if (widest > 0) heading.style.fontSize = `${parseFloat(getComputedStyle(heading).fontSize) * heading.clientWidth / widest}px`;
    };
    document.fonts.ready.then(fitTitle);
    window.addEventListener('resize', fitTitle);
    gsap.registerPlugin(ScrollTrigger);
    const motion = gsap.matchMedia();
    let target = 0;
    let priming = false;
    let primed = false;
    const seek = () => {
      if (!alive) return;
      // History restoration can leave the scrub tween ahead of the actual page.
      // Never show an advanced frame before the section reaches its sticky top.
      if (section.getBoundingClientRect().top > 0) target = 0;
      if (!priming && !media.seeking && Number.isFinite(media.duration) && media.duration > 0) {
        const time = Math.max(0.001, target * Math.max(0, media.duration - 1 / 30));
        if (Math.abs(media.currentTime - time) > 1 / 60) media.currentTime = time;
      }
    };
    // iOS decodes the scrub video only after playback is requested.
    const prime = () => {
      if (!alive || primed || priming) return;
      priming = true;
      media.muted = true;
      void media.play().then(() => {
        media.pause();
        priming = false;
        if (!alive) return;
        primed = true;
        seek();
      }).catch(() => { priming = false; });
    };
    const visible = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) prime();
    }, { rootMargin: "100% 0px", threshold: 0 });
    visible.observe(media);
    // Prepare the first decoded frame while the visitor is still on the hero.
    // The poster remains visible if mobile playback is blocked.
    prime();
    section.addEventListener('touchstart', prime, { passive: true });
    media.addEventListener("loadedmetadata", seek);
    media.addEventListener("loadeddata", seek);
    media.addEventListener("seeked", seek);
    const resetBeforeSticky = () => {
      if (section.getBoundingClientRect().top > 0) seek();
    };
    const restore = () => {
      if (!alive) return;
      media.pause();
      ScrollTrigger.refresh();
      resetBeforeSticky();
    };
    window.addEventListener('scroll', resetBeforeSticky, { passive: true });
    window.addEventListener('pageshow', restore);
    motion.add("(prefers-reduced-motion: no-preference)", () => {
      const progress = { value: 0 };
      const timeline = gsap.timeline({ scrollTrigger: { trigger: section, start: "top top", end: "bottom bottom", scrub: .3, invalidateOnRefresh: true } });
      timeline.to(progress, { value: 1, duration: 1, ease: "none", onUpdate: () => { target = progress.value; seek(); } }, 0);
      section.querySelectorAll<HTMLElement>("[data-frame-reveal]").forEach((group, index) => {
        timeline.fromTo(group, { autoAlpha: 0, filter: "blur(24px)", y: () => Math.min(window.innerHeight * .35, 300), scaleY: 1.65, transformOrigin: "center bottom" }, { autoAlpha: 1, filter: "blur(0px)", y: 0, scaleY: 1, duration: .2, ease: "power3.out" }, .05 + index * .115);
      });
      return () => { timeline.scrollTrigger?.kill(); timeline.kill(); };
    }, section);
    return () => { alive = false; visible.disconnect(); section.removeEventListener('touchstart', prime); media.pause(); window.removeEventListener('scroll', resetBeforeSticky); window.removeEventListener('pageshow', restore); window.removeEventListener('resize', fitTitle); motion.revert(); media.removeEventListener("loadedmetadata", seek); media.removeEventListener("loadeddata", seek); media.removeEventListener("seeked", seek); };
  }, []);
  return <section ref={root} className="bess-frame-section" id="about" aria-labelledby="about-heading">
    <noscript><style>{'.bess-frame-scene [data-frame-reveal]{opacity:1!important;visibility:visible!important}'}</style></noscript>
    <div className="bess-about bess-frame-scene">
      <video ref={video} className="bess-frame-video" src="https://bessinski.achen.work/bess_finale-cut-0412.mp4" poster="/bess/framebyframe-poster.jpg" muted playsInline preload="auto" aria-hidden="true" />
      {children}
    </div>
  </section>;
}
