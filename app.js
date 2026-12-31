const $ = (selector) => document.querySelector(selector);
const all = (selector) => Array.from(document.querySelectorAll(selector));
const scenes = all(".glass img");
const choices = all(".choices button");
const dialog = $("dialog");
let current = 0;
function choose(index) {
  const next = (index + scenes.length) % scenes.length;
  if (next === current) return;
  current = next;
  choices.forEach((btn, i) => {
    btn.setAttribute("aria-pressed", i === current);
    scenes[i].classList.toggle("active", i === current);
  });
  buildWorld(current);
  $("#count").textContent = String(current + 1).padStart(2, "0");
  $(".track i").style.width = (current + 1) * 25 + "%";
  $("#trees").style.filter = [
    "none",
    "hue-rotate(32deg)",
    "hue-rotate(-110deg) saturate(.6)",
    "sepia(.6)",
  ][current];
}
choices.forEach((btn, i) => (btn.onclick = () => choose(i)));
$("#prev").onclick = () => choose(current - 1);
$("#next").onclick = () => choose(current + 1);

// Draw the firs once, then let the browser composite the Java timeline.
let seed = 315;
function random() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function fir(layer) {
  const tree = document.createElement("canvas");
  tree.width = 180;
  tree.height = 420;
  const ctx = tree.getContext("2d");
  const tones = [
    ["#34203f", "#593469"],
    ["#241428", "#462049"],
    ["#150d1a", "#341936"],
  ][layer];
  ctx.fillStyle = tones[0];
  ctx.beginPath();
  ctx.moveTo(85, 420);
  ctx.lineTo(90, 3);
  ctx.lineTo(97, 420);
  ctx.fill();
  const spread = 0.68 + random() * 0.32;
  for (let j = 0; j < 132; j++) {
    const y = 6 + random() * 380;
    const length =
      (0.04 + y / 420) ** 0.68 *
      spread *
      (40 + random() * 48) *
      (random() < 0.5 ? -1 : 1);
    ctx.fillStyle = tones[random() > 0.72 ? 1 : 0];
    const fall = 0.6 + random() * 0.62;
    const twig = 1.6 + random() * 4;
    ctx.beginPath();
    ctx.moveTo(90, y);
    for (let k = 0; k < 32; k++) {
      const t = k / 32;
      const x = 90 + length * t;
      const yy = y + Math.abs(length) * t * (fall - 0.55 * t);
      const size = twig + Math.abs(length) * 0.19 * (1 - t);
      ctx.lineTo(x, yy + random() * size * 0.35);
      ctx.lineTo(
        x + Math.sign(length) * (1 + random() * size),
        yy - size * (0.4 + random()),
      );
    }
    ctx.quadraticCurveTo(
      90 + length * 0.42,
      y + Math.abs(length) * fall * 0.75,
      90,
      y + 4,
    );
    ctx.fill();
  }
  return tree;
}
const motion = [];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let playing = !reduced.matches;
const grove = new Image();
grove.src = $("#grove").href;
let revision = 0;
let activeWorld;
async function buildWorld(index) {
  const ticket = ++revision;
  try {
    await Promise.all([scenes[index].decode(), grove.decode()]);
  } catch {
    if (ticket !== revision) return;
    for (const a of activeWorld?.animations ?? []) {
      motion.splice(motion.indexOf(a), 1);
      a.cancel();
    }
    activeWorld?.land.remove();
    activeWorld?.front.remove();
    activeWorld = undefined;
    return;
  }
  if (ticket !== revision) return;
  const scene = renderWorld(index, scenes[index], grove);
  const old = activeWorld;
  activeWorld = scene;
  $("#land").append(scene.land);
  $("#verge").append(scene.front);
  for (const a of scene.animations) {
    motion.push(a);
    if (!playing) a.pause();
  }
  if (!old) return;
  for (const a of old.animations) {
    motion.splice(motion.indexOf(a), 1);
    a.pause();
  }
  const remove = () => {
    old.land.remove();
    old.front.remove();
    old.animations.forEach((a) => a.cancel());
  };
  if (reduced.matches) {
    remove();
    return;
  }
  const fade = scene.land.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: 650,
  });
  scene.front.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 650 });
  fade.onfinish = remove;
  fade.oncancel = remove;
}
const firs = Array.from({ length: 9 }, (_, i) => fir(i % 3));
for (const [layer, height, phase, duration, period] of journey) {
  const template = firs[layer + 3 * Math.floor(random() * 3)];
  const tree = template.cloneNode();
  tree.dataset.depth = layer;
  tree.getContext("2d").drawImage(template, 0, 0);
  $("#trees").append(tree);
  tree.style.height = height * 100 + "%";
  tree.style.filter = "blur(" + [0.45, 1.05, 3.25][layer] + "px)";
  const offset = duration / period;
  motion.push(
    tree.animate(
      [
        { transform: "translateX(max(140cqw,266cqh))" },
        { transform: "translateX(min(-40cqw,-76cqh))", offset },
        { transform: "translateX(min(-40cqw,-76cqh))" },
      ],
      { duration: period * 1000, delay: -phase * 1000, iterations: Infinity },
    ),
  );
}
buildWorld(0);
function play(on) {
  playing = on;
  for (const animation of motion) on ? animation.play() : animation.pause();
  $("#motion").setAttribute(
    "aria-label",
    on ? "Pause scenery" : "Play scenery",
  );
  $("#motion path").setAttribute("d", on ? "M8 5v14M16 5v14" : "M7 5v14l11-7z");
}
play(!reduced.matches);
reduced.onchange = () => play(!reduced.matches);
$("#motion").onclick = () => play(!playing);

