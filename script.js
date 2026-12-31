
import {
  FaceDetector,
  FilesetResolver
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm";

const status = document.getElementById("status");
const cameraBtn = document.getElementById("cameraBtn");
const video = document.getElementById("camera");
const pupils = document.querySelectorAll(".pupil");

let detector;
let stream;
let running = false;
let lastDetection = 0;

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
    status.textContent = "CAMERA ERROR - CHECK PERMISSION";
  }
}

function trackFace() {
  if (!running) return;

  if (video.readyState >= 2 && performance.now() - lastDetection > 80) {
    lastDetection = performance.now();

    const result = detector.detectForVideo(video, lastDetection);
    const face = result.detections[0];

    if (face) {
      const box = face.boundingBox;
      const centerX = (box.originX + box.width / 2) / video.videoWidth;
      const centerY = (box.originY + box.height / 2) / video.videoHeight;

      const x = Math.max(-35, Math.min(35, (0.5 - centerX) * 100));
      const y = Math.max(-30, Math.min(30, (centerY - 0.5) * 75));

      pupils.forEach(pupil => {
        pupil.style.transform = `translate(${x}px, ${y}px)`;
      });

      status.textContent = "FACE DETECTED 💙";
    } else {
      pupils.forEach(pupil => {
        pupil.style.transform = "translate(0, 0)";
      });
      status.textContent = "LOOKING FOR YOU...";
    }
  }

  requestAnimationFrame(trackFace);
}

function stopCamera() {
  running = false;
  if (stream) stream.getTracks().forEach(track => track.stop());
  video.srcObject = null;
  pupils.forEach(p => p.style.transform = "translate(0,0)");
  cameraBtn.textContent = "📷 تشغيل الكاميرا";
  status.textContent = "SYSTEM ONLINE";
}

cameraBtn.addEventListener("click", () => {
  if (running) stopCamera();
  else startCamera();
// JARVIS VOICE SYSTEM
const mic = document.getElementById("mic");

mic.addEventListener("click", () => {
  const Speech = window.SpeechRecognition ||
                 window.webkitSpeechRecognition;

  if (!Speech) {
    status.textContent = "VOICE NOT SUPPORTED";
    alert("Chrome ما كيدعمش التعرف على الصوت هنا.");
    return;
  }

  const recognition = new Speech();

  recognition.lang = "ar";
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    status.textContent = "🎤 كنسمع ليك...";
  };

  recognition.onresult = (event) => {
    let words = "";

    for (let i = event.resultIndex; i < event.results.length; i++) {
      words += event.results[i][0].transcript;
    }

    status.textContent = "سمعتك: " + words;

    if (event.results[event.results.length - 1].isFinal) {
      const voice = new SpeechSynthesisUtterance(
        "سمعتك، قلت: " + words
      );

      voice.lang = "ar";
      voice.rate = 0.9;
      speechSynthesis.cancel();
      speechSynthesis.speak(voice);
    }
  };

  recognition.onerror = (event) => {
    status.textContent = "VOICE ERROR: " + event.error;
    console.log("Voice error:", event.error);
  };

  recognition.onend = () => {
    console.log("Voice recognition ended");
  };

  try {
    recognition.start();
  } catch (error) {
    status.textContent = "VOICE ERROR: " + error.message;
  }
});

});

// الصوت: نسخة تجريبية

