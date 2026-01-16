let video;

let hp1, hp2;
let selectedModel = 1;

let objects = [];
let time = 0;

let tapSound;
let btnA, btnB;

// ===== FACE TRACKING =====
let faceMesh;
let faceDetected = false;
let headX = 0;
let headY = 0;
let headScale = 1;
let headRotation = 0;

let lastFaceTime = 0;

// ===== START STATE =====
let started = false;

// ===== INSTRUCTION ANIMATION =====
let instrTime = 0;

function preload() {
  hp1 = loadModel('headphones.obj', true);
  hp2 = loadModel('Headphones_01.obj', true);
  tapSound = loadSound('tap.mp3');
}

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);

  video = createCapture({
    video: {
      facingMode: "user",
      width: 480,
      height: 360
    }
  });
  video.hide();

  setupFaceMesh();

  let ui = select('#ui');

  btnA = createButton("🎧 Headphone A")
    .parent(ui)
    .mousePressed(() => {
      selectedModel = 1;
      setActive(btnA);
      playUISound();
    });

  btnB = createButton("🎧 Headphone B")
    .parent(ui)
    .mousePressed(() => {
      selectedModel = 2;
      setActive(btnB);
      playUISound();
    });

  setActive(btnA);

  createButton("🧹 Clear")
    .parent(ui)
    .mousePressed(() => {
      objects = [];
      playUISound();
    });
}

function setupFaceMesh() {
  faceMesh = new FaceMesh({
    locateFile: (file) =>
      `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`,
  });

  faceMesh.setOptions({
    maxNumFaces: 1,
    refineLandmarks: false,
    minDetectionConfidence: 0.6,
    minTrackingConfidence: 0.6,
  });

  faceMesh.onResults(onFaceResults);

  const camera = new Camera(video.elt, {
    onFrame: async () => {
      if (millis() - lastFaceTime > 65) {
        lastFaceTime = millis();
        await faceMesh.send({ image: video.elt });
      }
    },
    width: 480,
    height: 360,
  });

  camera.start();
}

function onFaceResults(results) {
  if (results.multiFaceLandmarks?.length) {
    faceDetected = true;
    let lm = results.multiFaceLandmarks[0];

    let L = lm[234];
    let R = lm[454];

    let cx = (L.x + R.x) / 2;
    let cy = (L.y + R.y) / 2;

    headX = map(cx, 0, 1, width / 2, -width / 2);
    headY = map(cy, 0, 1, -height / 2, height / 2);

    let d = dist(L.x, L.y, R.x, R.y);
    headScale = map(d, 0.12, 0.35, 0.4, 1.1);

    headRotation = atan2(R.y - L.y, R.x - L.x);
  } else {
    faceDetected = false;
  }
}

function setActive(btn) {
  btnA.removeClass('active');
  btnB.removeClass('active');
  btn.addClass('active');
}

function playUISound() {
  if (tapSound.isLoaded()) {
    tapSound.setVolume(0.3);
    tapSound.play();
  }
}

function draw() {
  background(0);

  // ===== KAMERA FULLSCREEN =====
  push();
  resetMatrix();

  let vw = video.width;
  let vh = video.height;
  let cw = width;
  let ch = height;

  if (vw && vh) {
    let scaleFactor = max(cw / vw, ch / vh);
    let drawW = vw * scaleFactor;
    let drawH = vh * scaleFactor;

    translate(drawW / 2, -drawH / 2);
    scale(-1, 1);
    image(video, 0, 0, drawW, drawH);
  }

  pop();

  time += 0.05;

  ambientLight(140);
  directionalLight(255, 255, 255, 0, 0, -1);

  // ===== HEADPHONE DI KEPALA (SETELAH START) =====
  if (started && faceDetected) {
    push();
    translate(headX, headY, 40);
    rotateZ(-headRotation);
    rotateX(PI);
    scale(headScale);

    normalMaterial();
    model(selectedModel === 1 ? hp1 : hp2);

    pop();
  }

  // ===== OBJEK TAP =====
  for (let i = 0; i < objects.length; i++) {
    let o = objects[i];

    push();
    translate(
      o.x,
      o.y + sin(time + i) * 6,
      o.z
    );

    rotateX(PI);
    rotateY(time + i);
    scale(0.6);

    normalMaterial();
    model(o.type === 1 ? hp1 : hp2);

    pop();
  }

  // ===== TEKS INSTRUKSI DENGAN ANIMASI =====
  if (!started) {
    instrTime += 0.05;

    let alpha = map(sin(instrTime), -1, 1, 120, 255);
    let scalePulse = map(sin(instrTime), -1, 1, 0.95, 1.05);

    push();
    resetMatrix();
    translate(width / 2, height / 2);
    scale(scalePulse);

    fill(255, alpha);
    textAlign(CENTER, CENTER);
    textSize(28);
    text("Tap face to start", 0, 0);

    pop();
  }
}

function touchStarted(event) {
  if (event.target.closest('#ui')) return true;

  // TAP PERTAMA = MULAI
  if (!started) {
    started = true;
    playUISound();
    return false;
  }

  // TAP SELANJUTNYA = TAMBAH HEADPHONE
  objects.push({
    type: selectedModel,
    x: mouseX - width / 2,
    y: mouseY - height / 2,
    z: 0
  });

  playUISound();
  return false;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
