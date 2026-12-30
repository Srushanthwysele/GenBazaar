import { useEffect, useRef, useState } from "react";

const SLIDE_DURATION_MS = 2000;
const FADE_DURATION_MS = 300;

export default function EliteMembershipBenefitSlideshow({
  images,
  objectPosition = "center",
  staggerMs = 0,
  paused = false,
  reducedMotion = false,
}) {
  const containerRef = useRef(null);
  const activeIndexRef = useRef(0);
  const failedIndicesRef = useRef(new Set());
  const loadedIndicesRef = useRef(new Set());
  const preloadCacheRef = useRef(new Map());
  const fadeTimeoutRef = useRef(null);
  const animationFrameRef = useRef(null);
  const transitionInProgressRef = useRef(false);
  const mountedRef = useRef(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [incomingIndex, setIncomingIndex] = useState(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [failedIndices, setFailedIndices] = useState(() => new Set());
  const [isVisible, setIsVisible] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      window.clearTimeout(fadeTimeoutRef.current);
      if (animationFrameRef.current !== null) {
        window.cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return undefined;
    if (!("IntersectionObserver" in window)) {
      setIsVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(([entry]) => {
      setIsVisible(entry.isIntersecting);
    }, { threshold: 0.05 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  function recordImageFailure(index) {
    if (failedIndicesRef.current.has(index)) return;
    const nextFailedIndices = new Set(failedIndicesRef.current);
    nextFailedIndices.add(index);
    failedIndicesRef.current = nextFailedIndices;
    if (mountedRef.current) setFailedIndices(nextFailedIndices);
  }

  function recordImageLoad(index) {
    loadedIndicesRef.current.add(index);
  }

  function findNextAvailableIndex(startIndex) {
    for (let offset = 1; offset < images.length; offset += 1) {
      const candidate = (startIndex + offset) % images.length;
      if (!failedIndicesRef.current.has(candidate)) return candidate;
    }
    return null;
  }

  function preloadImage(index) {
    if (failedIndicesRef.current.has(index)) return Promise.resolve(false);
    if (loadedIndicesRef.current.has(index)) return Promise.resolve(true);
    const cachedPromise = preloadCacheRef.current.get(index);
    if (cachedPromise) return cachedPromise;

    const image = new Image();
    const promise = new Promise((resolve) => {
      image.onload = () => {
        recordImageLoad(index);
        resolve(true);
      };
      image.onerror = () => {
        recordImageFailure(index);
        resolve(false);
      };
      image.src = images[index];
    });
    preloadCacheRef.current.set(index, promise);
    return promise;
  }

  async function activateNextAvailableImage(startIndex) {
    let nextIndex = findNextAvailableIndex(startIndex);
    while (nextIndex !== null) {
      const loaded = await preloadImage(nextIndex);
      if (loaded && mountedRef.current) {
        activeIndexRef.current = nextIndex;
        setActiveIndex(nextIndex);
        return;
      }
      nextIndex = findNextAvailableIndex(startIndex);
    }
  }

  useEffect(() => {
    if (!isVisible || reducedMotion || images.length < 2) return;
    const nextIndex = findNextAvailableIndex(activeIndexRef.current);
    if (nextIndex !== null) void preloadImage(nextIndex);
  }, [activeIndex, failedIndices, images, isVisible, reducedMotion]);

  useEffect(() => {
    if (!isVisible || paused || isHovered || reducedMotion || images.length < 2) return undefined;
    let cancelled = false;
    let intervalId;

    const advance = async () => {
      if (transitionInProgressRef.current) return;
      const startingIndex = activeIndexRef.current;
      let nextIndex = findNextAvailableIndex(startingIndex);
      while (nextIndex !== null) {
        const loaded = await preloadImage(nextIndex);
        if (cancelled || !mountedRef.current || paused || isHovered) return;
        if (loaded) break;
        nextIndex = findNextAvailableIndex(startingIndex);
      }
      if (nextIndex === null || cancelled || transitionInProgressRef.current) return;

      transitionInProgressRef.current = true;
      setIncomingIndex(nextIndex);
      animationFrameRef.current = window.requestAnimationFrame(() => {
        if (mountedRef.current) setIsTransitioning(true);
      });
      fadeTimeoutRef.current = window.setTimeout(() => {
        if (!mountedRef.current) return;
        activeIndexRef.current = nextIndex;
        setActiveIndex(nextIndex);
        setIncomingIndex(null);
        setIsTransitioning(false);
        transitionInProgressRef.current = false;
        fadeTimeoutRef.current = null;
        animationFrameRef.current = null;
      }, FADE_DURATION_MS);
    };

    const startTimeout = window.setTimeout(() => {
      void advance();
      intervalId = window.setInterval(() => void advance(), SLIDE_DURATION_MS);
    }, SLIDE_DURATION_MS + staggerMs);

    return () => {
      cancelled = true;
      window.clearTimeout(startTimeout);
      if (intervalId) window.clearInterval(intervalId);
    };
  }, [images.length, isHovered, isVisible, paused, reducedMotion, staggerMs]);

  function handleImageError(index) {
    recordImageFailure(index);
    if (index === incomingIndex) {
      window.clearTimeout(fadeTimeoutRef.current);
      fadeTimeoutRef.current = null;
      if (animationFrameRef.current !== null) {
        window.cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      transitionInProgressRef.current = false;
      setIncomingIndex(null);
      setIsTransitioning(false);
    }
    if (index === activeIndexRef.current) void activateNextAvailableImage(index);
  }

  return (
    <div
      className="elite-membership-benefit-slideshow"
      ref={containerRef}
      aria-hidden="true"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {isVisible && images.map((src, index) => {
        const isActive = index === activeIndex;
        const isIncoming = index === incomingIndex;
        if ((!isActive && !isIncoming) || failedIndices.has(index)) return null;
        return (
          <img
            className={`elite-membership-benefit-slide${isActive ? " is-active" : ""}${isIncoming ? " is-incoming" : ""}${isIncoming && isTransitioning ? " is-transitioning" : ""}`}
            key={src}
            src={src}
            alt=""
            loading="lazy"
            decoding="async"
            draggable="false"
            style={{ objectPosition }}
            onLoad={() => recordImageLoad(index)}
            onError={() => handleImageError(index)}
          />
        );
      })}
    </div>
  );
}
