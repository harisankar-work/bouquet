"use strict";

const bouquetPalettes = {
  rose: ["#d76d9b", "#ffd9d1", "#ffca9d", "#92c4a5", "#ffd399", "#e6accd",
    "#926dc9", "#ecccfa", "#b84d73", "#fdb8c4", "#ffacbb", "#882e57"],
  lilac: ["#a285da", "#ecdffc", "#ffc8c2", "#9bb7c1", "#ffd193", "#ccb7f4",
    "#7661ca", "#cdc6ff", "#b76bbd", "#fad4f6", "#c8aff7", "#594081"],
  peach: ["#df8b6e", "#ffe3bd", "#ffe29a", "#a6bd81", "#ffe4ae", "#f6bea2",
    "#d17089", "#ffcad1", "#bd5e57", "#ffcfaf", "#ffc299", "#8f433c"],
  turquoise: ["#32c3ba", "#b8fff1", "#e4f6a6", "#81aa99", "#ffe7a6", "#8de7dc",
    "#3e8fbe", "#bceeff", "#258b83", "#a2f2d4", "#91eadf", "#277778"],
  blue: ["#4678dc", "#bedfff", "#d7f4fb", "#789f98", "#ffdda0", "#abc8ff",
    "#5b94ed", "#e2f1ff", "#3555b0", "#99beff", "#a9c9ff", "#384a94"],
};

const turn = 2 * Math.PI;
const add = (a, b) => a.map((n, i) => n + b[i]);
const subtract = (a, b) => a.map((n, i) => n - b[i]);
const scale = (v, n) => v.map(value => value * n);
const dot = (a, b) => a.reduce((sum, n, i) => sum + n * b[i], 0);
const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x];
const unit = v => scale(v, 1 / (Math.hypot(...v) || 1));
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

function smooth(min, max, value) {
  const t = clamp((value - min) / (max - min), 0, 1);
  return t * t * (3 - 2 * t);
}

