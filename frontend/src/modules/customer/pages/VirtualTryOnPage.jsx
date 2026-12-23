import { productSizes } from "../productSizes";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { apiRequest, hasApiSession } from "../../../services/api";
import { formatCurrency } from "../../../utils/formatCurrency.js";
import { isVirtualTryOnEligible } from "../components/virtualTryOnEligibility";
import { ColorButtons } from "../components/ProductSizes";
import { initialProductColor, productColors, productImageViews, selectedProductVariant } from "../productVariants.js";
import { validColor, validSize } from "../productSizes";
import { analysePhotoQuality } from "./photoQualityService";
import VideoTryOnPanel from "./VideoTryOnPanel";

const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const wait = (milliseconds) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));

function modelGarmentCategory(product) {
  const text = `${product?.name || ""} ${product?.productType || ""} ${product?.subcategory || ""} ${product?.specifications?.productType || ""}`.toLowerCase();
  if (/\b(saree|sari|lehenga|sherwani|salwar|dhoti|kurti|kurta|ethnic)\b/.test(text)) return null;
  if (/\b(dress|gown|frock|jumpsuit|romper)\b/.test(text)) return "one-pieces";
  if (/\b(trouser|pants|jeans|shorts|skirt|palazzo|chino)\b/.test(text)) return "bottoms";
  if (/\b(shirt|t[-\s]?shirt|tee|blouse|jacket|blazer|coat|top|tunic|sweater)\b/.test(text)) return "tops";
  return null;
}

function clothingFamily(product) {
  const text = `${product?.name || ""} ${product?.productType || ""} ${product?.specifications?.productType || ""}`.toLowerCase();
  if (/jacket|blazer|coat/.test(text)) return "outerwear";
  if (/saree|sari/.test(text)) return "sarees";
  if (/lehenga/.test(text)) return "lehengas";
  if (/kurti|kurta|ethnic/.test(text)) return "ethnic-tops";
  if (/dress|gown|frock/.test(text)) return "dresses";
  if (/jeans|denim/.test(text)) return "jeans";
  if (/trouser|pants|chino|palazzo/.test(text)) return "trousers";
  if (/shirt/.test(text)) return "shirts";
  if (/t-shirt|tee/.test(text)) return "t-shirts";
  if (/top|tunic/.test(text)) return "tops";
  if (/suit|salwar/.test(text)) return "sets";
  return "other";
}

function relatedFamily(family, department) {
  if (department === "fashion-women") {
    if (family === "sarees") return new Set(["sarees", "lehengas", "ethnic-tops", "dresses", "sets"]);
    if (family === "jeans" || family === "trousers") return new Set(["jeans", "trousers", "tops", "dresses"]);
    return new Set([family, "ethnic-tops", "tops", "dresses", "sets", "jeans", "trousers"]);
  }
  if (department === "fashion-men" && (family === "jeans" || family === "trousers")) {
    return new Set(["jeans", "trousers"]);
  }
  if (family === "shirts") return new Set(["shirts", "t-shirts", "ethnic-tops"]);
  return new Set([family, "shirts", "t-shirts", "ethnic-tops", "trousers", "jeans"]);
}

function meaningfulSubcategory(value) {
  const subcategory = String(value || "").trim();
  if (!subcategory) return "";
  if (/everyday wear|ethnic wear|menswear|womenswear|clothing|collection|royal mens/i.test(subcategory)) return "";
  return subcategory.toLowerCase();
}

function recommendedOutfits(products, selectedProduct, localInference) {
  if (!selectedProduct) return [];
  const department = ["fashion-men", "fashion-women", "kids-baby"].includes(selectedProduct.categoryId)
    ? selectedProduct.categoryId
    : "";
  if (!department) return [];
  const family = clothingFamily(selectedProduct);
  const selectedSubcategory = meaningfulSubcategory(selectedProduct.subcategory);
  const allowed = relatedFamily(family, department);
  const selectedName = String(selectedProduct.name || "").trim().toLowerCase();
  return products
    .filter((item) => item.id !== selectedProduct.id
      && String(item.name || "").trim().toLowerCase() !== selectedName
      && item.categoryId === department
      && (!localInference || modelGarmentCategory(item))
      && isVirtualTryOnEligible(item))
    .map((item, index) => {
      const itemFamily = clothingFamily(item);
      const subcategory = meaningfulSubcategory(item.subcategory);
      let rank = 3;
      if (selectedSubcategory && subcategory && selectedSubcategory === subcategory) rank = 0;
      if (itemFamily === family) rank = Math.min(rank, 1);
      if (allowed.has(itemFamily)) rank = Math.min(rank, 2);
      return { item, rank, index };
    })
    .filter(({ item }) => allowed.has(clothingFamily(item)))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .filter(({ item }, index, list) => list.findIndex(({ item: candidate }) =>
      candidate.id === item.id || String(candidate.name).trim().toLowerCase() === String(item.name).trim().toLowerCase()
    ) === index)
    .slice(0, 8)
    .map(({ item }) => item);
}

