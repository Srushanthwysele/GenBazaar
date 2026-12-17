import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
const MAX_VIDEO_SECONDS = 15;

function cameraError(error) {
  if (error?.name === "NotAllowedError" || error?.name === "SecurityError") return "Camera permission was denied. Allow camera access or upload a video.";
  if (error?.name === "NotFoundError") return "No camera was found on this device.";
  if (error?.name === "NotReadableError") return "The camera may be used by another application.";
  return "Camera access failed. Please try again or upload a video.";
}

export default function VideoTryOnPanel({ product, consent, setConsent }) {
  const uploadRef = useRef(null);
  const videoRef = useRef(null);
  const recordVideoRef = useRef(null);
  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const [file, setFile] = useState(null);
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [duration, setDuration] = useState(0);
  const [frames, setFrames] = useState([]);
  const [recordOpen, setRecordOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [cameraErrorMessage, setCameraErrorMessage] = useState("");
  const [cameraLoading, setCameraLoading] = useState(false);
  const [devices, setDevices] = useState([]);
  const [cameraId, setCameraId] = useState("");
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [recordedUrl, setRecordedUrl] = useState("");
  const [activeFrame, setActiveFrame] = useState("");
  const [verifiedAngles, setVerifiedAngles] = useState([]);
  const [rotationStep, setRotationStep] = useState("Front");
  const recordingStartedRef = useRef(0);
  const [videoQuality, setVideoQuality] = useState({
    lighting: { state: "neutral", message: "Upload or record a video to check." },
    clarity: { state: "neutral", message: "Upload or record a video to check." },
    body: { state: "neutral", message: "Upload or record a video to check." },
    framing: { state: "neutral", message: "Upload or record a video to check." },
    movement: { state: "neutral", message: "Upload or record a video to check." },
    angles: { state: "neutral", message: "Upload or record a video to check." },
    duration: { state: "neutral", message: "Upload or record a video to check." },
  });

  function stopStream() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (recordVideoRef.current) recordVideoRef.current.srcObject = null;
  }

  useEffect(() => () => {
    stopStream();
    window.clearInterval(timerRef.current);
  }, []);

  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  useEffect(() => () => { if (recordedUrl) URL.revokeObjectURL(recordedUrl); }, [recordedUrl]);

  useEffect(() => {
    if (!recordOpen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    startCamera(cameraId);
    return () => {
      document.body.style.overflow = previous;
      stopStream();
      window.clearInterval(timerRef.current);
    };
  }, [recordOpen]);

  async function startCamera(deviceId = "") {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraErrorMessage("This browser does not support camera recording.");
      return;
    }
    stopStream();
    setCameraLoading(true);
    setCameraErrorMessage("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: deviceId ? { deviceId: { exact: deviceId } } : { facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      if (recordVideoRef.current) {
        recordVideoRef.current.srcObject = stream;
        await recordVideoRef.current.play();
      }
      const track = stream.getVideoTracks()[0];
      setCameraId(track?.getSettings()?.deviceId || deviceId);
      if (navigator.mediaDevices.enumerateDevices) {
        setDevices((await navigator.mediaDevices.enumerateDevices()).filter((device) => device.kind === "videoinput"));
      }
    } catch (requestError) {
      setCameraErrorMessage(cameraError(requestError));
    } finally {
      setCameraLoading(false);
    }
  }

  async function switchCamera() {
    if (devices.length < 2) return;
    const index = devices.findIndex((device) => device.deviceId === cameraId);
    const next = devices[(index + 1 + devices.length) % devices.length];
    setCameraId(next.deviceId);
    await startCamera(next.deviceId);
  }

  async function getVideoDuration(videoUrl) {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.src = videoUrl;
    await new Promise((resolve, reject) => {
      video.onloadedmetadata = resolve;
      video.onerror = () => reject(new Error("This video could not be read."));
    });
    return Number.isFinite(video.duration) ? video.duration : 0;
  }

  async function extractFrames(videoUrl) {
    const video = document.createElement("video");
    video.src = videoUrl;
    video.muted = true;
    video.playsInline = true;
    await new Promise((resolve, reject) => {
      video.onloadedmetadata = resolve;
      video.onerror = () => reject(new Error("Could not sample video frames."));
    });
    const length = Number.isFinite(video.duration) ? video.duration : 1;
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = Math.round(320 * video.videoHeight / Math.max(1, video.videoWidth));
    const context = canvas.getContext("2d");
    const samples = [];
    for (const point of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      video.currentTime = Math.min(length * point, length);
      await new Promise((resolve) => { video.onseeked = resolve; });
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      samples.push(canvas.toDataURL("image/jpeg", 0.78));
    }
    setFrames(samples);
    analyseVideoFrames(samples, length);
  }

  useEffect(() => {
    if (!recording) return undefined;
    setRotationStep("Front");
    const phases = [[0, "Front"], [3, "Right"], [7, "Back"], [11, "Left"], [14, "Front"]];
    const interval = window.setInterval(() => {
      const elapsed = (Date.now() - recordingStartedRef.current) / 1000;
      setDuration(elapsed);
      setRotationStep([...phases].reverse().find(([at]) => elapsed >= at)?.[1] || "Front");
      if (elapsed >= MAX_VIDEO_SECONDS) stopRecording();
    }, 100);
    timerRef.current = interval;
    return () => window.clearInterval(interval);
  }, [recording]);

  useEffect(() => {
    if (!recordedUrl) return;
    const check = async () => {
      try {
        const video = document.createElement("video");
        video.src = recordedUrl;
        video.muted = true;
        await new Promise((resolve, reject) => { video.onloadedmetadata = resolve; video.onerror = reject; });
        setDuration(Number.isFinite(video.duration) ? video.duration : 0);
      } catch {
        setDuration(0);
      }
    };
    check();
  }, [recordedUrl]);

  useEffect(() => {
    setVerifiedAngles([]);
  }, [product?.id]);

  async function analyseVideoFrames(samples, length) {
    const images = await Promise.all(samples.map((source) => new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = source;
    })));
    const luminance = [];
    const differences = [];
    const analysed = images.map((image) => {
      const canvas = document.createElement("canvas");
      canvas.width = 160;
      canvas.height = Math.max(1, Math.round(160 * image.naturalHeight / image.naturalWidth));
      const context = canvas.getContext("2d", { willReadFrequently: true });
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
      const frameLuminance = [];
      for (let index = 0; index < pixels.length; index += 16) frameLuminance.push(pixels[index] * 0.2126 + pixels[index + 1] * 0.7152 + pixels[index + 2] * 0.0722);
      luminance.push(frameLuminance.reduce((sum, value) => sum + value, 0) / Math.max(1, frameLuminance.length));
      return frameLuminance;
    });
    for (let index = 1; index < analysed.length; index += 1) {
      let difference = 0;
      const count = Math.min(analysed[index].length, analysed[index - 1].length);
      for (let pixel = 0; pixel < count; pixel += 1) difference += Math.abs(analysed[index][pixel] - analysed[index - 1][pixel]);
      differences.push(difference / count);
    }
    const average = luminance.reduce((sum, value) => sum + value, 0) / luminance.length;
    const averageDifference = differences.reduce((sum, value) => sum + value, 0) / Math.max(1, differences.length);
    setVideoQuality({
      lighting: average < 55 ? { state: "warning", message: "Sampled frames appear dark." } : { state: "pass", message: "Sampled-frame lighting is consistent enough for a basic check." },
      clarity: averageDifference < 1 ? { state: "unable", message: "Not enough frame variation to verify blur reliably." } : { state: "pass", message: "Basic sampled-frame detail check passed." },
      body: { state: "unable", message: "Local pose landmarking for every sampled video frame is not enabled." },
      framing: { state: "unable", message: "Automatic product-specific body framing could not be verified reliably." },
      movement: averageDifference < 1 ? { state: "warning", message: "Very little movement was detected." } : averageDifference > 55 ? { state: "warning", message: "Movement may be too fast." } : { state: "pass", message: "Movement appears reasonably steady." },
      angles: { state: "unable", message: "Automatic angle coverage is unavailable; use the manual 360° guide." },
      duration: length > 15 ? { state: "warning", message: "The video is longer than 15 seconds." } : length < 3 ? { state: "warning", message: "The video is shorter than 3 seconds." } : { state: "pass", message: `${length.toFixed(1)} seconds checked locally.` },
    });
  }

  async function acceptVideo(nextFile) {
    setError("");
    if (!/^(video\/mp4|video\/webm)$/i.test(nextFile.type) && !/\.(mp4|webm)$/i.test(nextFile.name)) {
      setError("Choose a browser-compatible MP4 or WebM video.");
      return;
    }
    if (nextFile.size > MAX_VIDEO_BYTES) {
      setError("Video must be 100 MB or smaller.");
      return;
    }
    const nextUrl = URL.createObjectURL(nextFile);
    const seconds = await getVideoDuration(nextUrl).catch(() => 0);
    if (seconds <= 0) {
      URL.revokeObjectURL(nextUrl);
      setError("The video duration could not be verified.");
      return;
    }
    if (seconds > MAX_VIDEO_SECONDS) {
      URL.revokeObjectURL(nextUrl);
      setError(`Video must be ${MAX_VIDEO_SECONDS} seconds or shorter.`);
      return;
    }
    if (url) URL.revokeObjectURL(url);
    setFile(nextFile);
    setUrl(nextUrl);
    setDuration(seconds);
    extractFrames(nextUrl).catch(() => setFrames([]));
  }

  function closeRecordModal() {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    stopStream();
    window.clearInterval(timerRef.current);
    setRecordOpen(false);
    setRecording(false);
    setCountdown(0);
    if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    setRecordedUrl("");
    setRecordedBlob(null);
  }

  function supportedMimeType() {
    const types = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm", "video/mp4"];
    return types.find((type) => window.MediaRecorder?.isTypeSupported(type)) || "";
  }

  async function beginCountdown() {
    if (!streamRef.current || !window.MediaRecorder) {
      setCameraErrorMessage("Video recording is not supported in this browser. Please upload a video.");
      return;
    }
    setCountdown(3);
    for (let value = 3; value > 0; value -= 1) {
      setCountdown(value);
      await new Promise((resolve) => window.setTimeout(resolve, 1000));
    }
    setCountdown(0);
    startRecording();
  }

  function startRecording() {
    chunksRef.current = [];
    const mimeType = supportedMimeType();
    const recorder = mimeType ? new MediaRecorder(streamRef.current, { mimeType }) : new MediaRecorder(streamRef.current);
    recorderRef.current = recorder;
    recorder.ondataavailable = (event) => { if (event.data.size) chunksRef.current.push(event.data); };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "video/webm" });
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
      const nextUrl = URL.createObjectURL(blob);
      setRecordedBlob(blob);
      setRecordedUrl(nextUrl);
      setRecording(false);
      stopStream();
    };
    setRecording(true);
    setDuration(0);
    recordingStartedRef.current = Date.now();
    recorder.start();
  }

  function stopRecording() {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    window.clearInterval(timerRef.current);
  }

  async function useRecordedVideo() {
    if (!recordedBlob) return;
    const extension = recordedBlob.type.includes("mp4") ? "mp4" : "webm";
    await acceptVideo(new File([recordedBlob], `genbazaar-recording.${extension}`, { type: recordedBlob.type }));
    closeRecordModal();
  }

  function removeVideo() {
    if (url) URL.revokeObjectURL(url);
    setUrl("");
    setFile(null);
    setFrames([]);
    setDuration(0);
  }

  return (
    <section className="vton-upload-panel vton-video-panel" aria-label="Video try-on">
      {!url ? (
        <div className="vton-video-drop">
          <div className="vton-video-placeholder" aria-hidden="true">360°</div>
          <strong>Upload or record a short rotation video</strong>
          <span>MP4 or WebM · up to {MAX_VIDEO_SECONDS} seconds · 100 MB</span>
        </div>
      ) : (
        <div className="vton-video-preview">
          <video ref={videoRef} src={url} playsInline preload="metadata" />
          <span className="vton-video-duration">{duration > 0 ? `${duration.toFixed(1)}s` : ""}</span>
        </div>
      )}
      {url && (
        <div className="vton-video-player-actions">
          <button type="button" onClick={() => videoRef.current?.play()}>Play</button>
          <button type="button" onClick={() => videoRef.current?.pause()}>Pause</button>
          <button type="button" onClick={() => { if (videoRef.current) { videoRef.current.currentTime = 0; videoRef.current.play(); } }}>Replay</button>
          <button type="button" onClick={() => videoRef.current?.requestFullscreen?.()}>Full Screen</button>
        </div>
      )}
      {url && <div className="vton-video-preview-actions"><button type="button" onClick={() => uploadRef.current?.click()}>Change Video</button><button type="button" onClick={removeVideo}>Remove Video</button></div>}
      <div className="vton-upload-actions">
        <button type="button" className="vton-btn vton-btn-secondary" onClick={() => uploadRef.current?.click()}>Upload Video</button>
        <button type="button" className="vton-btn vton-btn-secondary" onClick={() => setRecordOpen(true)}>Record Video</button>
      </div>
      <input ref={uploadRef} hidden type="file" accept="video/mp4,video/webm,.mp4,.webm" onChange={(event) => { if (event.target.files?.[0]) acceptVideo(event.target.files[0]); event.target.value = ""; }} />

      <div className="vton-angle-guide">
        <strong>360° recording guide</strong>
        <ol>
          <li>Face forward with required body parts visible.</li>
          <li>Slowly turn to your right.</li>
          <li>Turn your back to the camera.</li>
          <li>Continue turning left and return to front.</li>
        </ol>
      </div>
      {frames.length > 0 && (
        <section className="vton-angle-coverage" aria-label="360 degree angle coverage">
          <div className="vton-angle-coverage-heading"><strong>360° Angle Coverage</strong><span>{verifiedAngles.length}/4 verified</span></div>
          <div className="vton-angle-progress"><i style={{ width: `${(verifiedAngles.length / 4) * 100}%` }} /></div>
          <div className="vton-angle-frames">
            {["Front", "Right", "Back", "Left"].map((angle, index) => {
              const frame = frames[index];
              const verified = verifiedAngles.includes(angle);
              return <button type="button" key={angle} className={verified ? "verified" : ""} onClick={() => frame && setActiveFrame(frame)}>
                {frame ? <img src={frame} alt={`Sampled frame for ${angle}`} /> : <span className="vton-angle-placeholder">Sample</span>}
                <b>{verified ? "✓" : "○"} {angle}</b>
                <small>{verified ? "Verified" : "Pending / unverified"}</small>
              </button>;
            })}
          </div>
          <p>Angle labels remain pending until reliable pose-orientation detection verifies them.</p>
        </section>
      )}
      {frames.length > 0 && <div className="vton-video-quality" aria-label="Video quality checks">
        {[
          ["Lighting", videoQuality.lighting],
          ["Clarity", videoQuality.clarity],
          ["Body", videoQuality.body],
          ["Framing", videoQuality.framing],
          ["Movement", videoQuality.movement],
          ["Angles", videoQuality.angles],
          ["Duration", videoQuality.duration],
        ].map(([label, item]) => <div key={label} className={`vton-quality-${item.state}`}><b>{item.state === "pass" ? "✓" : item.state === "warning" ? "!" : "?"}</b><span>{label}</span><small>{item.message}</small></div>)}
      </div>}
      {error && <p className="vton-error" role="alert">{error}</p>}

      <label className="vton-consent">
        <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
        <span>I confirm I am at least 18, this is my video or I have permission, and I consent to requested AI video processing.</span>
      </label>
      <p className="vton-video-unavailable">AI Video Try-On generation is not available in the current image-only service. This video is kept locally in this page and is not sent automatically.</p>
      <button type="button" className="vton-btn vton-btn-primary vton-generate" disabled>Generate Video Look — not available</button>

      {recordOpen && createPortal(
        <div className="vton-camera-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeRecordModal(); }}>
          <section className="vton-camera-modal vton-video-modal" role="dialog" aria-modal="true" aria-labelledby="video-record-title">
            <header className="vton-camera-header"><h2 id="video-record-title">Record 360° Video</h2><button type="button" className="vton-camera-close" onClick={closeRecordModal} aria-label="Close recorder">×</button></header>
            <p className="vton-camera-instructions">Stand in a clear area. Slowly turn right, back, left and return to front.</p>
            {recordedUrl ? <video className="vton-recorded-preview" src={recordedUrl} controls playsInline /> : (
              <div className="vton-record-stage">
                <video ref={recordVideoRef} autoPlay muted playsInline />
                <div className="vton-record-full-body-guide" aria-hidden="true"><span /></div>
                {cameraLoading && <div className="vton-camera-loading">Starting camera…</div>}
                {countdown > 0 && <div className="vton-record-countdown">{countdown}</div>}
                {recording && <div className="vton-recording-status"><i />Recording {duration.toFixed(1)}s · {rotationStep} view</div>}
              </div>
            )}
            {cameraErrorMessage && <div className="vton-camera-error" role="alert"><p>{cameraErrorMessage}</p></div>}
            <div className="vton-video-record-actions">
              {recordedUrl ? (
                <><button type="button" className="vton-btn vton-btn-secondary" onClick={() => { URL.revokeObjectURL(recordedUrl); setRecordedUrl(""); setRecordedBlob(null); window.requestAnimationFrame(() => startCamera(cameraId)); }}>Retake Video</button><button type="button" className="vton-btn vton-btn-primary" onClick={useRecordedVideo}>Use This Video</button></>
              ) : (
                <><button type="button" className="vton-btn vton-btn-secondary" disabled={devices.length < 2 || cameraLoading} onClick={switchCamera}>Switch Camera</button>{recording ? <button type="button" className="vton-btn vton-btn-primary" onClick={stopRecording}>Stop Recording</button> : <button type="button" className="vton-btn vton-btn-primary" disabled={cameraLoading || Boolean(cameraErrorMessage)} onClick={beginCountdown}>Start Recording</button>}</>
              )}
              <button type="button" className="vton-camera-cancel" onClick={closeRecordModal}>Cancel</button>
            </div>
          </section>
        </div>,
        document.body,
      )}
      {activeFrame && createPortal(
        <div className="vton-angle-fullscreen" role="dialog" aria-modal="true" onMouseDown={(event) => { if (event.target === event.currentTarget) setActiveFrame(""); }}><button type="button" aria-label="Close sampled frame" onClick={() => setActiveFrame("")}>×</button><img src={activeFrame} alt="Enlarged sampled video frame" /></div>,
        document.body,
      )}
    </section>
  );
}
