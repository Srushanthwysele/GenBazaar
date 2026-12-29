import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";
import { Modal } from "../Ui";

export default function ProductGallery({ images = [], productName, onImageChange, fallbackImage }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [failedImages, setFailedImages] = useState([]);
  const touch = useRef(null);
  const swiped = useRef(false);
  const [fallbackSources, setFallbackSources] = useState({});
  const activeImage = images[activeIndex];
  const imageFailed = activeImage && failedImages.includes(activeImage.src);
  const imageSource = (image) => fallbackSources[image.src] || image.src;

  function handleImageError(image) {
    const currentSource = imageSource(image);
    if (fallbackImage && currentSource !== fallbackImage) {
      setFallbackSources((sources) => ({ ...sources, [image.src]: fallbackImage }));
      return;
    }
    setFailedImages((failed) => [...failed, image.src]);
  }

  function showImage(index) {
    const nextIndex = (index + images.length) % images.length;
    setActiveIndex(nextIndex);
    onImageChange?.(images[nextIndex]);
  }

  const swipeHandlers = images.length > 1 ? {
    onPointerDown() { swiped.current = false; },
    onTouchStart(event) {
      swiped.current = false;
      touch.current = event.touches.length === 1 ? event.touches[0] : null;
    },
    onTouchCancel() { touch.current = null; },
    onTouchEnd(event) {
      const start = touch.current;
      touch.current = null;
      if (!start || !event.changedTouches.length) return;
      const dx = event.changedTouches[0].clientX - start.clientX;
      const dy = event.changedTouches[0].clientY - start.clientY;
      if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy) * 1.3) return;
      swiped.current = true;
      showImage(activeIndex + (dx < 0 ? 1 : -1));
    },
    onClickCapture(event) {
      if (swiped.current && event.detail) event.stopPropagation();
      swiped.current = false;
    },
  } : {};

  return <>
    <div className="product-gallery">
      {activeImage && !imageFailed
        ? <button type="button" className="product-gallery-main" {...swipeHandlers} onClick={() => setPreviewOpen(true)} aria-label={`Enlarge ${activeImage.alt || productName}`}>
          <img src={imageSource(activeImage)} alt={activeImage.alt || productName} loading="eager"
            onError={() => handleImageError(activeImage)} />
          <span className="product-gallery-zoom" aria-hidden="true"><Maximize2 size={18} /></span>
        </button>
        : <div className="detail-image-placeholder" {...swipeHandlers}>Product photo unavailable</div>}
      {images.length > 1 && <div className="product-gallery-thumbnails" aria-label="Product images">
        {images.map((image, index) => <button key={`${image.src}-${index}`} type="button"
          className={index === activeIndex ? "active" : ""}
          aria-label={`Show image ${index + 1} of ${images.length}`}
          aria-pressed={index === activeIndex}
          onClick={() => showImage(index)}>
          <img src={imageSource(image)} alt="" loading="lazy" onError={() => handleImageError(image)} />
        </button>)}
      </div>}
    </div>
    <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} title={`${productName} image preview`}>
      {activeImage && <div className="product-gallery-preview" {...swipeHandlers}>
        {images.length > 1 && <button type="button" aria-label="Previous image" onClick={() => showImage(activeIndex - 1)}><ChevronLeft /></button>}
        <img src={activeImage.src} alt={activeImage.alt || productName} />
        {images.length > 1 && <button type="button" aria-label="Next image" onClick={() => showImage(activeIndex + 1)}><ChevronRight /></button>}
      </div>}
    </Modal>
  </>;
}