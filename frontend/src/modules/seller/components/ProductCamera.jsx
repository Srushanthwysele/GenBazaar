import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Camera, ImagePlus, SwitchCamera, X } from "lucide-react";
import { Button } from "../../../components/Ui";
import { encodeProductPhoto } from "../productPhoto";
import "./ProductCamera.css";

function release(camera) {
  camera?.getTracks().forEach(track => {
    track.onended = null;
    track.stop();
  });
}

function cameraError(error) {
  if (error.name === "NotAllowedError" || error.name === "SecurityError") {
    return "Camera access is blocked. Allow camera access in your browser settings and try again.";
  }
  if (error.name === "NotFoundError" || error.name === "OverconstrainedError") {
    return "No camera was found. Connect a camera or choose a photo from your gallery.";
  }
  return "The camera is unavailable. Close other apps using it and try again.";
}

export default function ProductCamera({ onPhoto, onGallery }) {
  const dialog = useRef(null);
  const video = useRef(null);
  const stream = useRef(null);
  const request = useRef(0);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [hasPhotos, setHasPhotos] = useState(false);
  const [shot, setShot] = useState(null);
  const [devices, setDevices] = useState([]);
  const selectedDevice = useRef("");
  const supportsDialog = typeof window.HTMLDialogElement?.prototype.showModal === "function";

  function stop() {
    // A permission prompt may resolve after dismissal or a camera switch.
    request.current++;
    release(stream.current);
    stream.current = null;
    if (video.current) video.current.srcObject = null;
  }

  useEffect(() => {
    window.addEventListener("pagehide", close);
    return () => {
      window.removeEventListener("pagehide", close);
      stop();
    };
  }, []);

  useEffect(() => () => {
    if (shot) URL.revokeObjectURL(shot.url);
  }, [shot]);

  function close() {
    stop();
    dialog.current?.close?.();
    setShot(null);
    setHasPhotos(false);
    setStatus("idle");
  }

  function fail(message) {
    stop();
    setError(message);
    setStatus("error");
  }

  async function start(deviceId = "") {
    stop();
    const token = request.current;
    setShot(null);
    setDevices([]);
    setStatus("starting");
    setError("");
    if (!supportsDialog) {
      fail("This browser cannot open the camera. Please choose a photo from your gallery.");
      return;
    }
    if (!dialog.current.open) dialog.current.showModal();
    if (!navigator.mediaDevices?.getUserMedia) {
      fail(window.isSecureContext ? "This browser does not support live camera capture." : "Open DailyMrt over HTTPS to use the camera.");
      return;
    }
    try {
      const mobile = window.matchMedia("(pointer: coarse)").matches
        || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      const camera = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          width: { ideal: 2048 }, height: { ideal: 1536 },
          ...(deviceId ? { deviceId: { exact: deviceId } } : mobile ? { facingMode: { ideal: "environment" } } : {}),
        },
      });
      if (request.current !== token) {
        release(camera);
        return;
      }
      stream.current = camera;
      const track = camera.getVideoTracks()[0];
      selectedDevice.current = track.getSettings?.().deviceId || deviceId;
      track.onended = () => {
        if (request.current === token) fail("Camera disconnected. Reconnect it and try again.");
      };
      video.current.srcObject = camera;
      await video.current.play();
      if (request.current !== token) return;
      setStatus("live");
      // Camera labels and identifiers may only be exposed after permission.
      const sources = await navigator.mediaDevices.enumerateDevices?.().catch(() => []);
      if (request.current !== token) return;
      const inputs = (sources || []).filter(item => item.kind === "videoinput" && item.deviceId);
      const unique = [...new Map(inputs.map(item => [item.deviceId, item])).values()];
      const active = unique.find(item => item.deviceId === selectedDevice.current)
        || unique.find(item => track.label && item.label === track.label);
      selectedDevice.current = active?.deviceId || deviceId;
      setDevices(unique);
    } catch (reason) {
      if (request.current === token) fail(cameraError(reason));
    }
  }

  function switchCamera() {
    if (!stream.current || devices.length < 2) return;
    const index = devices.findIndex((device) => device.deviceId === selectedDevice.current);
    start(devices[(index + 1) % devices.length].deviceId);
  }

  async function capture() {
    const preview = video.current;
    if (!stream.current || !preview.videoWidth || !preview.videoHeight) return;
    setStatus("saving");
    let token = request.current;
    try {
      const encoding = encodeProductPhoto(preview, preview.videoWidth, preview.videoHeight);
      stop();
      token = request.current;
      const blob = await encoding;
      if (request.current !== token) return;
      setShot({ blob, url: URL.createObjectURL(blob) });
      setStatus("review");
    } catch {
      if (request.current === token) fail("Could not capture the photo. Please try again.");
    }
  }

  async function confirm() {
    const token = ++request.current;
    const file = new File([shot.blob], `product-${Date.now()}.jpg`, { type: shot.blob.type });
    setStatus("saving");
    try {
      await onPhoto(file);
      if (request.current !== token) return;
      setHasPhotos(true);
      start(selectedDevice.current);
    } catch {
      if (request.current !== token) return;
      setError("Could not add this photo. Retry or choose a photo from Gallery.");
      setStatus("review");
    }
  }

  function gallery() {
    close();
    onGallery();
  }

  return <>
    <Button variant="secondary" onClick={() => start()}><Camera size={17} />Take a photo</Button>
    {!supportsDialog && error && <p role="alert">{error}</p>}
    {supportsDialog && createPortal(
      <dialog className="product-camera" ref={dialog} aria-labelledby="product-camera-title" onCancel={close} onClose={() => { if (!dialog.current?.open) stop(); }}>
        <header>
          <h2 id="product-camera-title">{shot ? "Review photo" : "Take a product photo"}</h2>
          <button type="button" aria-label={hasPhotos ? "Done" : "Close camera"} onClick={close}>
            {hasPhotos ? "Done" : <X size={21} />}
          </button>
        </header>
        <div className="product-camera-view">
          <video ref={video} autoPlay muted playsInline hidden={status !== "live" && status !== "starting"} aria-label="Live camera preview" />
          {shot && <img src={shot.url} alt="Captured product" />}
          {error && <p role="alert">{error}</p>}
          {status === "starting" && <p role="status">Waiting for camera access…</p>}
          {status === "saving" && <p role="status">Preparing photo…</p>}
        </div>
        <footer>
          {status === "review" ? (
            <div className="product-camera-actions">
              <Button variant="secondary" onClick={() => start(selectedDevice.current)}>Retake</Button>
              <Button onClick={confirm}>Use Photo</Button>
            </div>
          ) : status === "error" ? (
            <div className="product-camera-actions">
              <Button variant="secondary" onClick={gallery}><ImagePlus size={18} />Gallery</Button>
              <Button onClick={() => start()}>Try again</Button>
            </div>
          ) : (
            <div className="product-camera-controls">
              <button type="button" onClick={gallery} disabled={status === "saving"}>
                <ImagePlus size={22} />Gallery
              </button>
              <button type="button" className="product-camera-shutter" aria-label="Capture photo"
                disabled={status !== "live"} onClick={capture} />
              {devices.length > 1 && <button type="button" onClick={switchCamera} disabled={status !== "live"}>
                <SwitchCamera size={22} />Switch Camera
              </button>}
            </div>
          )}
          {hasPhotos && status === "live" && <p>Take another photo or tap Done to choose the main image.</p>}
        </footer>
      </dialog>, document.body
    )}
  </>;
}
