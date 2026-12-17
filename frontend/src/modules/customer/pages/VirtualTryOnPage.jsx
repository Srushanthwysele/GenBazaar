import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest, hasApiSession } from "../../../services/api";
import { isVirtualTryOnEligible } from "../components/virtualTryOnEligibility";

const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const SAMPLE_RESULT_IMAGES = {
  "fashion-men": "/images/products/fashion-men/mens-kurta.webp",
  "fashion-women": "/images/products/fashion-women/silk-saree.webp",
};
const wait = (milliseconds) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));

function errorMessage(error, fallback) {
  return error instanceof Error ? error.message : fallback;
}

export default function VirtualTryOnPage({ products, user, onAdd }) {
  const { productId } = useParams();
  const navigate = useNavigate();
  const product = products.find((item) => String(item.id) === String(productId));
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [consent, setConsent] = useState(false);
  const [config, setConfig] = useState(null);
  const [configLoading, setConfigLoading] = useState(true);
  const [step, setStep] = useState("upload");
  const [status, setStatus] = useState("");
  const [requestId, setRequestId] = useState("");
  const [resultUrl, setResultUrl] = useState("");
  const [isDemo, setIsDemo] = useState(true);
  const [error, setError] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [reaction, setReaction] = useState("");
  const [busy, setBusy] = useState(false);
  const uploadInput = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const cameraStreamRef = useRef(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [cameraDevices, setCameraDevices] = useState([]);
  const [currentCameraId, setCurrentCameraId] = useState("");
  const [capturedUrl, setCapturedUrl] = useState("");
  const [capturedFile, setCapturedFile] = useState(null);

  function stopCamera() {
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
    cameraStreamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }

  function cameraErrorMessage(error) {
    if (error?.name === "NotAllowedError" || error?.name === "SecurityError") {
      return "Camera permission was denied. Allow camera access in your browser settings, or upload a photo instead.";
    }
    if (error?.name === "NotFoundError" || error?.name === "DevicesNotFoundError") {
      return "No camera was found on this device.";
    }
    if (error?.name === "NotReadableError" || error?.name === "TrackStartError") {
      return "The camera may be used by another application or unavailable. Close other camera apps and try again.";
    }
    if (error?.name === "OverconstrainedError") {
      return "The requested camera is unavailable. Try switching cameras.";
    }
    return "Camera access failed. Please try again or upload a photo.";
  }

  async function startCamera(deviceId = "") {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(window.isSecureContext
        ? "This browser does not support camera access."
        : "Camera access requires HTTPS or localhost.");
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
      const track = stream.getVideoTracks()[0];
      setCurrentCameraId(track?.getSettings()?.deviceId || deviceId);
      if (navigator.mediaDevices.enumerateDevices) {
        const devices = await navigator.mediaDevices.enumerateDevices();
        setCameraDevices(devices.filter((device) => device.kind === "videoinput"));
      }
    } catch (requestError) {
      setCameraError(cameraErrorMessage(requestError));
    } finally {
      setCameraLoading(false);
    }
  }

  useEffect(() => {
    if (!cameraOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function handleEscape(event) {
      if (event.key === "Escape") closeCamera();
    }
    document.addEventListener("keydown", handleEscape);
    startCamera(currentCameraId);
    return () => {
      stopCamera();
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [cameraOpen]);

  useEffect(() => () => stopCamera(), []);

  useEffect(() => {
    if (!previewUrl.startsWith("blob:")) return undefined;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  useEffect(() => {
    let active = true;
    setConfigLoading(true);
    apiRequest("/virtual-try-on/config")
      .then((value) => active && setConfig(value))
      .catch((requestError) => active && setError(`Could not check availability. ${errorMessage(requestError, "Please try again shortly.")}`))
      .finally(() => active && setConfigLoading(false));
    return () => { active = false; };
  }, []);

  if (!product) {
    return (
      <main className="vton-page vton-unavailable">
        <h1>Product not found</h1>
        <Link className="vton-btn vton-btn-secondary" to="/shop">Back to Shop</Link>
      </main>
    );
  }
  if (!isVirtualTryOnEligible(product)) {
    return (
      <main className="vton-page vton-unavailable">
        <h1>Virtual Try-On unavailable</h1>
        <p>This product is not eligible for Virtual Try-On.</p>
        <Link className="vton-btn vton-btn-secondary" to={`/product/${product.id}`}>Back to Product</Link>
      </main>
    );
  }

  function selectPhoto(nextFile) {
    setPhotoError("");
    if (!nextFile) return;
    if (!/^(image\/jpeg|image\/png|image\/webp)$/.test(nextFile.type) || !/\.(jpe?g|png|webp)$/i.test(nextFile.name)) {
      setPhotoError("Choose a JPG, JPEG, PNG or WEBP photo.");
      return;
    }
    if (nextFile.size > MAX_PHOTO_BYTES) {
      setPhotoError("Photo must be 10 MB or smaller.");
      return;
    }
    setPreviewUrl(URL.createObjectURL(nextFile));
    setFile(nextFile);
  }

  function clearPhoto() {
    setPreviewUrl("");
    setFile(null);
    setConsent(false);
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
    setCapturedUrl((url) => {
      if (url) URL.revokeObjectURL(url);
      return "";
    });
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
    const context = canvas.getContext("2d");
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) {
        setCameraError("Could not capture the photo. Please try again.");
        return;
      }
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
    setCameraError("");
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
    if (!file) return setPhotoError("Upload a photo before generating a look.");
    if (!consent) return setError("Confirm consent before processing your photo.");
    if (user?.role !== "customer" || !hasApiSession()) {
      navigate("/login/customer", { state: { returnTo: window.location.pathname, message: "Sign in with your customer account to use Virtual Try-On." } });
      return;
    }
    if (!config?.enabled) return setError("Virtual Try-On is currently unavailable.");

    setBusy(true);
    setError("");
    setStep("processing");
    setStatus("queued");
    try {
      const form = new FormData();
      form.append("photo", file);
      form.append("productId", String(product.id));
      form.append("productName", product.name);
      form.append("productCategory", product.categoryId);
      form.append("productImageUrl", new URL(product.image, window.location.origin).toString());
      form.append("consent", "true");
      form.append("adultConfirmed", "true");
      form.append("idempotencyKey", crypto.randomUUID());
      const endpoint = existingRequestId ? `/virtual-try-on/requests/${existingRequestId}/regenerate` : "/virtual-try-on/requests";
      const created = await apiRequest(endpoint, { method: "POST", body: form, authenticated: true });
      setRequestId(created.id);
      setIsDemo(Boolean(created.isDemo));
      if (created.isDemo) {
        setResultUrl(SAMPLE_RESULT_IMAGES[product.categoryId]);
        setStep("result");
        return;
      }
      for (let attempt = 0; attempt < 90; attempt += 1) {
        await wait(1600);
        const current = await apiRequest(`/virtual-try-on/requests/${created.id}`, { authenticated: true });
        setStatus(current.status);
        if (current.status === "failed") throw new Error("The try-on could not be completed.");
        if (current.status === "completed") {
          const result = await apiRequest(`/virtual-try-on/requests/${created.id}/result`, { authenticated: true });
          setResultUrl(result.resultData || "");
          setIsDemo(Boolean(result.isDemo));
          setStep("result");
          return;
        }
      }
      throw new Error("This generation is taking longer than expected.");
    } catch (requestError) {
      setError(errorMessage(requestError, "Could not create the try-on request."));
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
      setFeedback("Your photo and temporary result have been removed from this session.");
    } catch (deleteError) {
      setError(errorMessage(deleteError, "Could not delete the temporary try-on data."));
    }
  }

  async function sendFeedback(value) {
    setReaction(value);
    if (!requestId) return;
    try {
      await apiRequest(`/virtual-try-on/requests/${requestId}/feedback`, { method: "POST", body: { feedback: value }, authenticated: true });
    } catch (feedbackError) {
      setFeedback(`Feedback could not be saved. ${errorMessage(feedbackError, "Please try again.")}`);
    }
  }

  const originalPrice = Number(product.originalPrice || product.price);
  const offerPrice = Number(product.price);
  const discount = originalPrice > offerPrice ? Math.round(((originalPrice - offerPrice) / originalPrice) * 100) : 0;
  const processingMessage = status === "processing" ? "Creating your personalized look…" : "Preparing your selected outfit…";

  function addToCart() {
    onAdd(product, 1);
  }

  return (
    <main className="vton-page">
      <div className="vton-page-shell">
        <header className="vton-page-header">
          <Link className="vton-back" to={`/product/${product.id}`}><span aria-hidden="true">←</span> Back to Product</Link>
          <div>
            <h1>{step === "result" ? "Your AI Try-On" : "Your Virtual Fitting Room"}</h1>
            {step !== "result" && <p>Discover your perfect look with AI</p>}
          </div>
        </header>

        {step !== "result" ? (
          <div className="vton-layout">
            <section className="vton-product-panel" aria-label="Selected product">
              <div className="vton-image-box vton-product-image"><img src={product.image} alt={product.name} /></div>
              <div className="vton-product-info">
                <p className="vton-category">{product.category}</p>
                <h2>{product.name}</h2>
                <p className="vton-seller">Sold by {product.seller}</p>
                <div className="vton-prices">
                  <strong>₹{offerPrice.toLocaleString("en-IN")}</strong>
                  {originalPrice > offerPrice && <del>₹{originalPrice.toLocaleString("en-IN")}</del>}
                  {discount > 0 && <span>{discount}% OFF</span>}
                </div>
              </div>
            </section>

            <section className="vton-upload-panel" aria-label="Customer photo">
              {step === "processing" ? (
                <div className="vton-processing" role="status" aria-live="polite">
                  <div className="vton-spinner" aria-hidden="true" />
                  <h2>Creating your look</h2>
                  <p>{processingMessage}</p>
                  <small>Generation status: {status || "queued"}. No progress percentage is estimated.</small>
                </div>
              ) : (
                <>
                  <div className="vton-image-box vton-photo-preview">
                    {previewUrl ? <img src={previewUrl} alt="Customer photo preview" /> : (
                      <div className="vton-photo-empty"><b>＋</b><span>Add a clear photo of yourself</span></div>
                    )}
                  </div>
                  {previewUrl && <button type="button" className="vton-text-action" onClick={clearPhoto}>Change Photo / Clear</button>}
                  <div className="vton-upload-actions">
                    <button type="button" className="vton-btn vton-btn-secondary" onClick={() => uploadInput.current?.click()} >Upload Photo</button>
                    <button type="button" className="vton-btn vton-btn-secondary" onClick={openCamera} >Take a Photo</button>
                  </div>
                  <input ref={uploadInput} hidden type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" onChange={(event) => { selectPhoto(event.target.files?.[0]); event.target.value = ""; }} />
                  <p className="vton-guidelines"><strong>Photo guidelines</strong><br />Use a clear, well-lit, front-facing or full-body photograph. Avoid filters, other people and cropped screenshots.</p>
                  {photoError && <p className="vton-error" role="alert">{photoError}</p>}
                  {error && <p className="vton-error" role="alert">{error}</p>}
                  <label className="vton-consent">
                    <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
                    <span>I confirm I am at least 18, this is my photo or I have permission, and I consent to AI processing for this try-on only.</span>
                  </label>
                  <button type="button" className="vton-btn vton-btn-primary vton-generate" disabled={!file || !consent || busy || configLoading || !config?.enabled} onClick={() => runTryOn()}>
                    {configLoading ? "Checking availability…" : "Generate My Look"}
                  </button>
                  <small className="vton-mode-note">{config?.mode === "live" ? "Live AI mode" : "Demo mode: no AI provider request is made."}</small>
                </>
              )}
            </section>
          </div>
        ) : (
          <section className="vton-result">
            <div className="vton-result-grid">
              <figure><div className="vton-image-box"><img src={product.image} alt={product.name} /></div><figcaption>Selected outfit</figcaption></figure>
              <figure><div className="vton-image-box">{resultUrl ? <img src={resultUrl} alt={isDemo ? "Demo sample" : "AI-generated try-on"} /> : <div className="vton-photo-empty">Temporary result unavailable</div>}</div><figcaption>{isDemo ? "Demo sample · not generated from your photo" : "AI-generated result"}</figcaption></figure>
            </div>
            {isDemo && <p className="vton-demo-disclaimer">This is a preselected sample photograph. It was not generated from your photo and may not show the selected product.</p>}
            <p className="vton-disclaimer">AI visualization does not guarantee actual garment fit, size, color or appearance.</p>
            <div className="vton-feedback"><span>How does this look?</span>{[["love", "😍"], ["like", "👍"], ["neutral", "😐"], ["dislike", "👎"]].map(([value, icon]) => <button type="button" key={value} aria-pressed={reaction === value} onClick={() => sendFeedback(value)}>{icon}</button>)}</div>
            {feedback && <p className="vton-feedback-note">{feedback}</p>}
            <div className="vton-result-actions">
              <button type="button" className="vton-btn vton-btn-secondary" disabled={busy} onClick={() => runTryOn(requestId)}>Regenerate Look</button>
              {resultUrl && <a className="vton-btn vton-btn-secondary" href={resultUrl} download={`genbazaar-try-on-${product.id}.jpg`}>Download My Look</a>}
              <button type="button" className="vton-btn vton-btn-secondary" onClick={() => navigate("/shop")}>Try Another Outfit</button>
              <button type="button" className="vton-btn vton-btn-primary" onClick={addToCart}>Add to Cart</button>
              <button type="button" className="vton-btn vton-btn-primary" onClick={() => { addToCart(); navigate("/checkout"); }}>Buy Now</button>
              <button type="button" className="vton-text-action" onClick={deletePhoto}>Delete My Photo</button>
            </div>
          </section>
        )}
      </div>
      {cameraOpen && (
        <div className="vton-camera-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeCamera();
        }}>
          <section className="vton-camera-modal" role="dialog" aria-modal="true" aria-labelledby="vton-camera-title" onMouseDown={(event) => event.stopPropagation()}>
            <header className="vton-camera-header">
              <h2 id="vton-camera-title">Take a Photo</h2>
              <button type="button" className="vton-camera-close" aria-label="Close camera" onClick={closeCamera}>×</button>
            </header>
            <p className="vton-camera-instructions">Stand in a well-lit area, face the camera and capture a clear full-body or front-facing photo.</p>
            {capturedUrl ? (
              <div className="vton-camera-stage vton-camera-captured">
                <img src={capturedUrl} alt="Captured photo preview" />
              </div>
            ) : (
              <div className="vton-camera-stage">
                <video ref={videoRef} autoPlay muted playsInline />
                <div className="vton-camera-guide" aria-hidden="true" />
                {cameraLoading && <div className="vton-camera-loading">Starting camera…</div>}
              </div>
            )}
            <canvas ref={canvasRef} hidden />
            {cameraError && (
              <div className="vton-camera-error" role="alert">
                <p>{cameraError}</p>
                <button type="button" className="vton-btn vton-btn-secondary" onClick={openUploadAlternative}>Upload Photo Instead</button>
              </div>
            )}
            <div className="vton-camera-actions">
              {capturedUrl ? (
                <>
                  <button type="button" className="vton-btn vton-btn-secondary" onClick={retakePhoto}>Retake Photo</button>
                  <button type="button" className="vton-btn vton-btn-primary" onClick={useCapturedPhoto}>Use This Photo</button>
                </>
              ) : (
                <>
                  <button type="button" className="vton-btn vton-btn-secondary" disabled={cameraDevices.length < 2 || cameraLoading} onClick={switchCamera}>Switch Camera</button>
                  <button type="button" className="vton-btn vton-btn-primary" disabled={cameraLoading || Boolean(cameraError)} onClick={capturePhoto}>Capture Photo</button>
                </>
              )}
              <button type="button" className="vton-camera-cancel" onClick={closeCamera}>Cancel</button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
