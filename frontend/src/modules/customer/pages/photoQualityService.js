import { FaceLandmarker, FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";

let visionFilesetPromise;
let faceLandmarkerPromise;
let poseLandmarkerPromise;

async function getVisionFileset() {
  if (!visionFilesetPromise) {
    visionFilesetPromise = FilesetResolver.forVisionTasks("/mediapipe/wasm");
  }
  return visionFilesetPromise;
}

async function getFaceLandmarker() {
  if (!faceLandmarkerPromise) {
    faceLandmarkerPromise = getVisionFileset().then(async (vision) => {
      const options = {
        baseOptions: { modelAssetPath: "/mediapipe/models/face_landmarker.task" },
        runningMode: "IMAGE",
        numFaces: 1,
        minFaceDetectionConfidence: 0.5,
        minFacePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      };
      try {
        return await FaceLandmarker.createFromOptions(vision, { ...options, baseOptions: { ...options.baseOptions, delegate: "GPU" } });
      } catch {
        return FaceLandmarker.createFromOptions(vision, { ...options, baseOptions: { ...options.baseOptions, delegate: "CPU" } });
      }
    }).catch((error) => {
      faceLandmarkerPromise = undefined;
      throw error;
    });
  }
  return faceLandmarkerPromise;
}

async function getPoseLandmarker() {
  if (!poseLandmarkerPromise) {
    poseLandmarkerPromise = getVisionFileset().then(async (vision) => {
      const options = {
        baseOptions: { modelAssetPath: "/mediapipe/models/pose_landmarker_lite.task" },
        runningMode: "IMAGE",
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      };
      try {
        return await PoseLandmarker.createFromOptions(vision, { ...options, baseOptions: { ...options.baseOptions, delegate: "GPU" } });
      } catch {
        return PoseLandmarker.createFromOptions(vision, { ...options, baseOptions: { ...options.baseOptions, delegate: "CPU" } });
      }
    }).catch((error) => {
      poseLandmarkerPromise = undefined;
      throw error;
    });
  }
  return poseLandmarkerPromise;
}

export function framingRequirement(product) {
  const name = `${product?.name || ""} ${product?.category || ""}`.toLowerCase();
  if (/eye|gla|spectacle|sunglass/.test(name)) return "A clear front-facing face";
  if (/shoe|footwear|sandal|heel|sneaker|boot/.test(name)) return "Feet and ankles";
  if (/jean|trouser|pants/.test(name)) return "Waist, hips and legs";
  if (/shirt|t-shirt|top/.test(name)) return "Shoulders and upper body";
  if (/kurti|kurta/.test(name)) return "Torso and lower body";
  if (/saree|dress/.test(name)) return "Full body";
  return "The body area needed for this garment";
}

function visible(landmark) {
  return Boolean(landmark && (landmark.visibility == null || landmark.visibility >= 0.45) && landmark.x >= 0.02 && landmark.x <= 0.98 && landmark.y >= 0.02 && landmark.y <= 0.98);
}

function poseRequirement(product) {
  const name = `${product?.name || ""} ${product?.category || ""}`.toLowerCase();
  if (/eye|gla|spectacle|sunglass/.test(name)) return [0, "face"];
  if (/shoe|footwear|sandal|heel|sneaker|boot/.test(name)) return [27, 28, 31, 32];
  if (/jean|trouser|pants/.test(name)) return [23, 24, 25, 26, 27, 28];
  if (/kurti|kurta/.test(name)) return [11, 12, 23, 24, 25, 26];
  if (/saree|dress/.test(name)) return [11, 12, 23, 24, 25, 26, 27, 28];
  return [11, 12];
}

export async function analysePhotoQuality(url, product) {
  const image = new Image();
  image.decoding = "async";
  image.src = url;
  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = () => reject(new Error("The selected image could not be decoded."));
  });

  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 720 / Math.max(image.naturalWidth, image.naturalHeight));
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas image analysis is unavailable.");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;

  const luminance = [];
  let subjectCount = 0;
  let subjectOver = 0;
  let subjectSum = 0;
  for (let index = 0; index < pixels.length; index += 16) {
    const value = pixels[index] * 0.2126 + pixels[index + 1] * 0.7152 + pixels[index + 2] * 0.0722;
    luminance.push(value);
    const pixelIndex = index / 4;
    const x = pixelIndex % canvas.width;
    const y = Math.floor(pixelIndex / canvas.width);
    if (x >= canvas.width * 0.2 && x <= canvas.width * 0.8 && y >= canvas.height * 0.1 && y <= canvas.height * 0.9) {
      subjectCount += 1;
      subjectSum += value;
      if (value > 238) subjectOver += 1;
    }
  }
  const average = subjectCount ? subjectSum / subjectCount : luminance.length ? luminanceSum / luminance.length : 0;
  const lighting = average < 55
    ? { state: "warning", message: "The image appears too dark." }
    : subjectOver / Math.max(1, subjectCount) > 0.55
      ? { state: "warning", message: "A large portion of the image appears overexposed." }
      : { state: "pass", message: "Basic lighting check passed." };

  let laplacianEnergy = 0;
  const step = Math.max(1, Math.floor(canvas.width / 240));
  for (let y = step; y < canvas.height - step; y += step) {
    for (let x = step; x < canvas.width - step; x += step) {
      const luminanceAt = (px, py) => {
        const offset = (py * canvas.width + px) * 4;
        return pixels[offset] * 0.2126 + pixels[offset + 1] * 0.7152 + pixels[offset + 2] * 0.0722;
      };
      laplacianEnergy += Math.abs(4 * luminanceAt(x, y) - luminanceAt(x - step, y) - luminanceAt(x + step, y) - luminanceAt(x, y - step) - luminanceAt(x, y + step));
    }
  }
  const blurEstimate = laplacianEnergy / Math.max(1, canvas.width * canvas.height);
  const clear = canvas.width < 320 || canvas.height < 320
    ? { state: "warning", message: "Resolution is below 320px in an analysed dimension." }
    : blurEstimate < 0.18
      ? { state: "warning", message: "The image may be blurry or lack sufficient detail." }
      : { state: "pass", message: "Basic sharpness check passed." };

  let modelStatus = "unable";
  let front = { state: "unable", message: "Face orientation could not be verified." };
  let pose = null;
  let poseError = "";
  try {
    const [faceLandmarker, poseLandmarker] = await Promise.all([getFaceLandmarker(), getPoseLandmarker()]);
    const faceResult = faceLandmarker.detect(canvas);
    const poseResult = poseLandmarker.detect(canvas);
    modelStatus = "loaded";
    const face = faceResult.faceLandmarks?.[0];
    if (!face) {
      front = { state: "warning", message: "No face was detected. A clear front-facing face is needed." };
    } else {
      const leftEye = face[33];
      const rightEye = face[263];
      const nose = face[1];
      const eyeMidX = (leftEye.x + rightEye.x) / 2;
      const eyeMidY = (leftEye.y + rightEye.y) / 2;
      const eyeDistance = Math.max(0.001, Math.abs(rightEye.x - leftEye.x));
      const yawRatio = Math.abs(nose.x - eyeMidX) / eyeDistance;
      const pitchRatio = Math.abs(nose.y - eyeMidY) / eyeDistance;
      front = yawRatio > 0.24 || pitchRatio > 0.55
        ? { state: "warning", message: "The face appears angled. Face the camera more directly." }
        : { state: "pass", message: "Face orientation appears front-facing." };
    }
    pose = poseResult.landmarks?.[0] || null;
  } catch (error) {
    poseError = error instanceof Error ? error.message : "Local models could not be loaded.";
  }

  const requirement = framingRequirement(product);
  let body = { state: "unable", message: "Body visibility could not be verified." };
  let framing = { state: "unable", message: `Cannot verify framing reliably. Needed: ${requirement}.` };
  if (modelStatus === "loaded" && pose) {
    const required = poseRequirement(product);
    const isFaceCategory = required[1] === "face";
    if (isFaceCategory) {
      body = front.state === "pass"
        ? { state: "pass", message: "A face is visible for this eyewear category." }
        : front.state === "warning"
          ? { state: "warning", message: "A clear, front-facing face is needed." }
          : { state: "unable", message: "Face visibility could not be verified." };
      framing = body.state === "pass" ? { state: "pass", message: "Face is visible and close enough for eyewear." } : body;
    } else {
      const requiredLandmarks = required.map((index) => pose[index]).filter(Boolean);
      const visibleCount = requiredLandmarks.filter(visible).length;
      const ratio = requiredLandmarks.length ? visibleCount / requiredLandmarks.length : 0;
      body = ratio >= 0.8
        ? { state: "pass", message: "Required body landmarks are visible." }
        : { state: "warning", message: `Required body landmarks are missing. Needed: ${requirement}.` };
      framing = ratio >= 0.8
        ? { state: "pass", message: `Required landmarks are visible within the image for ${requirement}.` }
        : { state: "warning", message: `Improve framing: ${requirement}.` };
    }
  } else if (modelStatus === "loaded" && !pose) {
    body = { state: "warning", message: "No person or body landmarks were detected." };
    framing = { state: "warning", message: `No visible person detected. Needed: ${requirement}.` };
  } else if (poseError) {
    body = { state: "unable", message: "Pose model unavailable: local model loading failed." };
    framing = { state: "unable", message: `Framing model unavailable. Needed: ${requirement}.` };
  }

  return {
    lighting: { state: lighting.state, label: "Good lighting", message: lighting.message },
    front: { ...front, label: "Front-facing" },
    clear: { state: clear.state, label: "Clear image", message: clear.message },
    body: { ...body, label: "Full body" },
    framing: { ...framing, label: "Suitable framing" },
  };
}