function makeScene(arrangement = "lilies") {
  const points = [];
  const strands = [];
  let seed = 31121581;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const range = (min, max) => min + random() * (max - min);
  const light = unit([-0.53, 0.74, 0.67]);

  // Each vertex stores its position, pigment, lighting, point radius, and material.
  const put = (buffer, p, pigment, shade, size, material) => {
    buffer.push(...p, ...pigment, shade, size, material);
  };

  function basis(origin, axis) {
    const z = unit(axis);
    const x = unit(cross([0, 1, 0], z));
    const y = cross(z, x);
    return (a, b, c) => add(origin, add(add(scale(x, a), scale(y, b)), scale(z, c)));
  }

  function petal(frame, angle, length, width, twist, recurvature, grains, material) {
    const phase = range(0, turn);
    const bend = range(-.19, .16);
    const sine = Math.sin(angle);
    const cosine = Math.cos(angle);
    function position(u, v) {
      const envelope = Math.pow(Math.max(0, Math.sin(Math.PI * u)), .8);
      const lateral = width * envelope * v;
      const radius = length * (.04 + 1.14 * u - .14 * u ** 3);
      const side = lateral + length * bend * u ** 2;
      const ripple = width * envelope * v ** 2 * Math.sin(19 * u + 2.3 * v + phase) * .24;
      const cup = width * envelope * (.21 * v ** 2 - .12 * Math.exp(-40 * v ** 2));
      const depth = length * (.77 * u - recurvature * u ** 3) + cup + ripple + twist * lateral * u;
      return frame(radius * cosine - side * sine, radius * sine + side * cosine, depth);
    }

    const freckles = Array.from({ length: 28 }, () => [range(.15, .7), range(-.85, .85), range(.017, .04)]);
    for (let index = 0; index < grains; index++) {
      const u = range(.003, .997);
      const v = range(-1, 1);
      if (random() > .38 + .62 * Math.sin(u * Math.PI)) continue;
      const positionNow = position(u, v);
      const normal = unit(cross(subtract(position(u + .002, v), positionNow), subtract(position(u, v + .002), positionNow)));
      const edge = smooth(.54, 1, Math.abs(v)) * .94 + smooth(.83, 1, u) * .16;
      const throat = (1 - smooth(.09, .35, u)) * (1 - smooth(.11, .66, Math.abs(v)));
      const freckle = freckles.some(([x, y, r]) => (u - x) ** 2 + ((v - y) * .28) ** 2 < r ** 2);
      const grain = random();
      const directionalLight = .53 + .48 * Math.max(0, dot(normal, light));
      const vein = .16 * Math.exp(-60 * v ** 2) + .11 * Math.cos(29 * v + u * 5) ** 6;
      const shade = (directionalLight + vein) * (freckle ? .57 : 1) * range(.7, 1.28);
      const size = grain > .99 ? 1.85 : range(.61, 1.24);
      put(points, positionNow, [edge, throat], shade, size, material);

      if (index % 44 === 0 && Math.abs(v) > .69) {
        const spread = range(.035, .2);
        const end = position(clamp(u + range(-.014, .09), 0, 1), v + Math.sign(v) * spread);
        put(strands, positionNow, [.64, 0], .75, 1, material);
        put(strands, end, [.94, 0], .12, 1, material);
      }
    }
  }

  function flower(center, axis, size, angle, grains, material) {
    const frame = basis(center, axis);
    for (let i = 0; i < 6; i++) {
      const outer = i % 2 === 0;
      const length = size * (outer ? range(.99, 1.15) : range(.8, .99));
      const width = length * (outer ? range(.24, .29) : range(.28, .33));
      petal(frame, angle + i * turn / 6 + range(-.095, .095), length, width,
        range(-.45, .48), range(.69, .99), grains, material);
    }

    for (let i = 0; i < 7; i++) {
      const stigma = i === 6;
      const angle = i * turn / 6 + range(-.13, .13);
      const x = Math.cos(angle);
      const y = Math.sin(angle);
      const length = size * (stigma ? .72 : range(.51, .68));
      const reach = stigma ? .10 : range(.32, .51);
      for (let sample = 0; sample < 190; sample++) {
        const t = random();
        const distance = reach * length * t ** 1.55;
        const p = frame(x * distance + range(-.011, .011), y * distance + range(-.011, .011), length * t);
        put(points, p, [t, .4], range(.45, 1.1), range(.68, 1.18), 2);
      }
      for (let sample = 0; sample < 240; sample++) {
        const u = range(-1, 1);
        const theta = range(0, turn);
        const radius = Math.sqrt(1 - u * u) * size * .023;
        const crosswise = Math.cos(theta) * radius;
        const anther = u * size * (stigma ? .026 : .068);
        const p = frame(x * (reach * length + crosswise) - y * anther,
          y * (reach * length + crosswise) + x * anther, length + Math.sin(theta) * radius + u * size * .017);
        put(points, p, [random(), 0], range(.48, 1.37), range(.64, 1.16), 2);
      }
    }
  }

  function tulip(center, axis, length, rotation, material) {
    const frame = basis(center, axis);
    for (let petalIndex = 0; petalIndex < 6; petalIndex++) {
      const angle = rotation + petalIndex * turn / 6;
      const outer = petalIndex % 2 === 0;
      const height = length * (outer ? 1 : .94) * range(.93, 1.07);
      const flare = range(.34, .47);

      function position(t, side) {
        const outline = Math.sin(Math.PI * t) ** .44;
        const sweep = angle + side * .84 * outline + .13 * t ** 2;
        const radius = length * (.055 + flare * Math.sin(t * 2.16) + .06 * t ** 5
          + (outer ? .03 : 0) * t - .094 * side ** 2 * outline);
        const rise = height * (t - .10 * side ** 2 * outline);
        return frame(radius * Math.cos(sweep), radius * Math.sin(sweep), rise);
      }

      for (let i = 0; i < 5600; i++) {
        const t = range(.001, .999);
        const side = range(-1, 1);
        if (random() > .3 + .7 * Math.sin(t * Math.PI) ** .4) continue;
        const p = position(t, side);
        const normal = unit(cross(subtract(position(t, side + .003), p), subtract(position(t + .001, side), p)));
        const rim = .68 * smooth(.55, 1, Math.abs(side)) + .34 * smooth(.58, 1, t);
        const base = .48 * (1 - smooth(.01, .38, t));
        const fiber = .13 * Math.cos(side * 18 + t * 2.7) ** 8;
        const illumination = Math.max(0, dot(normal, light), normal[2] * .65);
        const shade = (.52 + .48 * illumination + fiber) * range(.71, 1.3);
        const size = random() > .992 ? 1.73 : range(.55, 1.12);
        put(points, p, [rim, base], shade, size, material);
      }

      for (const side of [-1, 1]) {
        for (let i = 0; i < 18; i++) {
          const t = .47 + i * .028;
          put(strands, position(t, side), [.91, 0], .54, 1, material);
          put(strands, position(t + .025, side), [.91, 0], .40, 1, material);
        }
      }
    }
  }

  function peony(center, axis, size, rotation, material) {
    const frame = basis(center, axis);
    const rings = [
      { petals: 10, reach: 1, rise: .24, grains: 1340 },
      { petals: 9, reach: .82, rise: .37, grains: 1250 },
      { petals: 9, reach: .64, rise: .47, grains: 1140 },
      { petals: 8, reach: .46, rise: .55, grains: 1020 },
      { petals: 6, reach: .31, rise: .60, grains: 900 },
    ];

    for (const [layer, { petals, reach, rise, grains }] of rings.entries()) {
      for (let i = 0; i < petals; i++) {
        const angle = rotation + (i + .52 * layer) * turn / petals + range(-.11, .11);
        const sin = Math.sin(angle);
        const cos = Math.cos(angle);
        const length = size * reach * range(.89, 1.1);
        const curl = range(-.24, .25);
        const phase = range(0, turn);

        function position(t, side) {
          const fan = Math.sin(t * 2.02) ** .67;
          const radius = .07 * size + length * (t - .19 * side ** 2 * t * fan);
          const lateral = length * (.43 * fan * side + curl * t ** 2);
          const wave = .047 * Math.sin(5.6 * side + phase) + .022 * Math.sin(10 * side - phase);
          const height = size * (rise * t ** 1.18 + .106 * side ** 2 * fan + wave * t ** 3);
          return frame(radius * cos - lateral * sin, radius * sin + lateral * cos, height);
        }

        for (let sample = 0; sample < grains; sample++) {
          const t = range(.008, .997);
          const side = range(-1, 1);
          if (random() > .4 + .6 * Math.sin(t * 2.02)) continue;
          const p = position(t, side);
          const direction = subtract(position(t + .002, side), p);
          const width = subtract(position(t, side + .002), p);
          const normal = unit(cross(direction, width));
          const rim = smooth(.76, 1, t);
          const lip = .76 * rim + .24 * smooth(.62, 1, Math.abs(side));
          const fold = .12 * Math.cos(19 * side + t * 3 + phase) ** 6;
          const lightFacing = Math.max(0, dot(normal, light));
          const shade = (.38 + .45 * lightFacing + .15 * t + .19 * rim + fold) * range(.72, 1.22);
          put(points, p, [lip, 0], shade, range(.56, 1.19), material);
        }

        for (let mark = 0; mark < 12; mark++) {
          const side = mark / 6 - 1;
          put(strands, position(.987, side), [.85, 0], .57, 1, material);
          put(strands, position(.992, side + .11), [.9, 0], .48, 1, material);
        }
      }
    }

    for (let i = 0; i < 650; i++) {
      const angle = range(0, turn);
      const radius = size * .13 * Math.sqrt(random());
      const height = size * range(.38, .49);
      const p = frame(radius * Math.cos(angle), radius * Math.sin(angle), height);
      put(points, p, [.8, 0], range(.58, 1.12), range(.62, 1.11), 2);
    }
  }

  function stem(start, handleA, handleB, end, thickness) {
    for (let i = 0; i < 3100; i++) {
      const t = random();
      const k = 1 - t;
      const center = start.map((n, axis) => n * k ** 3 + 3 * handleA[axis] * t * k ** 2
        + 3 * handleB[axis] * t ** 2 * k + end[axis] * t ** 3);
      const angle = range(0, turn);
      const radius = thickness * (1 - .54 * t);
      const p = add(center, [radius * Math.cos(angle), 0, radius * Math.sin(angle)]);
      put(points, p, [t, 0], range(.27, .85) * (.64 + .36 * Math.cos(angle + 2)), range(.65, 1.15), 1);
    }
  }

  function leaf(origin, tip, width, bend) {
    const length = Math.hypot(...subtract(tip, origin));
    const frame = basis(origin, subtract(tip, origin));
    for (let i = 0; i < 3200; i++) {
      const t = random();
      const v = range(-1, 1);
      const envelope = Math.sin(t * Math.PI) ** .84;
      const p = frame(width * envelope * v, bend * Math.sin(t * 2.55) - v ** 2 * envelope * width * .6
        + v * t * width * .65, t * length);
      const vein = Math.exp(-85 * v * v);
      const rib = Math.cos(68 * t - 8 * Math.abs(v)) ** 8;
      const shine = .17 + .32 * vein + .16 * rib + .3 * smooth(.4, 1, Math.abs(v));
      put(points, p, [t, 0], shine * range(.6, 1.5), range(.65, 1.2), 1);
    }
  }

  function bud(origin, axis, length) {
    const frame = basis(origin, axis);
    for (let i = 0; i < 5500; i++) {
      const t = random();
      const a = range(0, turn);
      const rib = Math.cos(6 * a + t * 1.25);
      const radius = length * .17 * Math.sin(Math.PI * t ** .8) ** .83 * (1 + .15 * rib);
      const p = frame(radius * Math.cos(a), radius * Math.sin(a), t * length);
      const pigment = smooth(.2, .82, t);
      const shade = (.32 + .32 * Math.cos(a - .75) ** 2 + .12 * rib) * range(.68, 1.42);
      put(points, p, [pigment * .87, 0], shade, range(.64, 1.2), pigment > .42 ? 0 : 1);
    }
  }

  function addRibbon(center) {
    const curve = (point, count) => {
      for (let i = 0; i < count; i++) {
        const t = random();
        const v = range(-1, 1);
        const p = point(t, v);
        const edge = smooth(.55, 1, Math.abs(v));
        put(points, add(center, p), [edge, .5 + .5 * Math.sin(t * turn)], range(.56, 1.18), range(.65, 1.3), 6);
      }
    };

    for (const side of [-1, 1]) {
      curve((t, v) => {
        const loop = Math.sin(t * Math.PI);
        return [
          side * (.64 * loop + v * .042 * loop),
          .16 * loop + .21 * Math.sin(t * turn) + v * .075 * loop,
          .047 + .13 * t + .06 * loop,
        ];
      }, 3600);
      curve((t, v) => [
        side * (.05 + .28 * t + .09 * Math.sin(t * Math.PI) + .07 * v),
        -.04 - .57 * t + Math.abs(v) * .053 * t ** 10,
        .092 + .096 * Math.sin(t * turn) + .032 * v,
      ], 1500);
    }
    curve((t, v) => [.105 * v, .105 * Math.sin(t * turn), .17 + .06 * Math.cos(t * turn)], 1750);
  }

  function addLilies(root) {
    const large = [.63, .42, .23];
    const small = [-.91, -.46, .24];
    const high = [-.77, .96, -.15];
    const tallBud = [.19, 1.43, -.51];
    const sideBud = [1.29, -.83, -.27];

    stem(root, [.40, -1.62, -.29], [.48, .11, -.11], large, .037);
    stem(root, [-.09, -1.48, -.12], [-.62, -.72, -.03], small, .031);
    stem(root, [.32, -1.24, -.42], [-.52, .44, -.43], high, .034);
    stem([.18, -1.94, -.24], [.29, -.56, -.29], [.03, .55, -.36], tallBud, .027);
    stem([.22, -1.89, -.26], [.72, -1.64, -.28], [1.19, -1.36, -.31], sideBud, .028);

    leaf([.24, -1.57, -.17], [-1.20, -1.67, .14], .17, .14);
    leaf([.24, -1.40, -.24], [1.51, -1.25, .04], .14, .13);
    leaf([.30, -.80, -.24], [1.32, -.32, -.31], .11, -.16);
    leaf([-.35, .23, -.31], [-1.64, .50, -.32], .12, .12);
    leaf([.38, -1.15, -.21], [.77, -.50, -.48], .10, -.11);

    bud(tallBud, [-.13, .93, .10], .73);
    bud(sideBud, [.47, .79, .13], .67);
    flower(high, [-.32, .40, 1], .92, .58, 6800, 4);
    flower(large, [.22, .25, 1], 1.25, .38, 10800, 0);
    flower(small, [-.34, .09, 1], 1.03, .68, 7400, 5);
  }

  function addTulips(root) {
    const blooms = [
      { base: [-.96, .55, -.11], axis: [-.43, .80, .31], length: 1.05, rotation: .32, material: 5 },
      { base: [.02, 1.06, -.34], axis: [.02, .92, .37], length: 1.10, rotation: .7, material: 4 },
      { base: [.98, .55, -.04], axis: [.43, .83, .34], length: 1.04, rotation: .14, material: 0 },
      { base: [-.54, -.19, .33], axis: [-.28, .76, .58], length: .99, rotation: .59, material: 0 },
      { base: [.46, -.36, .35], axis: [.30, .71, .54], length: .99, rotation: .28, material: 5 },
    ];
    for (const { base, axis, length, rotation, material } of blooms) {
      stem(root, [.22, -1.5, -.16], [base[0] * .57, base[1] - .61, base[2] - .14], base, .032);
      tulip(base, axis, length, rotation, material);
    }

    leaf([.12, -1.72, -.21], [-1.55, -.23, -.22], .23, -.27);
    leaf([.23, -1.68, -.23], [1.58, -.2, -.19], .24, .25);
    leaf([-.22, -1.07, -.13], [-1.06, .75, -.41], .17, .2);
    leaf([.26, -1.15, -.15], [1.15, .77, -.37], .15, -.24);
    leaf([.16, -1.66, .17], [-.70, -.62, .26], .16, .16);
  }

  function addPeonies(root) {
    const blooms = [
      { center: [.39, .75, -.10], axis: [.15, .27, 1], size: 1.18, rotation: .25, material: 0 },
      { center: [-.91, -.16, .19], axis: [-.36, .27, 1], size: .85, rotation: .57, material: 4 },
      { center: [.98, -.53, .16], axis: [.34, .12, 1], size: .65, rotation: .11, material: 5 },
    ];
    for (const { center, axis, size, rotation, material } of blooms) {
      stem(root, [.20, -1.41, -.22], [center[0] * .64, center[1] - .57, -.19], center, .036);
      peony(center, axis, size, rotation, material);
    }

    const tip = [-.63, 1.14, -.27];
    stem(root, [.07, -.96, -.28], [-.38, .57, -.29], tip, .028);
    bud(tip, [-.32, .87, .31], .68);
    leaf([.13, -1.50, -.12], [-1.46, -1.13, .06], .23, .19);
    leaf([.19, -1.33, -.23], [1.62, -1.16, -.04], .21, .18);
    leaf([.28, -.58, -.23], [1.53, .16, -.31], .17, -.18);
    leaf([-.35, -.18, -.25], [-1.55, .44, -.29], .15, .13);
  }

  const root = [.13, -2.23, -.18];
  switch (arrangement) {
    case "peonies": addPeonies(root); break;
    case "tulips": addTulips(root); break;
    default: addLilies(root);
  }
  addRibbon([.23, -1.71, -.03]);

  // Loose grains and long exposure streaks float behind the botanical specimen.
  for (let i = 0; i < 1100; i++) {
    const angle = range(0, turn);
    const distance = Math.sqrt(random()) * 2.56;
    const p = [Math.cos(angle) * distance * 1.09, Math.sin(angle) * distance, range(-1.24, -.45)];
    put(points, p, [random(), 0], range(.12, .60), range(.34, 1.12), 3);
  }
  for (let i = 0; i < 360; i++) {
    const y = range(-1.86, 1.9);
    const x = range(-2.48, 2.06);
    const z = range(-1.02, -.63);
    put(strands, [x, y, z], [.3, 0], range(.14, .44), 1, 3);
    put(strands, [x + range(.08, .59), y + range(-.009, .009), z], [.6, 0], .02, 1, 3);
  }

  return { points: new Float32Array(points), strands: new Float32Array(strands) };
}

