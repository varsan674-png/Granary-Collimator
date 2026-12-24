const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const pauseButton = document.getElementById("pauseButton");
const lightsButton = document.getElementById("lightsButton");
const statusText = document.getElementById("statusText");
const clock = document.getElementById("clock");
const flow = document.getElementById("flow");

let paused = false;
let lights = true;
let time = 0;
let dpr = 1;
let alignmentOffset = -18;
let alignmentLocked = false;
let currentLevel = 1;
let highPressureStarted = false;
let pressure = 0;
let finaleHold = 0;
let gameOutcome = null;

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function polygon(points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function line(points, stroke, width = 1) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke();
}

function drawChuteArrays(w, h) {
  const arrayX = w * .72;
  const arrayY = h * .58;
  const bankWidth = Math.max(34, w * .045);
  const bankHeight = h * .23;

  for (let bank = 0; bank < 3; bank++) {
    const x = arrayX + bank * bankWidth * 1.12;
    ctx.fillStyle = "#3b3d37";
    ctx.fillRect(x, arrayY, bankWidth, bankHeight);
    ctx.fillStyle = "#252720";
    ctx.fillRect(x - 3, arrayY - 7, bankWidth + 6, 7);

    for (let chute = 0; chute < 4; chute++) {
      const chuteY = arrayY + 12 + chute * ((bankHeight - 24) / 4);
      const chuteH = bankHeight / 5.8;
      const inlet = bankWidth * .62;
      const outlet = bankWidth * (.22 + (chute % 2) * .04);

      ctx.beginPath();
      ctx.moveTo(x + (bankWidth - inlet) / 2, chuteY);
      ctx.lineTo(x + (bankWidth + inlet) / 2, chuteY);
      ctx.lineTo(x + (bankWidth + outlet) / 2, chuteY + chuteH);
      ctx.lineTo(x + (bankWidth - outlet) / 2, chuteY + chuteH);
      ctx.closePath();
      ctx.fillStyle = "#181914";
      ctx.fill();
      ctx.strokeStyle = "#77766d";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = lights ? "rgba(223,174,98,.72)" : "rgba(223,174,98,.28)";
      const pulse = 1 + Math.sin(time * 2 + bank + chute) * .18;
      ctx.beginPath();
      ctx.ellipse(x + bankWidth / 2, chuteY + chuteH * (.58 + pulse * .05), outlet * .18, chuteH * .18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = "#b69a68";
  ctx.fillRect(arrayX - 5, arrayY - 12, bankWidth * 3.36, 5);
}

function drawTargetApertures(w, h) {
  const arrayX = w * .72;
  const arrayY = h * .58;
  const bankWidth = Math.max(34, w * .045);
  const bankHeight = h * .23;

  ctx.save();
  for (let bank = 0; bank < 3; bank++) {
    const x = arrayX + bank * bankWidth * 1.12 + bankWidth / 2;
    for (let chute = 0; chute < 4; chute++) {
      const startY = arrayY + 12 + chute * ((bankHeight - 24) / 4) + bankHeight / 5.8 * .88;
      const targetY = Math.min(h * .94, startY + h * (.12 + (chute % 2) * .025));
      const pulse = 1 + Math.sin(time * 2.4 + bank * 1.7 + chute) * .12;

      ctx.fillStyle = "#24261f";
      ctx.beginPath();
      ctx.ellipse(x, targetY, 7 * pulse, 3.2 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = lights ? "rgba(228, 255, 222, .72)" : "rgba(228, 255, 222, .22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(x, targetY, 5.2 * pulse, 2.1 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = lights ? "rgba(223,174,98,.78)" : "rgba(223,174,98,.24)";
      ctx.beginPath();
      ctx.arc(x, targetY, 1.1 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawNarrowParticleBeams(w, h) {
  if (!lights) return;

  const arrayX = w * .72;
  const arrayY = h * .58;
  const bankWidth = Math.max(34, w * .045);
  const bankHeight = h * .23;

  ctx.save();
  ctx.globalCompositeOperation = "screen";

  for (let bank = 0; bank < 3; bank++) {
    const x = arrayX + bank * bankWidth * 1.12 + bankWidth / 2 + alignmentOffset;
    for (let chute = 0; chute < 4; chute++) {
      const startY = arrayY + 12 + chute * ((bankHeight - 24) / 4) + bankHeight / 5.8 * .88;
      const endY = Math.min(h * .94, startY + h * (.12 + (chute % 2) * .025));

      ctx.strokeStyle = "rgba(215, 245, 216, .16)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, startY);
      ctx.lineTo(x, endY);
      ctx.stroke();

      ctx.strokeStyle = "rgba(228, 255, 222, .78)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, startY);
      ctx.lineTo(x, endY);
      ctx.stroke();

      for (let particle = 0; particle < 5; particle++) {
        const phase = (time * (0.32 + chute * .025) + particle * .19 + bank * .11) % 1;
        const particleY = startY + (endY - startY) * phase;
        ctx.fillStyle = `rgba(235,255,226,${.25 + (1 - phase) * .5})`;
        ctx.fillRect(x - .7, particleY, 1.4, 2.2);
      }
    }
  }
  ctx.restore();
}

function drawCyanBarrierPhase(w, h) {
  const arrayX = w * .72;
  const bankWidth = Math.max(34, w * .045);
  const arrayWidth = bankWidth * 3.36;
  const phase = time % 7;
  const active = phase < 3.8;
  const barrierPhase = document.getElementById("barrierPhase");
  barrierPhase.textContent = active ? "CYAN / ACTIVE" : "CYAN / CLEAR";

  if (!active) return;

  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const positions = [.69, .78, .87];
  positions.forEach((position, index) => {
    const y = h * position + Math.sin(time * 3 + index) * 2;
    const flicker = .72 + Math.sin(time * 13 + index * 2) * .16;
    ctx.fillStyle = `rgba(48, 220, 255, ${.17 * flicker})`;
    ctx.fillRect(arrayX - bankWidth * .12, y - 5, arrayWidth + bankWidth * .24, 10);
    ctx.strokeStyle = `rgba(76, 225, 255, ${.94 * flicker})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(arrayX - bankWidth * .12, y);
    ctx.lineTo(arrayX + arrayWidth + bankWidth * .12, y);
    ctx.stroke();

    ctx.strokeStyle = `rgba(145, 245, 255, ${.48 * flicker})`;
    ctx.lineWidth = .7;
    ctx.beginPath();
    for (let x = arrayX - 5; x < arrayX + arrayWidth + 5; x += 8) {
      const offset = Math.sin(time * 8 + x * .05 + index) * 2;
      ctx.moveTo(x, y - 3 + offset);
      ctx.lineTo(x + 5, y + 3 - offset);
    }
    ctx.stroke();
  });
  ctx.restore();
}

function drawCloggedAugerHoppers(w, h) {
  const hopperStatus = document.getElementById("hopperStatus");
  hopperStatus.textContent = currentLevel === 2 ? "MOVING HAZARDS × 2" : "HAZARDS ARMED × 2";

  ctx.save();
  [0, 1].forEach(index => {
    const travel = currentLevel === 2 ? Math.sin(time * (1.35 + index * .18) + index * 1.9) * w * .025 : 0;
    const x = w * (.22 + index * .16) + travel;
    const y = h * .78;
    const width = w * .105;
    const hopperHeight = h * .105;

    if (currentLevel === 2) {
      ctx.strokeStyle = "rgba(255,74,58,.72)";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(x - width * .52, y - hopperHeight * 1.12, width * 1.04, hopperHeight * 1.32);
      ctx.setLineDash([]);
    }

    ctx.fillStyle = "#34352f";
    ctx.beginPath();
    ctx.moveTo(x - width * .42, y - hopperHeight);
    ctx.lineTo(x + width * .42, y - hopperHeight);
    ctx.lineTo(x + width * .18, y);
    ctx.lineTo(x - width * .18, y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#77766d";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#9a7042";
    ctx.beginPath();
    ctx.moveTo(x - width * .34, y - hopperHeight * .78);
    ctx.lineTo(x + width * .34, y - hopperHeight * .78);
    ctx.lineTo(x + width * .26, y - hopperHeight * .58);
    ctx.lineTo(x - width * .26, y - hopperHeight * .58);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#25261f";
    ctx.fillRect(x - width * .16, y, width * .32, h * .08);
    ctx.fillStyle = "#151610";
    ctx.fillRect(x - width * .08, y + h * .018, width * .16, h * .055);

    ctx.strokeStyle = "#a9a48f";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - width * .34, y + h * .065);
    ctx.lineTo(x + width * .55, y + h * .065);
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.strokeStyle = "#626257";
    ctx.beginPath();
    for (let segment = 0; segment < 7; segment++) {
      const segmentX = x - width * .34 + segment * width * .13;
      ctx.moveTo(segmentX, y + h * .052);
      ctx.lineTo(segmentX + width * .09, y + h * .078);
    }
    ctx.stroke();

    ctx.fillStyle = "#b69a68";
    for (let grain = 0; grain < 9; grain++) {
      const grainX = x - width * .28 + (grain * 7 + index * 3) % (width * .56);
      const grainY = y - hopperHeight * (.12 + (grain % 4) * .13);
      ctx.fillRect(grainX, grainY, 2, 2);
    }

    ctx.strokeStyle = "rgba(255,74,58,.9)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + width * .12, y - hopperHeight * .35);
    ctx.lineTo(x + width * .28, y - hopperHeight * .23);
    ctx.moveTo(x + width * .28, y - hopperHeight * .35);
    ctx.lineTo(x + width * .12, y - hopperHeight * .23);
    ctx.stroke();
  });
  ctx.restore();
}

function drawScene(w, h) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, lights ? "#a8aca3" : "#252936");
  sky.addColorStop(.58, lights ? "#74786f" : "#343846");
  sky.addColorStop(1, "#41463f");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  polygon([[0,h],[0,h*.74],[w*.18,h*.68],[w*.18,h*.78],[w*.38,h*.72],[w*.38,h*.82],[w*.57,h*.76],[w*.57,h*.86],[w*.77,h*.79],[w,h*.84],[w,h]], "#55584e");
  polygon([[0,h],[0,h*.84],[w*.25,h*.79],[w*.25,h*.87],[w*.49,h*.82],[w*.49,h*.91],[w*.73,h*.85],[w,h*.89],[w,h]], "#373a34");
  line([[0,h*.74],[w*.18,h*.68],[w*.18,h*.78],[w*.38,h*.72],[w*.38,h*.82],[w*.57,h*.76]], "#88867a", 2);

  const scale = Math.min(w / 1100, h / 650);
  ctx.save();
  ctx.translate(w * .68, h * .09);
  ctx.scale(scale, scale);
  ctx.fillStyle = "#77766d";
  ctx.fillRect(50,60,250,440);
  ctx.fillStyle = "#68685f";
  ctx.fillRect(300,145,92,355);
  ctx.fillStyle = "#8b897d";
  for (let i = 0; i < 5; i++) {
    const x = 50 + i * 50;
    ctx.beginPath();
    ctx.arc(x + 25,60,25,Math.PI,0);
    ctx.lineTo(x + 50,60);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#34352f";
  ctx.fillRect(40,380,270,120);
  ctx.restore();
  drawChuteArrays(w, h);
  drawTargetApertures(w, h);
  drawNarrowParticleBeams(w, h);
  drawCyanBarrierPhase(w, h);
  drawCloggedAugerHoppers(w, h);

  const beltY = h * .49;
  line([[w*.05,beltY],[w*.52,beltY-h*.08],[w*.88,beltY+h*.04]], "#34352f", 10);
  line([[w*.05,beltY-5],[w*.52,beltY-h*.08-5],[w*.88,beltY+h*.04-5]], "#aaa78e", 2);

  if (lights) {
    ctx.fillStyle = "rgba(232,190,112,.18)";
    ctx.beginPath();
    ctx.moveTo(w*.62,h*.2); ctx.lineTo(w*.57,h*.63); ctx.lineTo(w*.7,h*.63);
    ctx.closePath(); ctx.fill();
  }
}

function render() {
  const rect = canvas.getBoundingClientRect();
  if (!paused) time += .016;
  drawScene(rect.width, rect.height);
  updateHighPressure();
  const minutes = (402 + Math.floor(time * 2)) % 1440;
  clock.textContent = `${String(Math.floor(minutes/60)).padStart(2,"0")}:${String(minutes%60).padStart(2,"0")}`;
  if (puzzleStatus.textContent !== "FLOW ONLINE") {
    flow.textContent = `${72 + Math.round(Math.sin(time*.7)*3)}%`;
  }
  requestAnimationFrame(render);
}

const cols = 4;
const rows = 3;
const cornerBase = {N:true,E:true,S:false,W:false};
const straightBase = {N:false,E:true,S:false,W:true};

function cornerConnections(rotation) {
  const sides = ["N","E","S","W"];
  return [sides[(0+rotation)%4], sides[(1+rotation)%4]];
}

function straightConnections(rotation) {
  return rotation % 2 === 0 ? ["E","W"] : ["N","S"];
}

const types = [
  "corner","corner","corner","corner",
  "straight","corner","corner","straight",
  "corner","corner","corner","straight"
];

// Board is 4x3. The solved route is: IN -> (0,1) -> (1,1) -> (1,0) ->
// (2,0) -> (2,1) -> (3,1) -> SILO.
types[1] = "corner";
types[2] = "corner";
types[4] = "straight";
types[5] = "corner";
types[6] = "corner";
types[7] = "straight";

const initialRotations = [2,3,1,3,0,1,2,1,0,2,3,1];
let rotations = [];
const board = document.getElementById("puzzleBoard");
const puzzleStatus = document.getElementById("puzzleStatus");

function connections(index) {
  const type = types[index];
  const rotation = rotations[index] || 0;
  return type === "straight" ? straightConnections(rotation) : cornerConnections(rotation);
}

function resetPuzzle() {
  rotations = initialRotations.slice();
  puzzleStatus.textContent = "CONNECT THE FLOW";
  statusText.textContent = "SYSTEM NOMINAL";
  renderBoard();
  checkRoute();
}

function renderBoard() {
  board.innerHTML = "";
  types.forEach((type, index) => {
    const tile = document.createElement("button");
    tile.className = "pipe";
    tile.type = "button";
    tile.setAttribute("aria-label", `Conveyor tile ${index+1}; click to rotate`);
    connections(index).forEach(side => {
      const arm = document.createElement("span");
      arm.className = `pipe-arm ${side.toLowerCase()}`;
      tile.appendChild(arm);
    });
    const core = document.createElement("span");
    core.className = "pipe-core";
    tile.appendChild(core);
    tile.addEventListener("click", () => {
      rotations[index] = (rotations[index] + 1) % (types[index] === "straight" ? 2 : 4);
      renderBoard();
      checkRoute();
    });
    board.appendChild(tile);
  });
}

const opposite = {N:"S",S:"N",E:"W",W:"E"};
const dr = {N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]};

function checkRoute() {
  const source = [0,1];
  const visited = new Set(["0,1"]);
  const queue = [[0,1]];

  function indexAt(x,y) { return y * cols + x; }
  while (queue.length) {
    const [x,y] = queue.shift();
    const index = indexAt(x,y);
    for (const side of connections(index)) {
      if (x === source[0] && y === source[1] && side === "W") continue;
      const [dx,dy] = dr[side];
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (nx === cols-1 && ny === 1) {
        if (connections(indexAt(nx,ny)).includes("W")) {
          visited.add(`${nx},${ny}`);
          document.querySelectorAll(".pipe").forEach((tile,i) => tile.classList.toggle("connected", visited.has(`${i%cols},${Math.floor(i/cols)}`)));
          puzzleStatus.textContent = "FLOW ONLINE";
          statusText.textContent = "ROUTE COMPLETE";
          flow.textContent = "100%";
          return true;
        }
      }
      const neighborKey = `${nx},${ny}`;
      if (visited.has(neighborKey)) continue;
      if (connections(indexAt(nx,ny)).includes(opposite[side])) {
        visited.add(neighborKey);
        queue.push([nx,ny]);
      }
    }
  }
  document.querySelectorAll(".pipe").forEach((tile,i) => tile.classList.toggle("connected", visited.has(`${i%cols},${Math.floor(i/cols)}`)));
  puzzleStatus.textContent = "ROUTE OFFLINE";
  return false;
}

document.getElementById("resetPuzzle").addEventListener("click", resetPuzzle);
const alignLeft = document.getElementById("alignLeft");
const alignRight = document.getElementById("alignRight");
const lockAlignment = document.getElementById("lockAlignment");
const alignmentValue = document.getElementById("alignmentValue");
const alignmentMarker = document.getElementById("alignmentMarker");
const tutorialMessage = document.getElementById("tutorialMessage");
const tutorialSteps = [...document.querySelectorAll("#tutorialSteps li")];
const levelTwoButton = document.getElementById("levelTwoButton");
const tutorialPanel = document.querySelector(".tutorial-panel");
const tutorialLevel = document.getElementById("tutorialLevel");
const tutorialTitle = document.getElementById("tutorialTitle");
const pressureSection = document.getElementById("pressureSection");
const pressureValue = document.getElementById("pressureValue");
const pressureBar = document.getElementById("pressureBar");
const finaleHoldDisplay = document.getElementById("finaleHold");
const levelSectorLabel = document.getElementById("levelSectorLabel");
const outcomeOverlay = document.getElementById("outcomeOverlay");
const outcomeCard = outcomeOverlay.querySelector(".outcome-card");
const outcomeTitle = document.getElementById("outcomeTitle");
const outcomeMessage = document.getElementById("outcomeMessage");

function showOutcome(type, message, detail) {
  if (gameOutcome) return;
  gameOutcome = type;
  outcomeTitle.textContent = type;
  outcomeMessage.textContent = `${message} ${detail || ""}`;
  outcomeCard.classList.toggle("loss", type === "LOSE");
  outcomeOverlay.hidden = false;
  statusText.textContent = type === "WIN" ? "LEVEL 2 COMPLETE" : "SYSTEM FAILURE";
}

function restartGame() {
  outcomeOverlay.hidden = true;
  gameOutcome = null;
  finaleHold = 0;
  pressure = 42;
  if (currentLevel === 2) {
    alignmentOffset = 24;
    alignmentLocked = false;
    highPressureStarted = true;
  } else {
    alignmentOffset = -18;
    alignmentLocked = false;
  }
  updateAlignmentTutorial();
}

document.getElementById("restartButton").addEventListener("click", restartGame);

function updateAlignmentTutorial() {
  const clamped = Math.max(-36, Math.min(36, alignmentOffset));
  alignmentMarker.style.left = `${50 + (clamped / 36) * 50}%`;
  alignmentValue.textContent = alignmentLocked ? "0 px // LOCKED" : `${alignmentOffset > 0 ? "+" : alignmentOffset < 0 ? "−" : ""}${Math.abs(alignmentOffset)} px`;

  tutorialSteps.forEach((step, index) => {
    step.classList.remove("active", "complete");
    if (alignmentLocked) {
      if (index < 3) step.classList.add("complete");
    } else if (Math.abs(alignmentOffset) <= 3) {
      if (index < 2) step.classList.add("complete");
      if (index === 2) step.classList.add("active");
    } else if (alignmentOffset === -18) {
      if (index === 0) step.classList.add("active");
    } else {
      if (index < 1) step.classList.add("complete");
      if (index === 1) step.classList.add("active");
    }
  });

  if (alignmentLocked) {
    if (currentLevel === 1) {
      tutorialMessage.textContent = "Alignment locked. Level 1 complete.";
      levelTwoButton.hidden = false;
    } else if (!highPressureStarted) {
      tutorialMessage.textContent = "FINALE COMPLETE // ARRAY STABILIZED";
    } else {
      tutorialMessage.textContent = "High-pressure alignment stable.";
    }
    lockAlignment.textContent = "UNLOCK";
  } else if (Math.abs(alignmentOffset) <= 3) {
    tutorialMessage.textContent = currentLevel === 1 ? "Center acquired. Press LOCK to complete the tutorial." : "Center acquired. Lock to begin the finale.";
  } else {
    tutorialMessage.textContent = "Use the arrows or A/D keys to align the beams.";
  }
}

function nudgeAlignment(amount) {
  if (alignmentLocked) {
    alignmentLocked = false;
    lockAlignment.textContent = "LOCK";
  }
  alignmentOffset = Math.max(-36, Math.min(36, alignmentOffset + amount));
  updateAlignmentTutorial();
}

alignLeft.addEventListener("click", () => nudgeAlignment(-3));
alignRight.addEventListener("click", () => nudgeAlignment(3));
lockAlignment.addEventListener("click", () => {
  if (alignmentLocked) {
    alignmentLocked = false;
    lockAlignment.textContent = "LOCK";
  } else if (Math.abs(alignmentOffset) <= 3) {
    alignmentOffset = 0;
    alignmentLocked = true;
  } else {
    tutorialMessage.textContent = "Alignment is outside tolerance. Center the array first.";
  }
  updateAlignmentTutorial();
});

levelTwoButton.addEventListener("click", () => {
  currentLevel = 2;
  alignmentLocked = false;
  alignmentOffset = 24;
  highPressureStarted = true;
  pressure = 42;
  finaleHold = 0;
  tutorialPanel.classList.add("level-two");
  levelSectorLabel.textContent = "LEVEL 2 // HIGH-PRESSURE FINALE";
  tutorialLevel.textContent = "LEVEL 2 // HIGH-PRESSURE FINALE";
  tutorialTitle.textContent = "Final Alignment";
  pressureSection.hidden = false;
  levelTwoButton.hidden = true;
  lockAlignment.textContent = "LOCK";
  tutorialSteps.forEach((step, index) => {
    step.classList.toggle("complete", index < 2);
    step.classList.toggle("active", index === 2);
  });
  tutorialSteps[0].innerHTML = "<span>01</span> Brace against pressure drift.";
  tutorialSteps[1].innerHTML = "<span>02</span> Re-center the unstable array.";
  tutorialSteps[2].innerHTML = "<span>03</span> Hold alignment for the finale.";
  tutorialMessage.textContent = "Pressure drift active. Counter it and lock the array.";
  updateAlignmentTutorial();
});

function updateHighPressure() {
  if (currentLevel !== 2 || !highPressureStarted || gameOutcome) return;

  pressure = Math.min(100, pressure + .035);
  pressureValue.textContent = `${Math.round(pressure)}%`;
  pressureBar.style.width = `${pressure}%`;
  if (pressure >= 100) {
    highPressureStarted = false;
    showOutcome("LOSE", "Pressure limit exceeded.", "Restart the high-pressure finale.");
    return;
  }

  if (!alignmentLocked) {
    const drift = Math.sin(time * 2.2) * (1.2 + pressure / 55);
    const hopperHazard = (Math.sin(time * 1.35) + Math.sin(time * 1.53 + 1.9)) * 0.018;
    alignmentOffset = Math.max(-36, Math.min(36, alignmentOffset + drift * .018 + hopperHazard));
  }

  if (alignmentLocked && Math.abs(alignmentOffset) <= 1) {
    finaleHold += 1 / 60;
  } else {
    finaleHold = 0;
  }
  finaleHoldDisplay.textContent = `${Math.min(5, finaleHold).toFixed(1)} s`;

  if (finaleHold >= 5) {
    highPressureStarted = false;
    statusText.textContent = "LEVEL 2 COMPLETE";
    showOutcome("WIN", "Array stabilized.", "Final alignment sustained for 5 seconds.");
  }
  updateAlignmentTutorial();
}

window.addEventListener("keydown", event => {
  if (event.key.toLowerCase() === "r") {
    restartGame();
    return;
  }
  if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
    event.preventDefault();
    nudgeAlignment(-3);
  }
  if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
    event.preventDefault();
    nudgeAlignment(3);
  }
  if (event.key === "Enter" || event.key === " ") lockAlignment.click();
});

pauseButton.addEventListener("click", () => {
  paused = !paused;
  pauseButton.textContent = paused ? "RESUME" : "PAUSE";
  statusText.textContent = paused ? "SYSTEM PAUSED" : "SYSTEM NOMINAL";
});
lightsButton.addEventListener("click", () => {
  lights = !lights;
  lightsButton.textContent = `LIGHTS: ${lights ? "ON" : "OFF"}`;
});

window.addEventListener("resize", resize);
resize();
resetPuzzle();
updateAlignmentTutorial();
render();
