import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion, useInView } from "../hooks/useInView.js";
import { roboticsMedia } from "../data/roboticsMedia.js";

/**
 * Media primitives with graceful degradation:
 *  - videos load lazily, autoplay muted only when visible and motion is OK,
 *    and pause when scrolled away (no continuous decoding off-screen);
 *  - if a video can't play it falls back to `fallbackImage`, then `poster`;
 *  - if nothing can be shown the whole figure removes itself — never a broken
 *    image icon or an empty player.
 */

export function MediaVideo({ media, priority = false, autoPlay = true, onUnavailable, className = "" }) {
  const [wrapRef, inView] = useInView({ rootMargin: "200px" });
  const videoRef = useRef(null);
  const [loaded, setLoaded] = useState(priority);
  const [failed, setFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const userPaused = useRef(false);
  const reduced = prefersReducedMotion();
  const shouldAutoplay = autoPlay && !reduced;

  useEffect(() => {
    if (inView) setLoaded(true);
  }, [inView]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !loaded || failed) return;
    if (inView && shouldAutoplay && !userPaused.current) {
      v.play().catch(() => {
        /* Autoplay can be blocked; controls remain available. */
      });
    } else if (!inView && !v.paused) {
      v.pause();
    }
  }, [inView, loaded, failed, shouldAutoplay]);

  useEffect(() => {
    if (failed && posterFailed && !media.fallbackImage) onUnavailable?.();
  }, [failed, posterFailed, media.fallbackImage, onUnavailable]);

  const ratio = `${media.width} / ${media.height}`;

  if (failed) {
    const img = !reduced && media.fallbackImage ? media.fallbackImage : media.poster;
    if (!img || posterFailed) return null;
    return (
      <img
        src={img}
        alt={media.title}
        width={media.width}
        height={media.height}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        onError={() => setPosterFailed(true)}
        className={`block w-full h-auto ${className}`}
        style={{ aspectRatio: ratio }}
      />
    );
  }

  const sources = media.sources || [];
  return (
    <div ref={wrapRef} className={`relative ${className}`} style={{ aspectRatio: ratio }}>
      <video
        ref={videoRef}
        className="block w-full h-full object-contain bg-black"
        poster={media.poster}
        muted
        loop
        playsInline
        controls
        preload={loaded ? "metadata" : "none"}
        aria-label={`${media.title}. ${media.caption}`}
        onPause={() => {
          // Remember a manual pause made while visible so we don't fight the user.
          if (videoRef.current && inView && document.visibilityState === "visible") {
            userPaused.current = true;
          }
        }}
        onPlay={() => {
          userPaused.current = false;
        }}
      >
        {loaded &&
          sources.map((s, i) => (
            <source
              key={s.src}
              src={s.src}
              type={s.type}
              onError={i === sources.length - 1 ? () => setFailed(true) : undefined}
            />
          ))}
      </video>
    </div>
  );
}

export function MediaImage({ media, priority = false, onUnavailable, className = "" }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (failed) onUnavailable?.();
  }, [failed, onUnavailable]);
  if (failed) return null;
  const img = (
    <img
      src={media.src}
      alt={`${media.title}. ${media.caption}`}
      width={media.width}
      height={media.height}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailed(true)}
      className="block w-full h-auto"
    />
  );
  return (
    <a
      href={media.src}
      target="_blank"
      rel="noopener noreferrer"
      className={`r-focus block ${media.paper ? "bg-white p-2 sm:p-3" : ""} ${className}`}
      aria-label={`Open full-size figure: ${media.title}`}
    >
      {img}
    </a>
  );
}

/**
 * Figure with title, caption and provenance. Accepts a media key from
 * roboticsMedia.js or a media object. Returns null when the asset is missing.
 */
export function MediaFigure({ media: mediaOrKey, priority = false, compact = false, className = "", autoPlay = true }) {
  const media = typeof mediaOrKey === "string" ? roboticsMedia[mediaOrKey] : mediaOrKey;
  const [unavailable, setUnavailable] = useState(false);
  if (!media || unavailable) return null;
  const markUnavailable = () => setUnavailable(true);

  return (
    <figure className={`overflow-hidden rounded-xl border border-line bg-surface ${className}`}>
      {media.kind === "video" ? (
        <MediaVideo media={media} priority={priority} autoPlay={autoPlay} onUnavailable={markUnavailable} />
      ) : (
        <MediaImage media={media} priority={priority} onUnavailable={markUnavailable} />
      )}
      <figcaption className={`border-t border-line ${compact ? "px-3 py-2.5" : "px-4 py-3"}`}>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-fg">{media.title}</span>
          {media.synthetic && (
            <span className="r-label rounded-full bg-amber-soft px-2 py-0.5 text-[0.62rem] text-amber">
              Synthetic scene
            </span>
          )}
        </div>
        {!compact && <p className="mt-1 text-xs leading-relaxed text-muted">{media.caption}</p>}
        <p className="mt-1.5 flex items-start gap-1.5 font-mono text-[0.68rem] leading-snug text-subtle">
          <span aria-hidden="true" className="mt-[3px] inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
          <span>
            <span className="sr-only">Source: </span>
            {media.provenance}
          </span>
        </p>
      </figcaption>
    </figure>
  );
}