const vertex = `
  attribute vec3 position;
  attribute vec2 pigment;
  attribute vec3 grain;
  uniform vec3 petalColor, edgeColor, throatColor, leafColor, pollenColor, dustColor;
  uniform vec3 lavender, lavenderEdge, rose, roseEdge, ribbonEdge, ribbonShade;
  uniform vec2 fit, angles;
  uniform float time, pixelScale, zoom;
  uniform mediump float trails;
  varying mediump vec4 color;

  void main() {
    float phase = position.x * 4.5 + position.y * 2.3 + position.z * 2.0;
    float dust = step(2.5, grain.z) * (1.0 - step(3.5, grain.z));
    vec3 p = position;
    p.x += sin(time * .67 + p.y * 2.2 + p.z) * .034;
    p.y += cos(time * .59 + p.x * 2.5 - p.z) * .026;
    p.z += sin(phase * .48 - time * .54) * .055;
    p.x += dust * .10 * sin(time * .36 + phase);

    float sx = sin(angles.x), cx = cos(angles.x);
    float sy = sin(angles.y), cy = cos(angles.y);
    p = vec3(cy * p.x + sy * p.z, p.y, cy * p.z - sy * p.x);
    p = vec3(p.x, cx * p.y - sx * p.z, sx * p.y + cx * p.z);
    float depth = 1.0 - p.z * .11;
    gl_Position = vec4(p.xy * fit * zoom, -p.z * .24, depth);
    gl_PointSize = max(1.0, grain.y * pixelScale * sqrt(zoom) / depth);

    vec3 tint = mix(petalColor, edgeColor, clamp(pigment.x, 0.0, 1.0));
    tint = mix(tint, throatColor, pigment.y * .9);
    if (grain.z > .5) tint = mix(leafColor, edgeColor, pigment.x * .24);
    if (grain.z > 1.5) tint = mix(pollenColor * .76, pollenColor, pigment.x);
    if (grain.z > 2.5) tint = dustColor;
    if (grain.z > 3.5) tint = mix(mix(lavender, lavenderEdge, pigment.x), throatColor, pigment.y * .74);
    if (grain.z > 4.5) tint = mix(mix(rose, roseEdge, pigment.x), throatColor, pigment.y * .74);
    if (grain.z > 5.5) tint = mix(ribbonShade, ribbonEdge, clamp(.19 + pigment.x * .52 + pigment.y * .25, 0.0, 1.0));
    float shimmer = .93 + .09 * sin(time * 1.4 + phase * 2.4);
    float alpha = mix(.92, .57, dust) * shimmer;
    alpha = mix(alpha, .36, trails);
    color = vec4(tint * grain.x, alpha);
  }
`;

