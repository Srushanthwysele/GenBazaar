import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

const cardFaces = [
  {
    id: "front",
    src: "/images/elite/membership/membership-front.png",
    className: "elite-membership-card-front",
  },
  {
    id: "back",
    src: "/images/elite/membership/membership-back.png",
    className: "elite-membership-card-back",
  },
];

export default function EliteMembershipCard() {
  const cardRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [lowPerformance, setLowPerformance] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [loadedFaces, setLoadedFaces] = useState(() => new Set());
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setLowPerformance(Boolean(
      (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)
      || (navigator.connection && navigator.connection.saveData),
    ));
  }, []);

  useEffect(() => {
    const node = cardRef.current;
    if (!node) return undefined;
    if (!("IntersectionObserver" in window)) {
      setIsVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(([entry]) => {
      setIsVisible(entry.isIntersecting);
    }, { threshold: 0.1 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReducedMotion(mediaQuery.matches);
    updatePreference();
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener("change", updatePreference);
      return () => mediaQuery.removeEventListener("change", updatePreference);
    }
    mediaQuery.addListener(updatePreference);
    return () => mediaQuery.removeListener(updatePreference);
  }, []);

  const imagesReady = cardFaces.every(({ id }) => loadedFaces.has(id));
  const motionUnavailable = reducedMotion || lowPerformance;
  const canRotate = imagesReady && !imageError && !motionUnavailable;
  const motionPaused = !isVisible || isPaused || !canRotate;

  function markImageLoaded(faceId) {
    setLoadedFaces((loaded) => {
      if (loaded.has(faceId)) return loaded;
      const next = new Set(loaded);
      next.add(faceId);
      return next;
    });
  }

  function toggleRotation() {
    if (!canRotate) return;
    setIsPaused((paused) => !paused);
  }

  return (
    <div className="elite-membership-card-presentation">
      {imageError
        ? <p className="elite-membership-card-error" role="status">Membership card artwork could not be loaded.</p>
        : (
          <div
            className={`elite-membership-card${motionPaused ? " is-motion-paused" : ""}`}
            ref={cardRef}
            role="img"
            aria-label="DailyMrt Elite Privilege membership card, showing its front and reverse artwork."
          >
            <div
              className="elite-membership-card-lift"
              style={{ animationPlayState: isVisible && !isPaused && canRotate ? "running" : "paused" }}
            >
              <div
                className={`elite-membership-card-rotator${canRotate ? " is-auto-rotating" : ""}`}
                style={{ animationPlayState: isVisible && !isPaused && canRotate ? "running" : "paused" }}
              >
                {cardFaces.map(({ id, src, className }) => (
                  <div className={`elite-membership-card-face ${className}`} key={id}>
                    <img
                      src={src}
                      alt=""
                      loading="eager"
                      decoding="async"
                      draggable="false"
                      onLoad={() => markImageLoaded(id)}
                      onError={() => setImageError(true)}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      {!imageError && (
        <button
          type="button"
          className="elite-membership-card-pause"
          onClick={toggleRotation}
          disabled={!canRotate}
          aria-pressed={!canRotate || isPaused}
          aria-label={!canRotate
            ? "Card rotation is unavailable due to image loading or motion settings"
            : isPaused
              ? "Resume membership card rotation"
              : "Pause membership card rotation"}
          title={!canRotate
            ? "Card rotation is unavailable"
            : isPaused
              ? "Resume rotation"
              : "Pause rotation"}
        >
          {!canRotate || isPaused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
        </button>
      )}
    </div>
  );
}
