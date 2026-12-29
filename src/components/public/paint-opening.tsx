"use client";
import { useEffect, useRef } from "react";
import logo from "@/assets/logo.webp";
import { drawHeadline, skylineLayers } from "./page-picture";
import { playOnScroll } from "./play-on-scroll";

/**
 * The third opening. A small brush stands in the logo. Scrolling stirs it: the logo swirls into wet paint,
 * the paint spreads over the screen, and the swirl unwinds into the headline and the drawing. Once begun it
 * keeps moving by itself, so nobody has to scroll to the end. A second click, tap or key skips it.
 */
const TIMING = { alone: 2900, fastest: 1500, scroll: 2600, fade: 260 };
const TURNS = 2.75; // how often the brush goes round

const VERTEX = `#version 300 es
in vec2 at;
void main() { gl_Position = vec4(at, 0.0, 1.0); }`;

/** Both pictures are read through the same swirl, so one turns into the other instead of fading. */
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D logo, page;
uniform vec2 size, middle;
uniform float ratio, box, p;
out vec4 ink;

vec2 turn(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x + s * v.y, c * v.y - s * v.x); }

void main() {
  vec2 px = vec2(gl_FragCoord.x, size.y * ratio - gl_FragCoord.y) / ratio;
  vec2 d = px - middle;
  float r = length(d), far = length(size) * 0.5;

  // The logo: wound up from the middle while it spreads.
  float k = clamp(p / 0.66, 0.0, 1.0);
  float spread = 1.0 + pow(k, 1.7) * (far / box) * 3.4;
  float reach = box * 0.5 * spread;
  float wind = 11.0 * pow(k, 1.25);
  float a = wind * exp(-1.7 * r / reach);
  // Bristles: each ring lags a little behind the next.
  a += k * 0.16 * sin(r * 0.21) + k * 0.1 * sin(r * 0.47 + 1.3);

  // The page: starts wound the other way and comes to rest.
  float u = clamp((p - 0.3) / 0.66, 0.0, 1.0);
  float rest = pow(1.0 - u, 2.2);
  float b = -5.5 * rest * exp(-1.5 * r / far) - rest * rest * 0.05 * sin(r * 0.045);

  // Paint drags along the stroke, so read several places along it.
  float smearA = 0.34 * smoothstep(0.0, 0.35, k), smearB = 0.2 * rest;
  vec3 wet = vec3(0.0), dry = vec3(0.0);
  for (int i = 0; i < 12; i++) {
    float t = (float(i) + 0.5) / 12.0 - 0.5;
    wet += texture(logo, turn(d, a + t * smearA) / (spread * box) + 0.5).rgb;
    dry += texture(page, (turn(d, b + t * smearB) + middle) / size).rgb;
  }
  wet /= 12.0; dry /= 12.0;
  // Mixed with white, the paint gets lighter as it spreads: the club's blues, never a dark screen.
  float dark = 1.0 - dot(wet, vec3(0.3, 0.5, 0.2));
  vec3 thin = mix(vec3(1.0), dark > 0.55 ? mix(vec3(0.725, 0.851, 0.922), vec3(0.424, 0.592, 0.769), (dark - 0.55) / 0.45) : vec3(0.725, 0.851, 0.922), min(1.0, dark * 1.8));
  wet = mix(wet, thin, smoothstep(0.35, 0.95, k) * 0.85);

  // The page comes up from the middle along the arms of the swirl.
  float arms = sin(atan(d.y, d.x) * 3.0 + r * 0.011 - p * 17.0);
  float front = (far * 1.5) * pow(u, 1.25) * 1.25 * (1.0 + 0.24 * arms) - 60.0;
  float bristle = 16.0 * sin(r * 0.33) + 10.0 * sin(r * 0.71);
  float shown = 1.0 - smoothstep(front - 70.0, front + 30.0, r + bristle * u);
  ink = vec4(mix(wet, dry, shown), 1.0);
}`;

function prepare(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, "at");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const place = (name: string) => gl.getUniformLocation(program, name);
  const textures = [gl.createTexture(), gl.createTexture()];
  gl.uniform1i(place("logo"), 0);
  gl.uniform1i(place("page"), 1);
  const spots = { size: place("size"), middle: place("middle"), ratio: place("ratio"), box: place("box"), p: place("p") };
  return {
    gl,
    spots,
    load(slot: 0 | 1, picture: HTMLCanvasElement) {
      gl.activeTexture(gl.TEXTURE0 + slot);
      gl.bindTexture(gl.TEXTURE_2D, textures[slot]!);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    },
  };
}

/** A white sheet to draw on, measured in the pixels of the page. */
function sheet(w: number, h: number, ratio: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w * ratio));
  canvas.height = Math.max(1, Math.round(h * ratio));
  const g = canvas.getContext("2d")!;
  g.scale(ratio, ratio);
  g.fillStyle = "#fff";
  g.fillRect(0, 0, w, h);
  return { canvas, g };
}

export function PaintOpening() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const mark = useRef<HTMLImageElement>(null);
  const brush = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!document.documentElement.classList.contains("opening-as-paint")) return;
    const paint = canvas.current && prepare(canvas.current);
    let over = false;
    let done = 0;
    let w = 0;
    let h = 0;

    let ratio = 1;
    let middle = { x: 0, y: 0 };
    let round = 0; // counts the pictures taken, so a late one never replaces a newer one

    const draw = () => {
      if (!paint) return;
      paint.gl.uniform1f(paint.spots.p, done);
      paint.gl.drawArrays(paint.gl.TRIANGLES, 0, 3);
    };

    /** Takes a picture of the logo and of the page behind it. */
    const lay = async () => {
      const img = mark.current;
      if (!canvas.current || !img || !paint) return;
      const mine = ++round;
      w = window.innerWidth;
      h = window.innerHeight;
      ratio = Math.min(w < 640 ? 2 : 1.75, window.devicePixelRatio || 1);
      canvas.current.width = Math.round(w * ratio);
      canvas.current.height = Math.round(h * ratio);
      const at = img.getBoundingClientRect();
      middle = { x: at.left + at.width / 2, y: at.top + at.height / 2 };
      steer();
      const box = Math.max(at.width, at.height) * 1.12;
      const { gl, spots } = paint;
      gl.viewport(0, 0, canvas.current.width, canvas.current.height);
      gl.uniform2f(spots.size, w, h);
      gl.uniform2f(spots.middle, middle.x, middle.y);
      gl.uniform1f(spots.ratio, ratio);
      gl.uniform1f(spots.box, box);

      const blank = sheet(w, h, ratio);
      paint.load(1, blank.canvas);
      await img.decode().catch(() => {});
      if (over || mine !== round) return;
      const art = sheet(box, box, ratio);
      art.g.drawImage(img, (box - at.width) / 2, (box - at.height) / 2, at.width, at.height);
      paint.load(0, art.canvas);
      draw();

      const [layers] = await Promise.all([skylineLayers().catch(() => []), document.fonts.ready]);
      if (over || mine !== round) return;
      const { g } = blank;
      const top = document.querySelector<HTMLImageElement>("header .site-logo");
      const small = top?.getBoundingClientRect();
      if (top?.complete && small?.width) g.drawImage(top, small.left, small.top, small.width, small.height);
      for (const { image, at } of layers) g.drawImage(image, at.left, at.top, at.width, at.height);
      g.fillStyle = "#0b1f3a";
      drawHeadline(g);
      paint.load(1, blank.canvas);
    };

    /** The brush goes round with the paint, further out each time, and leaves at the top right. */
    const steer = () => {
      if (!brush.current) return;
      const k = Math.min(1, done / 0.74);
      const angle = TURNS * 2 * Math.PI * k ** 1.15 - 0.6;
      const reach = Math.min(w * 0.4, h * 0.36) * k ** 1.3;
      const away = Math.max(0, (done - 0.74) / 0.2) ** 2;
      const x = middle.x + Math.cos(angle) * reach + away * w * 0.8;
      const y = middle.y + Math.sin(angle) * reach - away * h * 0.7;
      brush.current.style.transform = `translate(${x}px, ${y}px) rotate(${Math.cos(angle) * 9 * k}deg) scale(${w < 640 ? 0.85 : 1.15})`;
    };

    const stop = playOnScroll("paint", TIMING, {
      can: () => !!paint && !paint.gl.isContextLost(),
      lay: () => void lay(),
      draw: (now) => {
        done = now;
        draw();
        steer();
      },
    });
    return () => {
      over = true;
      stop?.();
    };
  }, []);

  return (
    <div className="opening-screen fixed inset-0 z-50 touch-none overflow-hidden text-navy select-none" aria-hidden="true">
      <div className="paint-sheet absolute inset-0 flex items-center justify-center bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element -- the swirl is made from this exact file */}
        <img ref={mark} src={logo.src} width={logo.width} height={logo.height} alt="" className="h-44 w-auto sm:h-[min(15rem,34svh)]" />
        <svg width="14" height="26" viewBox="0 0 14 26" fill="none" stroke="currentColor" strokeWidth="1.5" className="absolute bottom-20 sm:bottom-9">
          <path d="M7 0v24M1.5 18.5 7 24l5.5-5.5" />
        </svg>
      </div>
      <canvas ref={canvas} className="paint-canvas absolute inset-0 size-full" />
      {/* The tip of the bristles is at 0 0. */}
      <svg ref={brush} className="paint-brush" width="1" height="1" overflow="visible" stroke="#0b1f3a" strokeWidth="1.4" strokeLinejoin="round">
        <g className="paint-dip"><g transform="rotate(28)">
          <path d="M-5 -46Q-7.5 -70 -3 -128Q0 -134 3 -128Q7.5 -70 5 -46z" fill="#fff" />
          <path d="M-7 -28L-5.5 -48H5.5L7 -28z" fill="#1d4f91" />
          <path d="M-7 -28Q-11 -12 1 0Q10 -12 7 -28z" fill="#6c97c4" />
        </g></g>
      </svg>
    </div>
  );
}
