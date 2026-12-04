"use client";

import { mediaAsset, mediaCrossOrigin } from "./media-assets";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { Circle } from "lucide-react";
import { BessHeader, Photo, photoBox } from "./BessShared";
import { BessLetters } from "./BessLetters";
import { BessHeroBackdrop, type HeroBackdropHandle } from "./BessHeroBackdrop";
import { parkCover } from "./cover-handoff";
import { heroSlides, initialHeroSlide } from "./hero-slides";
import type { createHeroScene } from "./hero-scene";

export function BessHomeHero() {
  const [active, setActive] = useState<number>(initialHeroSlide);
  const [ready, setReady] = useState(false);
  const [thumbs, setThumbs] = useState(false);
  const backdrop = useRef<HeroBackdropHandle>(null);
  const activeRef = useRef<number>(initialHeroSlide);
  const hero = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cover = useRef<HTMLAnchorElement>(null);
  const scene = useRef<ReturnType<typeof createHeroScene> | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const navigation = useRef<Animation[]>([]);
  const navigating = useRef(false);
  const router = useRouter();
  const selected = heroSlides[active];

  const commit = (href: string) => {
    const photo = cover.current?.querySelector("img");
    if (photo) parkCover(photo);
    router.push(href);
  };

  const navigate = (href: string) => {
    if (navigating.current) return;
    const element = hero.current;
    const image = cover.current;
    if (!element || !image || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      commit(href);
      return;
    }
    navigating.current = true;
    const caption = element.querySelector('.bess-featured-caption[data-active=true]');
    const exitMs = 320;
    const exitStaggerMs = 16;
    const exitStaggerCapMs = 220;
    const expansionMs = 650;
    const groups = Array.from(caption?.querySelectorAll<HTMLElement>('h1, .bess-featured-meta>span, .bess-featured-meta>time') ?? []);
    // The song hero can be shorter than the viewport. Fade the strip it releases
    // inside the home hero too, not only the about section below the home hero.
    const destination = document.createElement('div');
    destination.className = 'bess-song-hero';
    Object.assign(destination.style, { position: 'fixed', top: '0', left: '0', visibility: 'hidden', pointerEvents: 'none' });
    element.append(destination);
    const target = destination.getBoundingClientRect();
    destination.remove();
    element.style.setProperty('--bess-song-bottom', `${target.bottom - element.getBoundingClientRect().top}px`);
    element.closest<HTMLElement>('.bess-site')?.style.setProperty('--bess-red-fade-duration', `${expansionMs}ms`);
    // Preserve the visible section below the hero while its red overlay fades in.
    element.closest<HTMLElement>('.bess-site')?.style.setProperty('--bess-nav-scroll', `${window.scrollY}px`);
    // Reveal the HTML cover and retire the canvas before the next resize.
    element.dataset.navigating = 'true';
    requestAnimationFrame(() => {
      void (async () => {
        if (!hero.current || !cover.current) return;
        const exits: Animation[] = [];
        groups.forEach(group => {
          group.querySelectorAll<HTMLElement>('.bess-letter-word>span').forEach((letter, index) => {
            const exit = letter.animate([
              { opacity: 1, filter: 'blur(0px)', transform: 'translateY(0)' },
              { opacity: 0, filter: 'blur(10px)', transform: 'translateY(.75em)' },
            ], { duration: exitMs, delay: Math.min(index * exitStaggerMs, exitStaggerCapMs), easing: 'cubic-bezier(.76,0,.24,1)', fill: 'forwards' });
            exits.push(exit);
            navigation.current.push(exit);
          });
        });
        try {
          await Promise.all(exits.map(exit => exit.finished));
        } catch {
          return;
        }
        if (!hero.current || !cover.current || !navigating.current) return;
        const bounds = image.getBoundingClientRect();
        const host = image.offsetParent?.getBoundingClientRect() ?? element.getBoundingClientRect();
        const place = (rect: DOMRect) => ({ left: `${rect.left - host.left}px`, top: `${rect.top - host.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
        const from = place(bounds);
        const to = place(target);
        Object.assign(image.style, { position: 'absolute', ...from, zIndex: '0' });
        element.dataset.expanding = 'true';
        const expansion = image.animate([
          { ...from, borderRadius: '5px' },
          { ...to, borderRadius: '0px' },
        ], { duration: expansionMs, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'forwards' });
        navigation.current.push(expansion);
        try {
          await expansion.finished;
        } catch {
          return;
        }
        if (!navigating.current) return;
        commit(href);
      })();
    });
  };

  const prepareNavigation = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    if (href.startsWith('/son')) { event.preventDefault(); navigate(href); }
  };

  useEffect(() => {
    const reset = () => {
      navigation.current.forEach(animation => animation.cancel());
      navigation.current = [];
      navigating.current = false;
      if (hero.current) {
        delete hero.current.dataset.navigating;
        delete hero.current.dataset.expanding;
        hero.current.style.removeProperty('--bess-song-bottom');
        hero.current.closest<HTMLElement>('.bess-site')?.style.removeProperty('--bess-nav-scroll');
        hero.current.closest<HTMLElement>('.bess-site')?.style.removeProperty('--bess-red-fade-duration');
      }
      if (cover.current) {
        for (const property of ['position', 'left', 'top', 'width', 'height', 'z-index']) cover.current.style.removeProperty(property);
      }
    };
    window.addEventListener('pageshow', reset);
    return () => {
      window.removeEventListener('pageshow', reset);
      // Leaving the page must keep the expanded cover up; restoring WebGL here flashes empty.
      if (!navigating.current) reset();
    };
  }, []);

  useEffect(() => {
    for (const slide of heroSlides) if (slide.href.startsWith("/son")) router.prefetch(slide.href);
  }, [router]);

  useEffect(() => {
    const element = hero.current;
    if (!element) return;
    const measure = () => {
      element.querySelectorAll<HTMLElement>('.bess-featured-caption').forEach(caption => {
        const lines = Array.from(caption.querySelectorAll<HTMLElement>('.bess-title-line>span'));
        const widths = lines.map(line => parseFloat(getComputedStyle(line).width));
        const width = Math.min(caption.getBoundingClientRect().width, Math.max(...widths));
        lines.forEach((line, index) => line.style.setProperty('--line-scale', `${width / Math.max(1, widths[index])}`));
        caption.style.setProperty('--title-width', `${width}px`);
      });
    };
    const observer = new ResizeObserver(() => { if (element.dataset.title === "ready") measure(); });
    observer.observe(element);
    let alive = true;
    const reveal = () => {
      if (!alive || element.dataset.title === "ready") return;
      measure();
      element.dataset.title = "ready";
    };
    document.fonts.load('400 1em "Bess Condenso"').then(reveal).catch(reveal);
    const timer = window.setTimeout(reveal, 8000);
    return () => { alive = false; window.clearTimeout(timer); observer.disconnect(); };
  }, []);

  useEffect(() => {
    const element = hero.current;
    if (!element) return;
    let cancelled = false;
    const start = () => {
      if (cancelled || scene.current || element.dataset.pair !== "ready") return;
      import("./hero-scene").then(({ createHeroScene }) => {
        if (cancelled || scene.current || !canvas.current || !hero.current || !cover.current) return;
        scene.current = createHeroScene(canvas.current, hero.current, cover.current, heroSlides.map(slide => mediaAsset(`${slide.image}.webp`)), activeRef.current, setReady, (timeline, index, reduced) => backdrop.current?.select(timeline, index, reduced));
      }).catch(() => { /* The accessible image slider remains usable without WebGL. */ });
    };
    const observer = new MutationObserver(start);
    observer.observe(element, { attributes: true, attributeFilter: ["data-pair"] });
    start();
    return () => { cancelled = true; observer.disconnect(); scene.current?.destroy(); scene.current = null; };
  }, []);

  useEffect(() => {
    const element = hero.current;
    if (!element) return;
    let alive = true;
    const wait = (image: HTMLImageElement | null) => new Promise<void>((resolve) => {
      if (!image || image.complete) { resolve(); return; }
      image.addEventListener("load", () => resolve(), { once: true });
      image.addEventListener("error", () => resolve(), { once: true });
    });
    const reveal = () => {
      if (!alive || element.dataset.pair === "ready") return;
      element.dataset.pair = "ready";
      setThumbs(true);
      backdrop.current?.release();
    };
    const run = async () => {
      const coverImage = cover.current?.querySelector("img") ?? null;
      const backdropImage = element.querySelector<HTMLImageElement>(".bess-hero-backdrop img");
      await Promise.all([wait(coverImage), wait(backdropImage)]);
      try { await coverImage?.decode(); } catch { /* The hero still reveals if decode fails. */ }
      try { await backdropImage?.decode(); } catch { /* The hero still reveals if decode fails. */ }
      reveal();
    };
    const timer = window.setTimeout(reveal, 8000);
    void run();
    return () => { alive = false; window.clearTimeout(timer); };
  }, []);

  const select = (index: number, direction?: number) => {
    if (navigating.current) return;
    if (activeRef.current === index) return;
    activeRef.current = index;
    setActive(index);
    if (scene.current) scene.current.select(index, direction);
    else backdrop.current?.select(null, index, true);
  };
  const move = (direction: number) => select((activeRef.current + direction + heroSlides.length) % heroSlides.length, direction);

  return (
    <section ref={hero} className="bess-home-hero" data-renderer={ready ? "webgl" : "image"} aria-label="Sélection musicale" aria-roledescription="carrousel">
      <BessHeroBackdrop ref={backdrop} cover={cover} hero={hero} />
      <div className="bess-hero-shade" />
      <BessHeader />
      <canvas ref={canvas} className="bess-hero-canvas" aria-hidden="true" />
      <div className="bess-featured"
        onTouchStart={event => { touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; swiped.current = false; }}
        onTouchEnd={event => {
          if (touchStart.current) {
            const dx = touchStart.current.x - event.changedTouches[0].clientX;
            const dy = touchStart.current.y - event.changedTouches[0].clientY;
            if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) { swiped.current = true; move(dx > 0 ? 1 : -1); }
          }
          touchStart.current = null;
        }}
        onTouchCancel={() => { touchStart.current = null; }}
        onClickCapture={event => { if (swiped.current) { event.preventDefault(); swiped.current = false; } }}>
        <a ref={cover} href={selected.href} onClick={event => prepareNavigation(event, selected.href)} className="bess-featured-image" aria-label={`Découvrir ${selected.title}`}><Photo name={selected.image} eager /></a>
        <div className="bess-caption-stack">
          {heroSlides.map((slide, index) => <div key={slide.image} className={`bess-featured-caption bess-caption-${slide.layout}`} data-active={active === index} aria-hidden={active !== index} inert={active !== index}>
            <h1 aria-label={slide.title}><a href={slide.href} onClick={event => prepareNavigation(event, slide.href)}>{slide.lines.map((line, lineIndex) => <span className="bess-title-line" key={line}><span className={lineIndex > 0 ? "bess-title-secondary" : ""}><BessLetters text={line} /></span></span>)}</a></h1>
            <div className="bess-featured-meta"><span><BessLetters text="Réal. Kevin Besse" /></span><time dateTime={slide.date}><BessLetters text={slide.dateLabel} /></time></div>
          </div>)}
        </div>
      </div>
      <p className="bess-sr-only" role="status" aria-live="polite">{selected.title}</p>
      <button className="bess-carousel-arrow bess-carousel-prev" onClick={() => move(-1)} aria-label="Sélection précédente" title="Sélection précédente"><Circle aria-hidden="true" /></button>
      <button className="bess-carousel-arrow bess-carousel-next" onClick={() => move(1)} aria-label="Sélection suivante" title="Sélection suivante"><Circle aria-hidden="true" /></button>
      <div className="bess-thumbnails" role="group" aria-label="Choisir un titre">
        {heroSlides.map((slide, index) => <button key={slide.image} onPointerEnter={event => { if (event.pointerType !== "touch") select(index); }} onFocus={() => select(index)} onClick={() => {
          select(index);
          navigate(slide.href);
        }} onKeyDown={event => {
          if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            const direction = event.key === "ArrowRight" ? 1 : -1;
            const next = (activeRef.current + direction + heroSlides.length) % heroSlides.length;
            select(next, direction);
            event.currentTarget.parentElement?.querySelectorAll("button")[next].focus();
          }
        }} aria-label={`Afficher ${slide.title}`} aria-pressed={active === index} title={slide.title}>
          <span className="bess-thumbnail-image">{thumbs && (
            // eslint-disable-next-line @next/next/no-img-element
            <img crossOrigin={mediaCrossOrigin(`${slide.image}.webp`)} src={mediaAsset(`${slide.image}.webp`)} alt="" width={photoBox[slide.image][0]} height={photoBox[slide.image][1]} loading="lazy" fetchPriority="low" decoding="async" draggable={false} onLoad={event => event.currentTarget.classList.add("is-ready")} />
          )}<span className="bess-thumbnail-marker">play</span>{index === 1 && <span className="bess-thumbnail-new">new</span>}</span>
          <span className="bess-thumbnail-line" />
        </button>)}
      </div>
    </section>
  );
}