function clearView(on) {
  document.body.classList.toggle("clear", on);
  $("section").inert = on;
  $("header").inert = on;
  $("#expand").setAttribute("aria-label", on ? "Show text" : "Hide text");
  $("#expand path").setAttribute(
    "d",
    on
      ? "M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3"
      : "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  );
}
$("#expand").onclick = () =>
  clearView(!document.body.classList.contains("clear"));
document.addEventListener("keydown", (event) => {
  if (
    dialog.open ||
    event.target.matches("input") ||
    event.altKey ||
    event.metaKey
  )
    return;
  if (event.key === "ArrowLeft") choose(current - 1);
  if (event.key === "ArrowRight") choose(current + 1);
  if (event.key === "Escape") clearView(false);
});

// A quiet bed of wheel noise with paired rail joints. No recorded audio.
let audio;
function makeAudio() {
  const context = new AudioContext();
  const source = context.createBufferSource();
  const rate = context.sampleRate;
  const samples = context.createBuffer(1, 4 * rate, rate);
  const wave = samples.getChannelData(0);
  let low = 0;
  for (let i = 0; i < wave.length; i++) {
    const t = (i / rate) % 0.8;
    low = low * 0.988 + 0.012 * (Math.random() - 0.5);
    const tap =
      Math.exp(-34 * t) + (t > 0.16 ? 0.65 * Math.exp(-36 * (t - 0.16)) : 0);
    wave[i] =
      low * (1.8 + tap * 4) + (Math.random() - 0.5) * (0.008 + 0.045 * tap);
  }
  source.buffer = samples;
  source.loop = true;
  source.connect(context.destination);
  source.start();
  return context;
}
async function sound(on) {
  try {
    if (on) audio ??= makeAudio();
    if (audio) await (on ? audio.resume() : audio.suspend());
    $("#sound").setAttribute("aria-pressed", on);
    $("#sound span").textContent = on ? "Sound on" : "Sound off";
  } catch {
    panel(
      "Audio unavailable",
      "<p>Allow audio in this browser to hear the train.</p>",
    );
  }
}
$("#sound").onclick = () => sound(audio?.state !== "running");

function panel(title, html) {
  $("#title").textContent = title;
  $("#content").innerHTML = html;
  if (!dialog.open) dialog.showModal();
  $("#close").focus();
}
$("#close").onclick = () => dialog.close();
dialog.addEventListener("click", (e) => {
  const r = dialog.getBoundingClientRect();
  if (
    e.clientX < r.left ||
    e.clientX > r.right ||
    e.clientY < r.top ||
    e.clientY > r.bottom
  )
    dialog.close();
});
const panels = {
  menu: () =>
    panel(
      "Maicap",
      $("nav").innerHTML.replaceAll(
        "<button data-",
        "<button class='row' data-",
      ),
    ),
  guide: () =>
    panel(
      "How it works",
      "<p>Choose a landscape, then pick a session length. The page clears so you can watch the scenery or get back to your work.</p><p>Turn on the train sounds with the waveform button. Use the pause button to hold the view still.</p><button class='white' data-panel='timer'>Try a session →</button>",
    ),
  routes: () =>
    panel(
      "Journeys",
      choices
        .map(
          (btn, i) =>
            `<button class="row" data-scene="${i}"><img src="${scenes[i].src}" alt="">${btn.textContent}</button>`,
        )
        .join(""),
    ),
  faq: () =>
    panel(
      "Questions",
      [
        [
          "Do I need to sign up?",
          "No. All four journeys and the session timer work without an account.",
        ],
        [
          "Can I switch off motion?",
          "Yes. Use the pause control at the bottom right. Your device’s reduced motion setting also starts the journey paused.",
        ],
        [
          "What happens to my email?",
          "This preview saves your waitlist entry only in this browser. No email is sent or shared.",
        ],
        [
          "What happens when a session ends?",
          "The train sounds stop and the page returns with a brief completion message.",
        ],
      ]
        .map(
          ([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`,
        )
        .join(""),
    ),
  timer: () =>
    panel(
      "Take a moment",
      `<p>${choices[current].textContent} · Choose your session length</p>` +
        [5, 10, 25]
          .map(
            (n) =>
              `<button class="row" data-minutes="${n}">${n} minutes</button>`,
          )
          .join(""),
    ),
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const { panel, scene, minutes } = b.dataset;
  if (panel) panels[panel]();
  if (scene !== undefined) {
    choose(Number(scene));
    dialog.close();
  }
  if (minutes) {
    dialog.close();
    start(Number(minutes));
  }
});
$("form").onsubmit = (e) => {
  e.preventDefault();
  const email = $("input").value.trim();
  try {
    localStorage.setItem("maicap.waitlist", email);
    panel(
      "Saved on this device",
      "<p>This is a preview waitlist. Your email stays in this browser and no message will be sent.</p><button class='white' id='remove'>Remove my email</button>",
    );
    $("#remove").onclick = () => {
      localStorage.removeItem("maicap.waitlist");
      dialog.close();
    };
    e.target.reset();
  } catch {
    panel(
      "Storage unavailable",
      "<p>This browser blocked local storage. Your email has not been saved.</p>",
    );
  }
};
let deadline, remaining, tick;
function update() {
  remaining = Math.max(0, deadline - Date.now());
  const s = Math.ceil(remaining / 1000);
  $("time").textContent = [Math.floor(s / 60), s % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  if (!s) finish(true);
}
function start(minutes) {
  clearInterval(tick);
  $("#route").hidden = true;
  $("#session").hidden = false;
  $("#hold").textContent = "Pause timer";
  clearView(true);
  deadline = Date.now() + minutes * 60000;
  tick = setInterval(update, 250);
  update();
  $("#hold").focus({ preventScroll: true });
}
$("#hold").onclick = () => {
  if (tick) {
    clearInterval(tick);
    tick = null;
    $("#hold").textContent = "Resume";
  } else {
    deadline = Date.now() + remaining;
    tick = setInterval(update, 250);
    $("#hold").textContent = "Pause timer";
  }
};
function finish(done) {
  clearInterval(tick);
  tick = null;
  $("#route").hidden = false;
  $("#session").hidden = true;
  sound(false);
  clearView(false);
  if (done)
    panel(
      "Journey complete",
      "<p>Take a breath before you move on.</p><button class='white' data-panel='timer'>Another session</button>",
    );
}
$("#end").onclick = () => finish(false);
