
import {
  FaceDetector,
  FilesetResolver
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm";

// ELEMENTS
const status = document.getElementById("status");
const cameraBtn = document.getElementById("cameraBtn");
const video = document.getElementById("camera");
const mic = document.getElementById("mic");
const pupils = document.querySelectorAll(".pupil");

// CAMERA
let detector;
let stream;
let running = false;
let lastDetection = 0;

// JARVIS AI
const AI_URL = "https://jarvis-brain.zoldekkillua3.workers.dev/";

let history = [];
let recognition;
let listenMode = false;
let isProcessing = false;

// CAMERA SYSTEM
async function startCamera() {
  try {
    status.textContent = "LOADING FACE TRACKING...";

    const vision = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
    );

    detector = await FaceDetector.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite"
      },
      runningMode: "VIDEO"
    });

    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user" },
      audio: false
    });

    video.srcObject = stream;
    await video.play();

    running = true;
    cameraBtn.textContent = "⏹ إيقاف الكاميرا";
    status.textContent = "JARVIS IS WATCHING YOU";

    trackFace();

  } catch (error) {
    console.error(error);
    status.textContent = "CAMERA ERROR";
  }
}

function trackFace() {
  if (!running) return;

  if (
    video.readyState >= 2 &&
    performance.now() - lastDetection > 80
  ) {
    lastDetection = performance.now();

    const result = detector.detectForVideo(video, lastDetection);
    const face = result.detections[0];

    if (face) {
      const box = face.boundingBox;

      const centerX =
        (box.originX + box.width / 2) / video.videoWidth;

      const centerY =
        (box.originY + box.height / 2) / video.videoHeight;

      const x = Math.max(
        -35,
        Math.min(35, (0.5 - centerX) * 100)
      );

      const y = Math.max(
        -30,
        Math.min(30, (centerY - 0.5) * 75)
      );

      pupils.forEach(pupil => {
        pupil.style.transform = `translate(${x}px, ${y}px)`;
      });
    } else {
      pupils.forEach(pupil => {
        pupil.style.transform = "translate(0, 0)";
      });
    }
  }

  requestAnimationFrame(trackFace);
}

function stopCamera() {
  running = false;

  if (stream) {
    stream.getTracks().forEach(track => track.stop());
  }

  video.srcObject = null;

  pupils.forEach(p => {
    p.style.transform = "translate(0,0)";
  });

  cameraBtn.textContent = "📷 تشغيل الكاميرا";
  status.textContent = "SYSTEM ONLINE";
}

cameraBtn.addEventListener("click", () => {
  if (running) stopCamera();
  else startCamera();
});

// AI BRAIN
async function askJarvis(question) {
  history.push({
    role: "user",
    content: question
  });

  // Keep the latest conversation
  history = history.slice(-12);

  try {
    status.textContent = "🧠 JARVIS THINKING...";

    const response = await fetch(AI_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        messages: history
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "AI CONNECTION ERROR");
    }

    const answer = data.reply;

    if (!answer) {
      throw new Error("EMPTY AI RESPONSE");
    }

    history.push({
      role: "assistant",
      content: answer
    });

    history = history.slice(-12);

    status.textContent = "JARVIS SPEAKING...";

    speak(answer);

  } catch (error) {
    console.error("JARVIS AI ERROR:", error);

    status.textContent = "AI ERROR: " + error.message;

    speak("سمح ليا، وقع مشكل فالاتصال. عاود حاول.");
  }
}

// VOICE OUTPUT
function speak(text) {
  if (!("speechSynthesis" in window)) {
    isProcessing = false;
    status.textContent = "VOICE OUTPUT NOT SUPPORTED";
    return;
  }

  speechSynthesis.cancel();

  const voice = new SpeechSynthesisUtterance(text);

  voice.lang = "ar-MA";
  voice.rate = 0.95;
  voice.pitch = 1;

  voice.onend = () => {
    isProcessing = false;

    if (listenMode) {
      status.textContent = "🎤 كنسمع ليك...";
      setTimeout(startListening, 700);
    } else {
      status.textContent = "JARVIS ONLINE";
    }
  };

  voice.onerror = () => {
    isProcessing = false;

    if (listenMode) {
      setTimeout(startListening, 700);
    }
  };

  speechSynthesis.speak(voice);
}

// VOICE INPUT
function startListening() {
  if (!listenMode || isProcessing) return;

  const Speech =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!Speech) {
    status.textContent = "VOICE NOT SUPPORTED";
    listenMode = false;
    return;
  }

  recognition = new Speech();

  recognition.lang = "ar-MA";
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    status.textContent = "🎤 كنسمع ليك...";
  };

  recognition.onresult = async (event) => {
    const question =
      event.results[0][0].transcript.trim();

    if (!question) return;

    isProcessing = true;

    status.textContent = "سمعتك: " + question;

    await askJarvis(question);
  };

  recognition.onerror = (event) => {
    console.log("VOICE ERROR:", event.error);

    if (
      event.error === "not-allowed" ||
      event.error === "service-not-allowed"
    ) {
      listenMode = false;
      mic.textContent = "🎤 تشغيل JARVIS";
      status.textContent = "MICROPHONE PERMISSION DENIED";
    }
  };

  recognition.onend = () => {
    if (listenMode && !isProcessing) {
      setTimeout(startListening, 700);
    }
  };

  try {
    recognition.start();
  } catch (error) {
    console.error(error);
  }
}

// MIC BUTTON
mic.addEventListener("click", () => {
  if (listenMode) {
    listenMode = false;
    isProcessing = false;

    if (recognition) {
      recognition.stop();
    }

    speechSynthesis.cancel();

    mic.textContent = "🎤 تشغيل JARVIS";
    status.textContent = "JARVIS PAUSED";

  } else {
    listenMode = true;

    mic.textContent = "⏹ إيقاف JARVIS";
    startListening();
  }
});

status.textContent = "JARVIS ONLINE 🤖";
