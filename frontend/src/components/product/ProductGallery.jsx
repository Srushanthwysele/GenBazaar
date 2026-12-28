import { useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";
import { Modal } from "../Ui";

export default function ProductGallery({ images = [], productName, onImageChange, fallbackImage }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [failedImages, setFailedImages] = useState([]);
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

  return <>
    <div className="product-gallery">
      {activeImage && !imageFailed
        ? <button type="button" className="product-gallery-main" onClick={() => setPreviewOpen(true)} aria-label={`Enlarge ${activeImage.alt || productName}`}>
          <img src={imageSource(activeImage)} alt={activeImage.alt || productName} loading="eager"
            onError={() => handleImageError(activeImage)} />
          <span className="product-gallery-zoom" aria-hidden="true"><Maximize2 size={18} /></span>
        </button>
        : <div className="detail-image-placeholder">Product photo unavailable</div>}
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
      {activeImage && <div className="product-gallery-preview">
        {images.length > 1 && <button type="button" aria-label="Previous image" onClick={() => showImage(activeIndex - 1)}><ChevronLeft /></button>}
        <img src={activeImage.src} alt={activeImage.alt || productName} />
        {images.length > 1 && <button type="button" aria-label="Next image" onClick={() => showImage(activeIndex + 1)}><ChevronRight /></button>}
      </div>}
    </Modal>
  </>;
}