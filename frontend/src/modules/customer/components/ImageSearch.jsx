import { useNavigate } from "react-router-dom";
import { findSimilar, searchable } from "../visualSearch/search";
import PhotoCrop from "./PhotoCrop";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Camera, ImagePlus, X } from "lucide-react";
import { encodeProductPhoto } from "../../seller/productPhoto";
import "./ImageSearch.css";

const formats = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/heic", "image/heif"];
const fileError = "This image cannot be opened. Try a JPEG, PNG or WebP photo.";

function release(stream) {
  stream?.getTracks().forEach(track => {
    track.onended = null;
    track.stop();
  });
}

function cameraError(error) {
  if (["NotAllowedError", "SecurityError"].includes(error.name)) {
    return "Camera access is blocked. Allow camera access in your browser settings and try again.";
  }
  if (error.name === "NotFoundError") return "No camera was found. You can upload a photo instead.";
  return "Camera unavailable. Close other apps using the camera and try again.";
}

export default function ImageSearch({ mobile, onOpen, products }) {
  const navigate = useNavigate();
  const photo = useRef(null);
  const job = useRef(null);
  const [progress, setProgress] = useState("");
  const [captured, setCaptured] = useState(false);
  const dialog = useRef(null);
  const input = useRef(null);
  const video = useRef(null);
  const stream = useRef(null);
  const request = useRef(0);
  const [stage, setStage] = useState("choose");
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");

  function stop() {
    request.current++;
    job.current?.abort();
    job.current = null;
    release(stream.current);
    stream.current = null;
    if (video.current) video.current.srcObject = null;
  }

  function reset(message = "") {
    stop();
    setPreview("");
    setCaptured(false);
    setStage("choose");
    setError(message);
  }

  function close() {
    reset();
    dialog.current?.close();
  }

  useEffect(() => {
    window.addEventListener("pagehide", close);
    return () => {
      window.removeEventListener("pagehide", close);
      stop();
    };
  }, []);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  async function takePhoto() {
    reset();
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(window.isSecureContext ? "Live camera capture is unavailable in this browser." : "Open DailyMrt over HTTPS to use the camera.");
      return;
    }
    const token = request.current;
    setStage("starting");
    try {
      const camera = await navigator.mediaDevices.getUserMedia({
        video: mobile ? { facingMode: { ideal: "environment" } } : true,
        audio: false,
      });
      // Permission may be granted after the sheet has been dismissed.
      if (token !== request.current) return release(camera);
      stream.current = camera;
      camera.getVideoTracks()[0].onended = () => {
        if (token === request.current) reset("Camera disconnected. Try again or upload a photo.");
      };
      video.current.srcObject = camera;
      await video.current.play();
      if (token === request.current) setStage("live");
    } catch (reason) {
      if (token === request.current) reset(cameraError(reason));
    }
  }

  async function capture() {
    const frame = video.current;
    if (!frame.videoWidth || !frame.videoHeight) return reset("No camera frame available. Please try again.");
    let token = request.current;
    try {
      // The shared encoder copies the video frame before encoding asynchronously.
      const encoding = encodeProductPhoto(frame, frame.videoWidth, frame.videoHeight);
      stop();
      token = request.current;
      setStage("saving");
      const blob = await encoding;
      if (token !== request.current) return;
      setPreview(URL.createObjectURL(blob));
      setCaptured(true);
      setStage("review");
    } catch {
      if (token === request.current) reset("Could not capture this photo. Please try again.");
    }
  }

  function upload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    reset();
    if (!formats.includes(file.type)) return setError(fileError);
    setPreview(URL.createObjectURL(file));
    setStage("loading");
  }

  async function crop(canvas) {
    const token = request.current;
    try {
      const blob = await encodeProductPhoto(canvas,canvas.width,canvas.height);
      if (request.current !== token) return;
      setStage("loading");
      setPreview(URL.createObjectURL(blob));
    } catch {
      if (token === request.current) setError("Could not crop this image.");
    }
  }

  async function search() {
    if (job.current) return;
    const controller = new AbortController();
    job.current = controller;
    setError("");
    setProgress("Analysing your photo...");
    setStage("searching");
    try {
      const img = photo.current;
      const blob = await encodeProductPhoto(img, img.naturalWidth, img.naturalHeight);
      if (controller.signal.aborted) return;
      const urls = await findSimilar(blob, products, setProgress, controller.signal);
      if (controller.signal.aborted) return;
      const listings = new Map();
      for (const product of products) {
        if (!searchable(product)) continue;
        if (!listings.has(product.image)) listings.set(product.image, product.id);
      }
      // Prefer a single listing per distinct match in the grid.
      const visualIds = urls.filter(url => listings.has(url)).map(url => listings.get(url));
      close();
      navigate("/image-search", {state:{visualIds}});
    } catch (reason) {
      if (controller.signal.aborted) return;
      job.current = null;
      setError(reason.message || "Unable to analyse the image. Please try again.");
      setStage("ready");
    }
  }

  return <>
    <button type="button" className="nav-photo-button" aria-label="Search by image" aria-haspopup="dialog"
      onClick={() => { onOpen(); dialog.current.showModal(); }}>
      <Camera size={20} aria-hidden="true" />
    </button>
    {createPortal(
      <dialog className="image-search" ref={dialog} aria-labelledby="image-search-heading"
        onClose={() => { if (!dialog.current?.open) reset(); }}
        onCancel={close} onClick={event => { if (event.target === dialog.current) close(); }}>
        <div className="image-search-inner">
          <header>
            <h2 id="image-search-heading">Search by image</h2>
            <button type="button" aria-label="Close image search" onClick={close}><X size={20} /></button>
          </header>
          <input type="file" hidden ref={input} accept={formats.join(",")} onChange={upload} />
          {error && <p role="alert">{error}</p>}
          {stage === "choose" && <div className="image-search-options">
            <button type="button" onClick={takePhoto}><Camera size={23} />Take a photo</button>
            <button type="button" onClick={() => input.current.click()}><ImagePlus size={23} />Upload photo</button>
          </div>}
          {stage === "starting" && <p role="status">Waiting for camera access...</p>}
          {stage === "loading" && <p role="status">Opening photo...</p>}
          {stage === "saving" && <p role="status">Preparing photo...</p>}
          <video ref={video} autoPlay muted playsInline aria-label="Live camera preview" hidden={!["starting","live"].includes(stage)} />
          {stage === "live" && <button type="button" className="image-search-capture" aria-label="Capture photo" onClick={capture} />}
          {preview && <img ref={photo} hidden={stage === "crop"} key={preview} src={preview} alt="Product photo preview"
            onLoad={() => { if (stage === "loading") setStage("ready"); }}
            onError={() => reset(fileError)} />}
          {stage === "review" && <div className="image-search-options">
            <button type="button" onClick={takePhoto}>Retake</button>
            <button type="button" className="image-search-primary" onClick={() => setStage("ready")}>Use photo</button>
          </div>}
          {stage === "crop" && <PhotoCrop source={photo.current} apply={crop} cancel={() => setStage("ready")} />}
          {stage === "ready" && <>
            <div className="image-search-tools">
              <button type="button" onClick={() => setStage("crop")}>Crop</button>
              {captured && <button type="button" onClick={takePhoto}>Retake</button>}
              <button type="button" onClick={() => reset()}>Choose another photo</button>
            </div>
            <button type="button" className="image-search-primary" onClick={search}>Search Similar Products</button>
          </>}
          {stage === "searching" && <p className="image-progress" role="status"><progress />{progress}</p>}
          {!["choose","crop","ready"].includes(stage) && <button type="button" className="image-search-reset" onClick={() => reset()}>
            {stage === "searching" ? "Cancel search" : "Back to options"}
          </button>}
        </div>
      </dialog>, document.body
    )}
  </>;
}
