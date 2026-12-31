// The camera looks across the track. These depth contours are in a 900 x 400
// projection of each landscape. Each plane has extra terrain behind the one
// in front, so their silhouettes can travel independently.
const routes = [
  {
    sky: [161, 0, 736, 159],
    horizon: 210,
    light: ["#351c73", "#ff9ca2", "#b174a3", "#975b91", "#26112c"],
    peaks: [
      0, 192, 12, 182, 22, 178, 29, 168, 40, 161, 104, 178, 170, 176, 211, 185,
      229, 183, 290, 197, 345, 198, 400, 204, 455, 207, 507, 204, 556, 211, 600,
      205, 632, 207, 686, 197, 721, 200, 772, 194, 815, 181, 850, 182, 870, 183,
      900, 195,
    ],
    shore: [
      0, 239, 50, 224, 61, 223, 120, 232, 151, 218, 216, 230, 258, 218, 319,
      225, 368, 217, 426, 224, 470, 237, 580, 248, 644, 241, 728, 218, 766, 212,
      808, 219, 860, 228, 900, 242,
    ],
    haze: 248,
    base: 205,
    tint: "hue-rotate(-30deg) saturate(1.25)",
    anchor: 0.18,
  },
  {
    sky: [0, 0, 900, 90],
    horizon: 195,
    light: ["#8e6689", "#ffb097", "#d07a88", "#9f6279", "#2d172b"],
    peaks: [
      0, 219, 44, 207, 112, 194, 144, 190, 225, 196, 287, 201, 341, 195, 389,
      188, 464, 173, 500, 171, 579, 147, 633, 126, 681, 97, 710, 94, 764, 119,
      817, 140, 846, 152, 863, 168, 900, 206,
    ],
    shore: [
      0, 203, 18, 177, 35, 164, 48, 149, 90, 153, 130, 164, 156, 186, 189, 210,
      232, 217, 262, 204, 282, 222, 333, 226, 365, 223, 416, 233, 478, 249, 541,
      224, 599, 208, 646, 194, 730, 183, 786, 183, 837, 169, 857, 179, 880, 204,
      900, 215,
    ],
    haze: 205,
    base: 198,
    tint: "saturate(1.2)",
    anchor: 0.73,
  },
  {
    sky: [370, 0, 525, 114],
    horizon: 170,
    light: ["#144763", "#ffbe8f", "#e09780", "#53677a", "#102328"],
    peaks: [
      0, 184, 15, 159, 24, 152, 28, 137, 41, 123, 46, 101, 60, 91, 66, 63, 82,
      32, 98, 37, 120, 27, 146, 44, 165, 63, 190, 75, 202, 69, 212, 72, 220, 68,
      230, 81, 264, 99, 280, 118, 301, 124, 319, 118, 344, 134, 372, 121, 394,
      135, 432, 153, 454, 147, 481, 164, 512, 154, 534, 161, 565, 143, 585, 158,
      624, 165, 649, 161, 684, 165, 712, 155, 750, 161, 793, 156, 836, 168, 900,
      185,
    ],
    shore: [
      0, 192, 20, 174, 52, 154, 94, 170, 146, 185, 211, 205, 245, 216, 315, 250,
      395, 266, 480, 270, 545, 272, 598, 249, 664, 231, 699, 210, 740, 190, 794,
      179, 834, 154, 855, 160, 887, 180, 900, 181,
    ],
    haze: 268,
    base: 163,
    tint: "hue-rotate(96deg) saturate(.48)",
    anchor: 0.07,
  },
  {
    sky: [0, 0, 750, 73],
    horizon: 209,
    light: ["#526c93", "#fdb473", "#e79a78", "#927b82", "#27222a"],
    peaks: [
      0, 211, 175, 211, 252, 187, 314, 191, 358, 175, 379, 176, 396, 167, 466,
      151, 498, 154, 533, 150, 545, 152, 568, 145, 619, 141, 648, 126, 708, 116,
      740, 102, 772, 131, 800, 141, 836, 170, 882, 191, 900, 217,
    ],
    shore: [
      0, 210, 417, 210, 530, 215, 549, 211, 562, 190, 610, 166, 658, 154, 710,
      132, 765, 127, 804, 115, 830, 107, 840, 105, 847, 114, 860, 130, 867, 151,
      880, 170, 888, 202, 900, 222,
    ],
    haze: 183,
    base: 202,
    tint: "hue-rotate(52deg) saturate(.68)",
    anchor: 0.82,
  },
];