const fragment = `
  precision mediump float;
  uniform mediump float trails;
  varying mediump vec4 color;

  void main() {
    float mask = 1.0;
    if (trails < .5) mask = 1.0 - smoothstep(.22, .53, length(gl_PointCoord - .5));
    if (mask < .02) discard;
    gl_FragColor = vec4(color.rgb, color.a * mask);
  }
`;

function compileProgram(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  return program;
}

const pixelColor = hex => [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16) / 255);

function makeRenderer(canvas, gl, scene) {
  const program = compileProgram(gl);
  const colors = ["petalColor", "edgeColor", "throatColor", "leafColor", "pollenColor", "dustColor",
    "lavender", "lavenderEdge", "rose", "roseEdge", "ribbonEdge", "ribbonShade"];
  const uniform = Object.fromEntries([...colors, "fit", "angles", "time", "pixelScale", "zoom", "trails"]
    .map(key => [key, gl.getUniformLocation(program, key)]));
  const attributes = [["position", 3, 0], ["pigment", 2, 12], ["grain", 3, 20]]
    .map(([name, size, offset]) => [gl.getAttribLocation(program, name), size, offset]);

  function upload(mesh, vertices) {
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    mesh.count = vertices.length / 8;
  }
  function draw({ buffer, count }, mode) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (const [id, size, offset] of attributes) {
      gl.enableVertexAttribArray(id);
      gl.vertexAttribPointer(id, size, gl.FLOAT, false, 32, offset);
    }
    gl.drawArrays(mode, 0, count);
  }

  const points = { buffer: gl.createBuffer(), count: 0 };
  const strands = { buffer: gl.createBuffer(), count: 0 };
  function setScene(data) {
    upload(points, data.points);
    upload(strands, data.strands);
  }
  setScene(scene);
  gl.useProgram(program);
  gl.clearColor(0, 0, 0, 0);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  return {
    setScene,
    resize(width, height, ratio) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      const scale = Math.min(width / 4.8, height / 4.79);
      gl.uniform2f(uniform.fit, 2 * scale / width, 2 * scale / height);
      gl.uniform1f(uniform.pixelScale, clamp(scale / 63, 1.35, 1.95) * ratio);
    },
    palette(name = "rose") {
      bouquetPalettes[name].forEach((hex, index) => gl.uniform3fv(uniform[colors[index]], pixelColor(hex)));
    },
    render(time, pitch, yaw, showTrails, zoom = 1) {
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(uniform.time, time);
      gl.uniform2f(uniform.angles, pitch, yaw);
      gl.uniform1f(uniform.zoom, zoom);
      gl.uniform1f(uniform.trails, 0);
      draw(points, gl.POINTS);
      if (showTrails) {
        gl.depthMask(false);
        gl.uniform1f(uniform.trails, 1);
        draw(strands, gl.LINES);
      }
    },
  };
}