function errorMessage(error, fallback) {
  return error instanceof Error ? error.message : fallback;
}

const QUALITY_KEYS = [
  ["lighting", "Good lighting"],
  ["front", "Front-facing"],
  ["clear", "Clear image"],
  ["body", "Body visibility"],
  ["framing", "Suitable framing"],
];

function neutralQuality() {
  return Object.fromEntries(QUALITY_KEYS.map(([key, label]) => [key, { state: "neutral", label, message: "Upload a photo to check." }]));
}

export default function VirtualTryOnPage({ products, user, onAdd }) {
  const { productId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const catalogueProduct = products.find((item) => String(item.id) === String(productId));
  const product = String(location.state?.product?.id) === String(productId)
    ? location.state.product
    : catalogueProduct;
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [consent, setConsent] = useState(false);
  const [config, setConfig] = useState(null);
  const [configLoading, setConfigLoading] = useState(true);
  const [configError, setConfigError] = useState("");
  const [step, setStep] = useState("upload");
  const [status, setStatus] = useState("");
  const [requestId, setRequestId] = useState("");
  const [resultUrl, setResultUrl] = useState("");
  const [isDemo, setIsDemo] = useState(true);
  const [error, setError] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [fullScreenImage, setFullScreenImage] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState(() => initialProductColor(product));
  const [variantError, setVariantError] = useState("");
  const [tryOnMode, setTryOnMode] = useState("photo");
  const [quality, setQuality] = useState(neutralQuality);
  const [qualityChecking, setQualityChecking] = useState(false);
  const [activeQuality, setActiveQuality] = useState("");
  const uploadInput = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const cameraStreamRef = useRef(null);
  const cameraScrollPositionRef = useRef(0);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [cameraDevices, setCameraDevices] = useState([]);
  const [currentCameraId, setCurrentCameraId] = useState("");
  const [capturedUrl, setCapturedUrl] = useState("");
  const [capturedFile, setCapturedFile] = useState(null);

  useEffect(() => {
    setSelectedSize("");
    setSelectedColor(initialProductColor(product));
    setVariantError("");
    setStep("upload");
    setResultUrl("");
    setRequestId("");
  }, [productId]);

  useEffect(() => {
    if (!selectedColor) setSelectedColor(initialProductColor(product));
  }, [product, selectedColor]);

  async function runPhotoAnalysis(url = previewUrl) {
    if (!url) return;
    setQualityChecking(true);
    setQuality(Object.fromEntries(QUALITY_KEYS.map(([key, label]) => [key, { state: "checking", label, message: "Checking image…" }])));
    try {
      setQuality(await analysePhotoQuality(url, product));
    } catch (analysisError) {
      setQuality(Object.fromEntries(QUALITY_KEYS.map(([key, label]) => [key, {
        state: "unable",
        label,
        message: analysisError instanceof Error ? analysisError.message : "Unable to verify reliably.",
      }])));
    } finally {
      setQualityChecking(false);
    }
  }

  useEffect(() => {
    if (previewUrl) runPhotoAnalysis(previewUrl);
  }, [product?.id]);

  function stopCamera() {
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
    cameraStreamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }

  function cameraErrorMessage(cameraException) {
    if (cameraException?.name === "NotAllowedError" || cameraException?.name === "SecurityError") {
      return "Camera permission was denied. Allow camera access in browser settings, or choose Upload Photo.";
    }
    if (cameraException?.name === "NotFoundError" || cameraException?.name === "DevicesNotFoundError") return "No camera was found on this device.";
    if (cameraException?.name === "NotReadableError" || cameraException?.name === "TrackStartError") return "The camera may be used by another application or is unavailable.";
    if (cameraException?.name === "OverconstrainedError") return "The requested camera is unavailable. Try switching cameras.";
    return "Camera access failed. Please try again or upload a photo.";
  }

  async function startCamera(deviceId = "") {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(window.isSecureContext ? "This browser does not support camera access." : "Camera access requires HTTPS or localhost.");
      return;
    }
    stopCamera();
    setCameraLoading(true);
    setCameraError("");
    try {
      const constraints = deviceId
        ? { video: { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false }
        : { video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      cameraStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCurrentCameraId(stream.getVideoTracks()[0]?.getSettings()?.deviceId || deviceId);
      if (navigator.mediaDevices.enumerateDevices) {
        const devices = await navigator.mediaDevices.enumerateDevices();
        setCameraDevices(devices.filter((device) => device.kind === "videoinput"));
      }
    } catch (cameraException) {
      setCameraError(cameraErrorMessage(cameraException));
    } finally {
      setCameraLoading(false);
    }
  }

  useEffect(() => {
    if (!cameraOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    cameraScrollPositionRef.current = window.scrollY;
    document.body.style.overflow = "hidden";
    const handleEscape = (event) => { if (event.key === "Escape") closeCamera(); };
    document.addEventListener("keydown", handleEscape);
    startCamera(currentCameraId);
    return () => {
      stopCamera();
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
      window.scrollTo(0, cameraScrollPositionRef.current);
    };
  }, [cameraOpen]);

  useEffect(() => () => stopCamera(), []);

  useEffect(() => {
    if (!previewUrl.startsWith("blob:")) return undefined;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function loadConfig() {
    let active = true;
    setConfigLoading(true);
    setConfigError("");
    apiRequest("/virtual-try-on/config")
      .then((value) => { if (active) setConfig(value); })
      .catch((requestError) => {
        if (active) setConfigError(errorMessage(requestError, "Virtual Try-On configuration could not be loaded."));
      })
      .finally(() => { if (active) setConfigLoading(false); });
    return () => { active = false; };
  }

  useEffect(loadConfig, []);

  const [outfitStart, setOutfitStart] = useState(0);
  useEffect(() => setOutfitStart(0), [productId, config?.provider]);

  if (!product) {
    return <main className="vton-page vton-unavailable"><h1>Product not found</h1><Link className="vton-btn vton-btn-secondary" to="/shop">Back to Shop</Link></main>;
  }
  if (!isVirtualTryOnEligible(product)) {
    return <main className="vton-page vton-unavailable"><h1>Virtual Try-On unavailable</h1><p>This product is not eligible for Virtual Try-On.</p><Link className="vton-btn vton-btn-secondary" to={`/product/${product.id}`}>Back to Product</Link></main>;
  }

  function selectPhoto(nextFile) {
    setPhotoError("");
    setError("");
    if (!nextFile) return;
    if (!/^(image\/jpeg|image\/png|image\/webp)$/.test(nextFile.type) || !/\.(jpe?g|png|webp)$/i.test(nextFile.name)) {
      setPhotoError("Choose a JPG, JPEG, PNG or WEBP photo.");
      return;
    }
    if (nextFile.size > MAX_PHOTO_BYTES) {
      setPhotoError("Photo must be 10 MB or smaller.");
      return;
    }
    if (requestId) apiRequest(`/virtual-try-on/requests/${requestId}/photo`, { method: "DELETE", authenticated: true }).catch(() => {});
    const nextUrl = URL.createObjectURL(nextFile);
    setPreviewUrl(nextUrl);
    setFile(nextFile);
    setConsent(false);
    setRequestId("");
    setResultUrl("");
    setIsDemo(false);
    setStep("upload");
    runPhotoAnalysis(nextUrl);
  }

  function clearPhoto() {
    setPreviewUrl("");
    setFile(null);
    setConsent(false);
    setQuality(neutralQuality());
    setQualityChecking(false);
  }

  function openCamera() {
    setCapturedUrl("");
    setCapturedFile(null);
    setCameraError("");
    setCameraOpen(true);
  }

  function closeCamera() {
    stopCamera();
    setCameraOpen(false);
    setCapturedUrl((url) => { if (url) URL.revokeObjectURL(url); return ""; });
    setCapturedFile(null);
  }

  function capturePhoto() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !video.videoWidth || !video.videoHeight) {
      setCameraError("The camera preview is not ready yet. Please wait and try again.");
      return;
    }
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) { setCameraError("Could not capture the photo. Please try again."); return; }
      const photo = new File([blob], `genbazaar-camera-${Date.now()}.jpg`, { type: "image/jpeg" });
      setCapturedFile(photo);
      setCapturedUrl(URL.createObjectURL(photo));
      stopCamera();
    }, "image/jpeg", 0.92);
  }

  function retakePhoto() {
    if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    setCapturedUrl("");
    setCapturedFile(null);
    window.requestAnimationFrame(() => startCamera(currentCameraId));
  }

  function useCapturedPhoto() {
    if (!capturedFile) return;
    selectPhoto(capturedFile);
    closeCamera();
  }

  async function switchCamera() {
    if (cameraDevices.length < 2) return;
    const activeIndex = cameraDevices.findIndex((device) => device.deviceId === currentCameraId);
    const nextCamera = cameraDevices[(activeIndex + 1 + cameraDevices.length) % cameraDevices.length];
    setCurrentCameraId(nextCamera.deviceId);
    await startCamera(nextCamera.deviceId);
  }

  function openUploadAlternative() {
    closeCamera();
    window.requestAnimationFrame(() => uploadInput.current?.click());
  }

  async function runTryOn(existingRequestId = "") {
    if (!file) return setPhotoError("Add a photo before generating a look.");
    if (!validColor(productColors(product), selectedColor)) return setError("Please select a colour before generating a look.");
    if (!consent) return setError("Please provide the required consent before processing your photo.");
    const garmentCategory = modelGarmentCategory(product);
    if (localInference && !garmentCategory) return setError("This garment category is not verified for FASHN try-on yet. Try a shirt, top, trousers, jeans, skirt, dress, or jumpsuit instead.");
    if (user?.role !== "customer" || !hasApiSession()) {
      navigate("/login/customer", { state: { returnTo: window.location.pathname, message: "Sign in with your customer account to use Virtual Try-On." } });
      return;
    }
    if (!config?.enabled) return setError("Virtual Try-On is temporarily unavailable. Please try again.");
    setBusy(true);
    setError("");
    setStep("processing");
    setStatus("preparing");
    try {
      const form = new FormData();
      form.append("photo", file);
      form.append("productId", String(product.id));
      form.append("productName", product.name);
      form.append("productCategory", product.categoryId);
      if (localInference) form.append("garmentCategory", garmentCategory);
      form.append("productImageUrl", new URL(garmentImage, window.location.origin).toString());
      form.append("consent", "true");
      form.append("adultConfirmed", "true");
      form.append("idempotencyKey", crypto.randomUUID());
      const endpoint = existingRequestId ? `/virtual-try-on/requests/${existingRequestId}/regenerate` : "/virtual-try-on/requests";
      setStatus("queued");
      const created = await apiRequest(endpoint, { method: "POST", body: form, authenticated: true });
      setRequestId(created.id);
      setIsDemo(Boolean(created.isDemo));
      if (created.isDemo) {
        throw new Error("Demo mode is active: no image model is connected, so no try-on result was generated. Configure a self-hosted FASHN GPU service to enable real generation.");
      }
      for (let attempt = 0; attempt < 90; attempt += 1) {
        await wait(1600);
        const current = await apiRequest(`/virtual-try-on/requests/${created.id}`, { authenticated: true });
        setStatus(current.status);
        if (current.status === "failed") throw new Error("The try-on could not be completed.");
        if (current.status === "completed") {
          const result = await apiRequest(`/virtual-try-on/requests/${created.id}/result`, { authenticated: true });
          const resultData = result.resultData || "";
          if (result.isDemo || !/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(resultData)) {
            throw new Error("The inference service did not return a valid generated image. No demo image will be shown.");
          }
          setResultUrl(resultData);
          setIsDemo(Boolean(result.isDemo));
          setStep("result");
          return;
        }
      }
      throw new Error("This generation is taking longer than expected.");
    } catch (requestError) {
      setError(errorMessage(requestError, "Virtual Try-On could not complete this look. Please try again."));
      setStep("upload");
    } finally {
      setBusy(false);
    }
  }

  async function deletePhoto() {
    try {
      if (requestId) await apiRequest(`/virtual-try-on/requests/${requestId}/photo`, { method: "DELETE", authenticated: true });
      clearPhoto();
      setStep("upload");
      setRequestId("");
      setResultUrl("");
      setFeedback("Photo controls reset for this try-on session.");
    } catch (deleteError) {
      setError(errorMessage(deleteError, "Could not reset the temporary try-on photo."));
    }
  }

  async function sendFeedback(value) {
    if (!requestId) return;
    try {
      await apiRequest(`/virtual-try-on/requests/${requestId}/feedback`, { method: "POST", body: { feedback: value }, authenticated: true });
      setFeedback("Thank you for your feedback.");
    } catch (feedbackError) {
      setFeedback(`Feedback could not be saved. ${errorMessage(feedbackError, "Please try again.")}`);
    }
  }

  function addToCart() {
    const sizes = productSizes({ ...product, selectedColor });
    const colors = productColors(product);
    if (!validSize(sizes, selectedSize) || !validColor(colors, selectedColor)) {
      setVariantError(!validSize(sizes, selectedSize)
        ? "Please select a size before adding this item to your cart."
        : "Please select a colour before adding this item to your cart.");
      return;
    }
    const variant = selectedProductVariant(product, selectedSize, selectedColor);
    const image = productImageViews(product, colors.find((color) => color.value === selectedColor))[0]?.src || product.image;
    onAdd({
      ...product,
      image,
      selectedOption: selectedSize,
      selectedColor,
      variantId: variant.variantId,
      selectedVariantStock: variant.stock,
      price: variant.price ?? product.price,
    }, 1);
  }
  function saveLook() {
    if (!resultUrl) return;
    const link = document.createElement("a");
    link.href = resultUrl;
    link.download = `genbazaar-look-${product.id}.jpg`;
    link.click();
  }

  const originalPrice = Number(product.originalPrice || product.price);
  const offerPrice = Number(product.price);
  const discount = originalPrice > offerPrice ? Math.round(((originalPrice - offerPrice) / originalPrice) * 100) : 0;
  const localInference = config?.provider === "local";
  const eligibleOutfits = recommendedOutfits(products, product, localInference);
  const colors = productColors(product);
  const sizes = productSizes({ ...product, selectedColor });
  const sizeOptions = sizes?.values || [];
  const garmentImage = productImageViews(product, colors.find((color) => color.value === selectedColor))[0]?.src || product.image;
  const photoReady = Boolean(file && previewUrl);
  const garmentSupported = !localInference || Boolean(modelGarmentCategory(product));
  const inferenceReady = Boolean(config?.enabled && config?.mode === "live" && (config?.provider !== "local" || config?.localInferenceReady));
  const generationUnavailableReason = !garmentSupported
    ? "This garment has not been verified for FASHN VTON v1.5. Sarees, lehengas, kurtas/kurtis and other Indian ethnic garments need separate evaluation."
    : config?.unavailableReason
      || config?.settingsUnavailableReason
      || (config?.provider === "local"
        ? "The self-hosted FASHN inference service is not ready. Check its URL, health endpoint, CUDA runtime, package installation and model weights."
        : config?.mode !== "live"
          ? "Real AI generation is unavailable in demo mode. Connect and enable the self-hosted FASHN inference service."
          : "Virtual Try-On is currently unavailable.");
  const inferenceChecks = config?.localInferenceChecks;
  const progressStep = step === "result" || step === "processing" ? 3 : photoReady ? 3 : 2;
  const qualitySummary = qualityChecking
    ? "Checking photo quality locally…"
    : !previewUrl
      ? "Add a photo to begin local quality checks."
      : Object.values(quality).filter((item) => item.state === "warning").length > 0
        ? "Some photo checks need improvement."
        : Object.values(quality).some((item) => item.state === "unable")
          ? "Photo analysed, but some checks could not be verified reliably."
          : "Photo passed the available quality checks.";

  return (
    <main className="vton-page">
      <div className="vton-page-shell">
        <header className="vton-page-header">
          <Link className="vton-back" to={`/product/${product.id}`}>← Back to Product</Link>
          <div className="vton-heading">
            <span className="vton-ai-label">✦ AI-powered shopping</span>
            <h1>{step === "result" ? "Discover Your New Look" : "Your Virtual Fitting Room"}</h1>
            {step !== "result" && <p>Try it on virtually before making it yours.</p>}
          </div>
        </header>

        <div className="vton-mode-switch" role="tablist" aria-label="Try-On mode">
          <button type="button" role="tab" aria-selected={tryOnMode === "photo"} className={tryOnMode === "photo" ? "active" : ""} onClick={() => setTryOnMode("photo")}>Photo Try-On</button>
          <button type="button" role="tab" aria-selected={tryOnMode === "video"} className={tryOnMode === "video" ? "active" : ""} onClick={() => setTryOnMode("video")}>360° Video Try-On</button>
        </div>

        <nav className="vton-progress" aria-label="Virtual fitting progress">
          {["Select Product", tryOnMode === "video" ? "Add Your Video" : "Add Your Photo", "Discover Your Look"].map((label, index) => {
            const number = index + 1;
            const complete = number < progressStep || step === "result";
            const current = number === progressStep && step !== "result";
            return <div className={`vton-progress-step${complete ? " complete" : ""}${current ? " current" : ""}`} key={label}>
              <span className="vton-progress-dot">{complete ? "✓" : number}</span>
              <span>{label}</span>
              {number < 3 && <i />}
            </div>;
          })}
        </nav>

        {step !== "result" ? (
          <>
            {step === "processing" ? (
              <section className="vton-processing-premium" role="status" aria-live="polite">
                <div className="vton-processing-preview">
                  {previewUrl && <img src={previewUrl} alt="Photo being processed" />}
                  <div className="vton-processing-scan" />
                </div>
                <div>
                  <h2>Creating your look</h2>
                  <p>{status === "processing" ? "Generating your new look…" : status === "queued" ? "Analyzing the selected outfit…" : "Preparing your photo…"}</p>
                  <small>No progress percentage is estimated.</small>
                </div>
              </section>
            ) : (
              <div className="vton-layout">
                <section className={`vton-product-panel${tryOnMode === "video" ? " vton-product-panel-sticky" : ""}`} aria-label="Selected product">
                  <div>
                    <div className="vton-product-image"><img src={garmentImage} alt={product.name} /></div>
                    {Array.isArray(product.additionalImages) && product.additionalImages.length > 0 && (
                      <div className="vton-product-views" aria-label="Additional product views">
                        {product.additionalImages.slice(0, 3).map((image, index) => <img key={`${image}-${index}`} src={image} alt={`${product.name} view ${index + 1}`} />)}
                      </div>
                    )}
                  </div>
                  <div className="vton-product-info">
                    <p className="vton-category">{product.category}</p>
                    <h2>{product.name}</h2>
                    <p className="vton-seller">Sold by {product.seller}</p>
                    <div className="vton-prices"><strong>{formatCurrency(offerPrice)}</strong>{originalPrice > offerPrice && <del>{formatCurrency(originalPrice)}</del>}{discount > 0 && <span>{discount}% OFF</span>}</div>
                    {sizeOptions.length > 0 && <div className="vton-sizes"><span>Size</span>{sizeOptions.map((size) => <button type="button" disabled={sizes.stock[size] === 0} className={selectedSize === size ? "selected" : ""} key={size} onClick={() => setSelectedSize(size)}>{size}</button>)}</div>}
                    {colors.length > 0 && <ColorButtons colors={colors} selected={selectedColor} choose={(value) => {
                      const nextSizes = productSizes({ ...product, selectedColor: value });
                      if (selectedSize && !validSize(nextSizes, selectedSize)) setSelectedSize("");
                      setSelectedColor(value);
                      setVariantError("");
                    }} />}
                    {variantError && <p className="vton-error" role="alert">{variantError}</p>}
                    <button type="button" className="vton-change-product" onClick={() => document.querySelector(".vton-outfits")?.scrollIntoView({ behavior: "smooth" })}>Change Product</button>
                  </div>
                </section>

                {tryOnMode === "video" ? (
                  <VideoTryOnPanel key={product.id} product={product} consent={consent} setConsent={setConsent} />
                ) : (
                <section className="vton-upload-panel" aria-label="Customer photo">
                  <div
                    className={`vton-photo-drop${dragActive ? " drag-active" : ""}${previewUrl ? " has-photo" : ""}`}
                    onDragEnter={(event) => { event.preventDefault(); setDragActive(true); }}
                    onDragOver={(event) => { event.preventDefault(); setDragActive(true); }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={(event) => { event.preventDefault(); setDragActive(false); selectPhoto(event.dataTransfer.files?.[0]); }}
                  >
                    {previewUrl ? (
                      <img src={previewUrl} alt="Customer photo preview" />
                    ) : (
                      <div className="vton-drop-placeholder">
                        <div className="vton-body-icon" aria-hidden="true"><i /><b /></div>
                        <strong>Drag and drop your photo here</strong>
                        <span>JPG, JPEG, PNG or WEBP · up to 10 MB</span>
                      </div>
                    )}
                  </div>
                  {previewUrl && <div className="vton-photo-actions"><button type="button" onClick={() => uploadInput.current?.click()}>Change Photo</button><button type="button" onClick={deletePhoto}>Remove Photo</button></div>}
                  <div className="vton-upload-actions">
                    <button type="button" className="vton-btn vton-btn-secondary" onClick={() => uploadInput.current?.click()}>Upload Photo</button>
                    <button type="button" className="vton-btn vton-btn-secondary" onClick={openCamera}>Take a Photo</button>
                  </div>
                  <input ref={uploadInput} hidden type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" onChange={(event) => { selectPhoto(event.target.files?.[0]); event.target.value = ""; }} />

                  <div className="vton-guidelines" aria-label="Photo quality checks">
                    {[["☀", "lighting"], ["◉", "front"], ["◇", "clear"], ["↕", "body"], ["♙", "framing"]].map(([icon, key]) => {
                      const item = quality[key];
                      return <button type="button" key={key} className={`vton-quality-${item.state}`} onClick={() => setActiveQuality(key)} aria-label={`${item.label}: ${item.message}`}>
                        <b>{qualityChecking && item.state === "checking" ? "…" : item.state === "pass" ? "✓" : item.state === "warning" ? "!" : item.state === "unable" ? "?" : icon}</b>
                        <span>{item.label}</span>
                        {item.state !== "neutral" && <small>{item.message}</small>}
                      </button>;
                    })}
                  </div>
                  <p className="vton-quality-summary" role="status">{qualitySummary}</p>
                  <p className="vton-photo-guidance">Photo checks are suggestions, not rejection rules. For shirts and tops, include your shoulders and upper body; for dresses, include your full body. Use a clear, well-lit photo with the garment area visible.</p>
                  {!garmentSupported && <p className="vton-mode-note vton-garment-unavailable" role="note">{generationUnavailableReason}</p>}
                  {activeQuality && <div className="vton-quality-popover" role="dialog" aria-label={`${quality[activeQuality]?.label} details`}>
                    <strong>{quality[activeQuality]?.label}</strong>
                    <p>{quality[activeQuality]?.message}</p>
                    <small>{activeQuality === "lighting" ? "Use even lighting and avoid strong backlight or blown-out highlights." : activeQuality === "front" ? "Face the camera directly with eyes and both sides of the face visible." : activeQuality === "clear" ? "Hold the camera steady, use good focus and a higher-resolution image." : activeQuality === "body" ? "Keep the body parts required for this garment visible and unobstructed." : "Position the required body landmarks within the image edges."}</small>
                    <div><button type="button" onClick={() => runPhotoAnalysis()}>Recheck Photo</button><button type="button" onClick={() => setActiveQuality("")}>Close</button></div>
                  </div>}
                  {photoError && <p className="vton-error" role="alert">{photoError}</p>}
                  <label className="vton-consent">
                    <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
                    <span>I confirm I am at least 18, this is my photo or I have permission, and I consent to AI photo processing for this virtual try-on.</span>
                  </label>
                  <p className="vton-privacy">Shield Your photo is used only for the requested virtual try-on. This page does not save it in local storage.</p>
                  {(configError || error) && <div className="vton-api-error" role="alert"><p>{configError || error}</p>{configError && <button type="button" onClick={() => loadConfig()}>Retry</button>}{error && inferenceReady && garmentSupported && <button type="button" disabled={busy || !photoReady || !consent} onClick={() => runTryOn(requestId)}>Retry generation</button>}</div>}
                  {!inferenceReady && garmentSupported && <div className="vton-inference-status" role="status">
                    <p>{generationUnavailableReason}</p>
                    <button type="button" disabled={configLoading} onClick={() => loadConfig()}>{configLoading ? "Checking…" : "Check again"}</button>
                    {config?.provider === "local" && <details className="vton-inference-diagnostics">
                      <summary>Inference diagnostics</summary>
                      <ul>
                        <li>Backend setting: {config.localInferenceConfigured ? "inference URL configured" : "VIRTUAL_TRYON_LOCAL_URL is empty"}</li>
                        <li>FastAPI service: {config.localServiceReachable ? "reachable" : "not reachable"}</li>
                        <li>Model status: {config.localInferenceReady ? "ready" : `not ready${config.localInferenceReasonCode ? ` (${config.localInferenceReasonCode})` : ""}`}</li>
                        {inferenceChecks && <>
                          <li>Model loading: {inferenceChecks.modelLoadingEnabled === true ? "enabled" : inferenceChecks.modelLoadingEnabled === false ? "disabled" : "not reported"}</li>
                          <li>PyTorch: {inferenceChecks.torchInstalled === true ? "installed" : inferenceChecks.torchInstalled === false ? "not installed" : "not checked"}</li>
                          <li>FASHN package: {inferenceChecks.fashnPackageInstalled === true ? "installed" : inferenceChecks.fashnPackageInstalled === false ? "not installed" : "not checked"}</li>
                          <li>Model weights: {inferenceChecks.modelWeightsPresent === true ? "found" : inferenceChecks.modelWeightsPresent === false ? "not found" : "not checked"}</li>
                          <li>CUDA: {inferenceChecks.cudaAvailable === true ? "available" : inferenceChecks.cudaAvailable === false ? "unavailable" : "not checked"}</li>
                        </>}
                        {config.settingsUnavailableReason && <li>Database settings: {config.settingsUnavailableReason}</li>}
                      </ul>
                    </details>}
                  </div>}
                  <button type="button" className="vton-btn vton-btn-primary vton-generate" disabled={!photoReady || !consent || busy || configLoading || Boolean(configError) || !inferenceReady || !garmentSupported} onClick={() => runTryOn()}>
                    ✦ {configLoading ? "Checking availability…" : "Generate My Look"}
                  </button>
                  <small className="vton-mode-note">{inferenceReady ? `${config.provider === "huggingface" ? "Virtual Try-On" : "FASHN VTON"} ready${config?.inferenceDevice ? ` · ${config.inferenceDevice.toUpperCase()}` : ""}` : "No image is generated until the inference service is ready."}</small>
                </section>
                )}
              </div>
            )}

            {eligibleOutfits.length > 0 && (
              <section className="vton-outfits">
                <div className="vton-outfits-heading"><div><h2>Explore More Looks</h2><p>Your photo can be reused with valid consent.</p></div><div className="vton-carousel-arrows">
                  <button type="button" aria-label="Previous recommendations" disabled={outfitStart === 0} onClick={() => setOutfitStart((start) => Math.max(0, start - 1))}>‹</button>
                  <button type="button" aria-label="Next recommendations" disabled={outfitStart >= Math.max(0, eligibleOutfits.length - 4)} onClick={() => setOutfitStart((start) => Math.min(Math.max(0, eligibleOutfits.length - 4), start + 1))}>›</button>
                </div></div>
                <div className="vton-outfit-carousel">
                  {eligibleOutfits.slice(outfitStart, outfitStart + 4).map((outfit) => (
                    <article className="vton-outfit-card" key={outfit.id}>
                      <img src={outfit.image} alt={outfit.name} />
                      <b>{outfit.name}</b>
                      <strong>{formatCurrency(Number(outfit.price))}</strong>
                      <button type="button" onClick={() => navigate(`/virtual-try-on/${outfit.id}`)}>Try On</button>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </>
        ) : (
          <section className="vton-result">
            <div className="vton-result-grid">
              <figure><div className="vton-result-image"><img src={previewUrl} alt="Original customer photo" /></div><figcaption>Before · Original photo</figcaption></figure>
              <figure><button type="button" className="vton-result-image" onClick={() => setFullScreenImage(resultUrl)}>{resultUrl ? <img src={resultUrl} alt={isDemo ? "Demo sample" : "AI-generated try-on"} /> : <span>Temporary result unavailable</span>}</button><figcaption>After · {isDemo ? "Demo sample" : "AI-generated look"}</figcaption></figure>
            </div>
            {isDemo && <p className="vton-demo-disclaimer">This is a preselected sample photograph and was not generated from your photo or necessarily the selected product.</p>}
            <p className="vton-disclaimer">AI visualization is illustrative and does not guarantee actual garment fit, size, colour or appearance.</p>
            <div className="vton-result-actions">
              <button type="button" className="vton-btn vton-btn-secondary" disabled={busy} onClick={() => runTryOn(requestId)}>Try Again</button>
              <button type="button" className="vton-btn vton-btn-secondary" onClick={() => { setStep("upload"); document.querySelector(".vton-outfits")?.scrollIntoView({ behavior: "smooth" }); }}>Try Another Outfit</button>
              <button type="button" className="vton-btn vton-btn-secondary" onClick={() => setStep("upload")}>Change Photo</button>
              <button type="button" className="vton-btn vton-btn-secondary" onClick={saveLook}>Save Look</button>
              <button type="button" className="vton-btn vton-btn-secondary" onClick={saveLook}>Download Image</button>
              <button type="button" className="vton-btn vton-btn-primary" onClick={addToCart}>Add to Cart</button>
              <Link className="vton-btn vton-btn-secondary" to={`/product/${product.id}`}>Back to Product</Link>
            </div>
            <div className="vton-feedback"><span>How does this look?</span>{[["love", "😍"], ["like", "👍"], ["neutral", "😐"], ["dislike", "👎"]].map(([value, icon]) => <button type="button" key={value} onClick={() => sendFeedback(value)}>{icon}</button>)}</div>
            {feedback && <p className="vton-feedback-note">{feedback}</p>}
          </section>
        )}
      </div>

      {cameraOpen && createPortal(<div className="vton-camera-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeCamera(); }}>
        <section className="vton-camera-modal" role="dialog" aria-modal="true" aria-labelledby="vton-camera-title" onMouseDown={(event) => event.stopPropagation()}>
          <header className="vton-camera-header"><h2 id="vton-camera-title">Take a Photo</h2><button type="button" className="vton-camera-close" aria-label="Close camera" onClick={closeCamera}>×</button></header>
          <p className="vton-camera-instructions">Stand in a well-lit area, face the camera and capture a clear full-body or front-facing photo.</p>
          {capturedUrl ? <div className="vton-camera-stage vton-camera-captured"><img src={capturedUrl} alt="Captured photo preview" /></div> : <div className="vton-camera-stage"><video ref={videoRef} autoPlay muted playsInline /><div className="vton-camera-guide" aria-hidden="true" />{cameraLoading && <div className="vton-camera-loading">Starting camera…</div>}</div>}
          <canvas ref={canvasRef} hidden />
          {cameraError && <div className="vton-camera-error" role="alert"><p>{cameraError}</p><button type="button" className="vton-btn vton-btn-secondary" onClick={openUploadAlternative}>Upload Photo Instead</button></div>}
          <div className="vton-camera-actions">
            {capturedUrl ? (
              <><button type="button" className="vton-camera-cancel" onClick={closeCamera}>Cancel</button><button type="button" className="vton-camera-retake" onClick={retakePhoto}>Retake Photo</button><button type="button" className="vton-camera-use" onClick={useCapturedPhoto}>Use This Photo</button></>
            ) : (
              <>
                <button type="button" className="vton-camera-cancel" onClick={closeCamera}>Cancel</button>
                <button type="button" className="vton-camera-capture" aria-label="Capture Photo" disabled={cameraLoading || Boolean(cameraError)} onClick={capturePhoto}><span aria-hidden="true">▣</span><small>Capture Photo</small></button>
                <button type="button" className="vton-camera-switch" disabled={cameraDevices.length < 2 || cameraLoading} onClick={switchCamera}>Switch Camera</button>
              </>
            )}
          </div>
        </section>
      </div>, document.body)}
      {fullScreenImage && <div className="vton-fullscreen" role="dialog" aria-modal="true" onMouseDown={(event) => { if (event.target === event.currentTarget) setFullScreenImage(""); }}><button type="button" aria-label="Close preview" onClick={() => setFullScreenImage("")}>×</button><img src={fullScreenImage} alt="Full-screen try-on preview" /></div>}
    </main>
  );
}