function renderWorld(index, photo, grove) {
  const spec = routes[index],
    colors = spec.light;
  const land = document.createElement("div"),
    front = document.createElement("div");
  land.className = front.className = "world";
  front.style.background = "transparent";
  const animations = [];
  land.dataset.route = index;
  // Rasterize two adjacent sections of each band once. One compositor
  // transform per band moves it exactly one repeat length during its period.
  function band(name, top, bottom, paint, origin = 0) {
    const surface = document.createElement("canvas");
    const w = 900;
    const scale = name === "verge" || name === "ridge" ? 1 : 2;
    surface.width = w * 2 * scale;
    surface.height = (bottom - top) * scale;
    surface.className = "band";
    surface.dataset.plane = name;
    surface.style.top = top / 4 + "%";
    surface.style.height = (bottom - top) / 4 + "%";
    const ctx = surface.getContext("2d");
    ctx.setTransform(scale, 0, 0, scale, 0, -top * scale);
    ctx.save();
    paint(ctx);
    ctx.restore();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(w * scale, 0, w * scale, surface.height);
    ctx.drawImage(
      surface,
      0,
      0,
      w * scale,
      surface.height,
      w * scale,
      0,
      w * scale,
      surface.height,
    );
    (name === "verge" ? front : land).append(surface);
    const period = landscapePeriods[name] * 1000;
    // Offset the initial view on narrow screens to keep the route landmark visible.
    const delay =
      -(
        origin +
        (matchMedia("(max-aspect-ratio: 6/5)").matches ? spec.anchor * 0.65 : 0)
      ) * period;
    animations.push(
      surface.animate(
        [
          { transform: "translate3d(0,0,0)" },
          { transform: "translate3d(-50%,0,0)" },
        ],
        { duration: period, iterations: Infinity, delay },
      ),
    );
  }
  const gradient = (c, y1, y2, ...stops) => {
    const g = c.createLinearGradient(0, y1, 0, y2);
    stops.forEach((v, i) => g.addColorStop(i / (stops.length - 1), v));
    return g;
  };
  // Periodic height field with multiple scales of erosion. Each octave
  // has an integer frequency, making both ends meet at the same elevation.
  const ridge = (x, depth) => {
    let v = 0;
    for (let j = 0; j < 8; j++) {
      const f = 2 ** j;
      v +=
        Math.sin((x / 900) * Math.PI * 2 * f + depth * 12 + j * 2.34) *
        (28 / f ** 0.78);
    }
    return v;
  };
  function source(c, sx, sy, sw, sh, x, y, w, h) {
    c.drawImage(
      photo,
      (sx / 900) * photo.naturalWidth,
      (sy / 400) * photo.naturalHeight,
      (sw / 900) * photo.naturalWidth,
      (sh / 400) * photo.naturalHeight,
      x,
      y,
      w,
      h,
    );
  }
  // Clouds are lit independently from the distant terrain. Use only sky
  // textures, keeping the sun or moon separate from the moving air mass.
  band("clouds", 0, 280, (c) => {
    const [x, y, w, h] = spec.sky;
    const paint = (dx) => source(c, x, y, w, h, dx, 0, 1040, spec.horizon);
    c.save();
    paint(0);
    // The incoming texture starts beneath a feathered edge of identical width.
    c.globalCompositeOperation = "destination-in";
    const wrap = c.createLinearGradient(0, 0, 140, 0);
    wrap.addColorStop(0, "transparent");
    wrap.addColorStop(1, "white");
    c.fillStyle = wrap;
    c.fillRect(0, 0, 900, 280);
    c.globalCompositeOperation = "destination-over";
    paint(-900);
    c.restore();
    c.fillStyle = gradient(
      c,
      spec.horizon * 0.75,
      spec.horizon,
      colors[1] + "00",
      colors[1],
    );
    c.fillRect(0, 0, 900, 280);
  });
  // Keep the direction of the light fixed relative to the passenger.
  const light = document.createElement("div");
  light.className = ["moon", "sun", "dawn", "sun"][index];
  land.append(light);
  band("ridge", 85, 280, (c) => {
    c.beginPath();
    c.moveTo(0, 280);
    for (let x = 0; x <= 900; x += 0.5)
      c.lineTo(
        x,
        spec.base -
          21 +
          ridge(x, index + 1) * 0.46 +
          ridge(x * 3, index + 5) * 0.27,
      );
    c.lineTo(900, 280);
    c.closePath();
    c.globalAlpha = 0.68;
    c.fillStyle = gradient(c, 100, 245, colors[3], colors[2]);
    c.fill();
    c.clip();
    c.fillStyle = gradient(
      c,
      spec.base - 32,
      spec.base + 32,
      colors[1] + "00",
      colors[1] + "a5",
    );
    c.fillRect(0, 85, 900, 195);
  });
  function terrain(c, outline, join, fade) {
    const draw = (dx) => {
      c.save();
      c.translate(dx, 0);
      c.scale(1 + join / 900, 1);
      c.beginPath();
      c.moveTo(0, 400);
      for (let k = 0; k < outline.length - 2; k += 2) {
        const [x, y, next, ny] = outline.slice(k, k + 4);
        for (let pos = x; pos < next; pos += 0.5) {
          const grain =
            Math.sin(pos * 5) * Math.cos(pos * 0.8) + Math.sin(pos * 2) * 0.5;
          const edge = pos < 68 || pos > 830;
          const range = Math.min(1, (next - x) / 25);
          const erosion =
            range *
            (Math.sin(pos * 0.23) +
              Math.sin(pos * 0.49) * 0.47 +
              Math.sin(pos * 0.9) * 0.28);
          c.lineTo(
            pos,
            y +
              ((ny - y) * (pos - x)) / (next - x) +
              grain * (edge ? 1.55 : 0.54) +
              erosion * (edge ? 2 : 0.67),
          );
        }
      }
      c.lineTo(900, outline.at(-1));
      c.lineTo(900, 400);
      c.closePath();
      c.clip();
      source(c, 0, 0, 900, 400, 0, 0, 900, 400);
      if (!fade && (index === 1 || index === 3)) {
        const island = index === 3;
        const x0 = island ? 0 : 139,
          x1 = island ? 226 : 292,
          y = island ? 210 : 261;
        const reflection = c.createLinearGradient(x0, 0, x1, 0);
        reflection.addColorStop(0, island ? "#56627e" : "#97556900");
        reflection.addColorStop(0.38, island ? "#606882ee" : "#ba687fc7");
        reflection.addColorStop(0.65, island ? "#596783c9" : "#a5536b8c");
        reflection.addColorStop(1, "#65708b00");
        c.save();
        c.fillStyle = reflection;
        for (let k = 0; k < 400 - y; k++) {
          const flicker = Math.sin(k * 7.34) * Math.cos(k * 0.98);
          c.globalAlpha = island
            ? 0.89 + flicker * 0.1
            : Math.max(0, 1 - k / 95) * (0.9 + flicker * 0.1);
          c.fillRect(x0, y + k, x1 - x0, 1);
        }
        c.restore();
      }
      if (fade) {
        // Occluded valleys beyond the photographed shoreline dissolve into
        // mist rather than repeating near buildings in the distant peaks.
        if (index === 1 || index === 3) {
          const mist = c.createLinearGradient(0, 0, 900, 0);
          const shade = colors[3];
          mist.addColorStop(0, shade);
          mist.addColorStop(0.28, shade);
          mist.addColorStop(0.43, shade + "00");
          mist.addColorStop(index === 1 ? 0.8 : 0.57, shade + "00");
          mist.addColorStop(index === 1 ? 0.97 : 0.78, shade);
          c.fillStyle = mist;
          c.fillRect(0, 0, 900, 400);
        }
      }
      c.restore();
    };
    // Interlock the left and right edges at the seam. Draw the overlap
    // behind the outgoing tile to keep its contour solid against the sky.
    c.save();
    c.translate(-join, 0);
    draw(0);
    c.globalCompositeOperation = "destination-in";
    const g = c.createLinearGradient(900, 0, 900 + join, 0);
    g.addColorStop(0, "white");
    g.addColorStop(0.28, "white");
    g.addColorStop(0.86, "transparent");
    g.addColorStop(1, "transparent");
    c.fillStyle = g;
    c.fillRect(0, 0, 900 + join, 400);
    c.globalCompositeOperation = "destination-over";
    draw(900);
    c.restore();
    if (fade) {
      c.save();
      c.globalCompositeOperation = "source-atop";
      c.fillStyle = gradient(
        c,
        spec.haze - 42,
        spec.haze,
        colors[3] + "00",
        colors[3],
      );
      c.fillRect(0, 0, 900, 400);
      c.restore();
    }
  }
  band("peaks", 0, 310, (c) => terrain(c, spec.peaks, 64, true));
  band("shore", 50, 400, (c) => {
    terrain(c, spec.shore, 72, false);
    if (index === 3) {
      // The sheltered face of the headland is concealed by a cypress grove.
      c.save();
      c.filter = "hue-rotate(64deg) brightness(.72) saturate(.82)";
      // Place the visible tips above the shoreline with their base
      // behind the larger trees, including the section across the seam.
      bank(c, 812, 109, 128, 300, false);
      bank(c, 795, 157, 255, 272, false);
      bank(c, 842, 181, 252, 242, false);
      c.restore();
    }
  });
  // Irregular clumps of blooming trees at the field edge, then very close
  // bushes. The gaps leave open stretches of lake between the clumps.
  function bank(c, x, y, w, h, flip) {
    for (let shift = -900; shift <= 900; shift += 900) {
      c.save();
      c.translate(x + shift + (flip ? w : 0), y);
      if (flip) c.scale(-1, 1);
      c.drawImage(grove, 0, 0, w, h);
      c.restore();
    }
  }
  band("groves", 230, 400, (c) => {
    c.filter = spec.tint;
    bank(c, -105, 273, 407, 148, true);
    bank(c, 248, 335, 272, 86, false);
    bank(c, 610, 241, 475, 172, false);
  });
  band("verge", 306, 400, (c) => {
    c.filter = spec.tint + " brightness(.58)";
    bank(c, -150, 343, 345, 130, false);
    bank(c, 70, 380, 431, 142, true);
    bank(c, 480, 361, 370, 130, false);
  });
  return { land, front, animations };
}
