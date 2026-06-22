
// 🦠 生物藝術裝置 — DJ 演出流動版 (整合版)

// 按 [H] 開關控制面板 | [C] 切換顏色 | [R] 重置 | [滑鼠] 互動排斥

// ============================================================



let capture;

let mic, fft;

let organisms = [];

let glowLayer;

let scaleFactor = 500;

let shockwaves = [];

let showPanel = false;



// 音頻變數

let smoothVol = 0, smoothBass = 0, smoothMid = 0, smoothTreble = 0;

let volMin = 1, volMax = 0;



let params = {

beatThreshold: 1.4,

flockStrength: 1.0,

colorTheme: 0,

glowFade: 7,

};



const COLOR_THEMES = [

{ relax: 200, excite: 320, name: "迷幻紫藍" },

{ relax: 180, excite: 10, name: "電音青紅" },

{ relax: 280, excite: 50, name: "霓虹紫黃" },

];



function setup() {

createCanvas(windowWidth, windowHeight);

pixelDensity(1);

capture = createCapture(VIDEO);

capture.size(width / scaleFactor, height / scaleFactor);

capture.hide();



mic = new p5.AudioIn();

mic.start();

fft = new p5.FFT(0.8, 256);

fft.setInput(mic);



glowLayer = createGraphics(width, height);

glowLayer.colorMode(HSB, 360, 100, 100, 100);



for (let i = 0; i < 500; i++) {

organisms.push(new Organism(random(width), random(height)));

}

colorMode(HSB, 360, 100, 100, 100);

}



function draw() {

background(0, 0, 5, 20); // 視覺殘影



// 1. 音頻分析

let bass = fft.getEnergy("bass");

let mid = fft.getEnergy("mid");

let treble = fft.getEnergy("treble");

let vol = mic.getLevel();


// 自動增益正規化

volMin = min(volMin * 0.999 + vol * 0.001, vol);

volMax = max(volMax * 0.995, vol, 0.05);

let normVol = constrain(map(vol, volMin, volMax, 0, 1), 0, 1);



smoothBass = lerp(smoothBass, bass, 0.2);

let isBeat = (bass > 200 && frameCount % 10 === 0); // 簡易 Beat 觸發



// 2. 影像與生物更新

let img = capture.get();

img.loadPixels();

glowLayer.background(0, 0, 0, params.glowFade);



for (let o of organisms) {

o.update(img, smoothBass, mid, treble, normVol);

o.display(glowLayer, smoothBass, normVol);

}



// 3. 衝擊波效果

if (isBeat) shockwaves.push(new Shockwave(width/2, height/2));

for (let i = shockwaves.length - 1; i >= 0; i--) {

shockwaves[i].update();

shockwaves[i].display(glowLayer);

if (shockwaves[i].isDead()) shockwaves.splice(i, 1);

}



blendMode(ADD);

image(glowLayer, 0, 0);

blendMode(BLEND);



if (showPanel) drawPanel(bass, mid, treble, vol);

}



// ── 核心生物類別 ──────────────────────────────────────────

class Organism {

constructor(x, y) {

this.pos = createVector(x, y);

this.vel = p5.Vector.random2D();

this.acc = createVector(0, 0);

this.maxSpeed = random(1.5, 3);

}



update(img, bass, mid, treble, vol) {

// 流場驅動 (流動感)

let angle = noise(this.pos.x * 0.005, this.pos.y * 0.005, frameCount * 0.005) * TWO_PI * 2;

let flow = p5.Vector.fromAngle(angle).mult(0.5);

this.acc.add(flow);



// Bass 節奏爆發

if (bass > 180) this.acc.add(p5.Vector.random2D().mult(bass * 0.02));



// 手勢感應 (互動排斥)

let cx = constrain(floor(this.pos.x / scaleFactor), 0, width/scaleFactor-1);

let cy = constrain(floor(this.pos.y / scaleFactor), 0, height/scaleFactor-1);

let idx = (cy * (width / scaleFactor) + cx) * 4;

if (img.pixels[idx] > 150) {

let push = p5.Vector.sub(this.pos, createVector(mouseX, mouseY));

push.setMag(4);

this.acc.add(push);

}



this.vel.add(this.acc);

this.vel.limit(this.maxSpeed + (bass * 0.03));

this.pos.add(this.vel);

this.acc.mult(0);

this.pos.x = (this.pos.x + width) % width;

this.pos.y = (this.pos.y + height) % height;

}



display(layer, bass, vol) {

let theme = COLOR_THEMES[params.colorTheme];

let hue = lerp(theme.relax, theme.excite, vol * 3);

let size = 4 + (bass * 0.04) + sin(frameCount * 0.1) * 2;

layer.noStroke();

layer.fill(hue, 80, 100, 70);

layer.ellipse(this.pos.x, this.pos.y, size);

}

}



// ── 工具函數 ──────────────────────────────────────────────

class Shockwave {

constructor(x, y) { this.pos = createVector(x, y); this.radius = 0; this.alpha = 100; }

update() { this.radius += 20; this.alpha -= 5; }

isDead() { return this.alpha <= 0; }

display(layer) {

layer.noFill();

layer.stroke(COLOR_THEMES[params.colorTheme].excite, 80, 100, this.alpha);

layer.ellipse(this.pos.x, this.pos.y, this.radius * 2);

}

}



function keyPressed() {

if (key === 'h') showPanel = !showPanel;

if (key === 'c') params.colorTheme = (params.colorTheme + 1) % COLOR_THEMES.length;

}



function drawPanel(b, m, t, v) {

fill(0, 0, 100);

text(`Bass: ${b.toFixed(0)} | Vol: ${v.toFixed(2)} | Press H to Hide`, 20, 30);

}



function windowResized() { resizeCanvas(windowWidth, windowHeight); } 
