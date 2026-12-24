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

function drawSky(w, h) {
  const gradient = ctx.createLinearGradient(0, 0, 0, h);
  gradient.addColorStop(0, lights ? "#a8aca3" : "#252936");
  gradient.addColorStop(.58, lights ? "#74786f" : "#343846");
  gradient.addColorStop(1, "#41463f");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);

  ctx.globalAlpha = .16;
  ctx.fillStyle = "#d7d5c4";
  for (let i = 0; i < 5; i++) {
    const x = (i * w * .27 + time * 3) % (w + 180) - 180;
    ctx.beginPath();
    ctx.ellipse(x, h * (.13 + i % 3 * .07), 110, 10, -.08, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTerraces(w, h) {
  const base = h * .82;
  polygon([[0, h], [0, h * .74], [w * .18, h * .68], [w * .18, h * .78], [w * .38, h * .72], [w * .38, h * .82], [w * .57, h * .76], [w * .57, h * .86], [w * .77, h * .79], [w, h * .84], [w, h]], "#55584e");
  polygon([[0, h], [0, h * .84], [w * .25, h * .79], [w * .25, h * .87], [w * .49, h * .82], [w * .49, h * .91], [w * .73, h * .85], [w, h * .89], [w, h]], "#373a34");

  ctx.fillStyle = "#6d7048";
  for (let i = 0; i < 24; i++) {
    const x = i * w / 23;
    const y = base - ((i % 3) * h * .035);
    ctx.fillRect(x, y, w / 34, h * .018);
  }
  line([[0, h * .74], [w * .18, h * .68], [w * .18, h * .78], [w * .38, h * .72], [w * .38, h * .82], [w * .57, h * .76]], "#88867a", 2);
}

function drawSilos(w, h) {
  const scale = Math.min(w / 1100, h / 650);
  ctx.save();
  ctx.translate(w * .52, h * .05);
  ctx.scale(scale, scale);

  const towerX = 50;
  ctx.fillStyle = "#77766d";
  ctx.fillRect(towerX, 60, 250, 440);
  ctx.fillStyle = "#68685f";
  ctx.fillRect(towerX + 250, 145, 92, 355);

  ctx.fillStyle = "#8b897d";
  for (let i = 0; i < 5; i++) {
    const x = towerX + i * 50;
    ctx.beginPath();
    ctx.arc(x + 25, 60, 25, Math.PI, 0);
    ctx.lineTo(x + 50, 60);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = "#5d5c56";
  ctx.fillRect(towerX + 265, 95, 62, 50);
  ctx.fillRect(towerX + 265, 165, 62, 335);

  ctx.fillStyle = "#34352f";
  ctx.fillRect(towerX - 10, 380, 270, 120);
  ctx.fillStyle = "#77766d";
  ctx.fillRect(towerX - 28, 365, 306, 18);

  ctx.fillStyle = "#252720";
  for (let y = 115; y < 340; y += 55) {
    ctx.fillRect(towerX + 28, y, 22, 28);
  }
  ctx.fillStyle = "#20231d";
  ctx.fillRect(towerX + 105, 0, 18, 60);
  ctx.fillRect(towerX + 90, 0, 48, 8);

  ctx.fillStyle = "#b69a68";
  ctx.fillRect(towerX - 12, 392, 96, 7);
  ctx.fillRect(towerX + 160, 392, 88, 7);

  ctx.restore();
}

function drawConveyors(w, h) {
  const y = h * .49;
  line([[w * .05, y], [w * .52, y - h * .08], [w * .88, y + h * .04]], "#34352f", 10);
  line([[w * .05, y - 5], [w * .52, y - h * .08 - 5], [w * .88, y + h * .04 - 5]], "#aaa78e", 2);

  ctx.fillStyle = "#2d2f29";
  for (let i = 0; i < 18; i++) {
    const t = i / 17;
    const x = w * (.05 + t * .83);
    const beltY = y - h * .08 * t * 1.7 + h * .12 * t;
    ctx.beginPath();
    ctx.arc(x, beltY, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 2; i++) {
    const x = w * (.74 + i * .11);
    ctx.fillStyle = "#5d5d55";
    ctx.fillRect(x, h * .58, 28, h * .25);
    ctx.fillStyle = "#35362f";
    ctx.fillRect(x - 5, h * .56, 38, 8);
  }
}

function drawVehicles(w, h) {
  const x = w * .13;
  const y = h * .83;
  ctx.fillStyle = "#34342f";
  ctx.fillRect(x, y - 28, w * .17, 28);
  ctx.fillStyle = "#9f5936";
  ctx.fillRect(x + 8, y - 42, w * .11, 14);
  ctx.fillStyle = "#24251f";
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(x + 18 + i * w * .06, y + 2, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#d4ad68";
  for (let i = 0; i < 8; i++) {
    const grainX = (time * 35 + i * 70) % w;
    ctx.fillRect(grainX, h * .43 - (i % 3) * 8, 2, 2);
  }
}

function drawLights(w, h) {
  if (!lights) return;
  ctx.fillStyle = "rgba(232, 190, 112, .22)";
  ctx.beginPath();
  ctx.moveTo(w * .62, h * .2);
  ctx.lineTo(w * .57, h * .63);
  ctx.lineTo(w * .7, h * .63);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#e2b66f";
  ctx.beginPath();
  ctx.arc(w * .62, h * .19, 3 + Math.sin(time * 5), 0, Math.PI * 2);
  ctx.fill();
}

function render() {
  const rect = canvas.getBoundingClientRect();
  const w = rect.width;
  const h = rect.height;
  if (!paused) time += .016;
  drawSky(w, h);
  drawTerraces(w, h);
  drawSilos(w, h);
  drawConveyors(w, h);
  drawVehicles(w, h);
  drawLights(w, h);

  const minutes = (402 + Math.floor(time * 2)) % 1440;
  clock.textContent = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  flow.textContent = `${72 + Math.round(Math.sin(time * .7) * 3)}%`;
  requestAnimationFrame(render);
}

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
render();
