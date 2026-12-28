"use client";
/* eslint-disable @next/next/no-img-element -- previews are local files that Next cannot optimize */
import { useEffect, useId, useRef, useState } from "react";
import { buttons } from "./fields";

const TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_INPUT = 30 * 1024 * 1024;
const MAX_OUTPUT = 1.5 * 1024 * 1024;

type Shape = "person" | "event";
const shapes = {
  person: { ratio: 4 / 5, width: 1200, css: "4 / 5", name: "4:5" },
  event: { ratio: 16 / 9, width: 1920, css: "16 / 9", name: "16:9" },
};

const toBlob = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", quality));

/** Choose, crop and preview a picture. Nothing is uploaded until the form is saved. */
export function ImageField({
  label,
  hint,
  value,
  onChange,
  shape,
  error,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (url: string) => void;
  shape: Shape;
  error?: string;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<string | null>(null);
  const [problem, setProblem] = useState("");

  function choose(file: File | undefined) {
    if (input.current) input.current.value = "";
    if (!file) return;
    if (!TYPES.includes(file.type)) return setProblem("Choose a JPG, PNG or WebP image.");
    if (file.size > MAX_INPUT) return setProblem("That image is over 30 MB. Choose a smaller one.");
    setProblem("");
    setSource(URL.createObjectURL(file));
  }

  const close = () => {
    if (source) URL.revokeObjectURL(source);
    setSource(null);
  };

  return (
    <div>
      <p id={id} className="font-medium text-navy">
        {label}
        <span className="font-normal text-muted"> (optional)</span>
      </p>
      <p className="mt-0.5 text-sm text-muted">{hint && `${hint} `}JPG, PNG or WebP. You can crop it to {shapes[shape].name} next.</p>
      <div className="mt-3 flex flex-wrap items-end gap-4">
        {value ? (
          <img
            src={value}
            alt="Current picture"
            className={`${shape === "person" ? "w-32" : "w-64"} max-w-full bg-columbia object-cover`}
            style={{ aspectRatio: shapes[shape].css }}
          />
        ) : null}
        <div className="flex flex-wrap gap-3">
          <button type="button" className={buttons.plain} onClick={() => input.current?.click()} aria-describedby={id}>
            {value ? "Replace picture" : "Choose picture"}
          </button>
          {value && (
            <button type="button" className={buttons.plain} onClick={() => onChange("")}>
              Remove picture
            </button>
          )}
        </div>
      </div>
      <input ref={input} type="file" accept={TYPES.join(",")} className="hidden" onChange={(e) => choose(e.target.files?.[0])} data-testid="image-input" />
      {(problem || error) && <p role="alert" className="mt-2 text-sm font-medium text-danger">{problem || error}</p>}
      {source && (
        <Cropper
          key={source}
          source={source}
          shape={shape}
          onCancel={close}
          onDone={(url) => {
            onChange(url);
            close();
          }}
        />
      )}
    </div>
  );
}

function Cropper({ source, shape, onCancel, onDone }: { source: string; shape: Shape; onCancel: () => void; onDone: (url: string) => void }) {
  const { ratio, width: outWidth, css } = shapes[shape];
  const dialog = useRef<HTMLDialogElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  // The center of the crop, as a share of the picture from 0 to 1.
  const [center, setCenter] = useState({ x: 0.5, y: shape === "person" ? 0.42 : 0.5 });
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const last = useRef({ x: 0, y: 0 });

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  // Size of the crop, as a share of the picture.
  const imageRatio = size ? size.w / size.h : ratio;
  const cropW = (imageRatio > ratio ? ratio / imageRatio : 1) / zoom;
  const cropH = (imageRatio > ratio ? 1 : imageRatio / ratio) / zoom;
  const limit = (v: number, crop: number) => Math.min(1 - crop / 2, Math.max(crop / 2, v));
  const x = limit(center.x, cropW);
  const y = limit(center.y, cropH);

  const pan = (dx: number, dy: number) => setCenter({ x: limit(x + dx, cropW), y: limit(y + dy, cropH) });

  function drag(e: React.PointerEvent) {
    if (e.buttons !== 1 || !frame.current) return;
    const box = frame.current.getBoundingClientRect();
    // movementX is unreliable for touch in some browsers, so measure from the last position.
    const [dx, dy] = [e.clientX - last.current.x, e.clientY - last.current.y];
    last.current = { x: e.clientX, y: e.clientY };
    pan((-dx / box.width) * cropW, (-dy / box.height) * cropH);
  }

  async function finish() {
    if (!image.current || !size) return;
    setBusy(true);
    const canvas = document.createElement("canvas");
    const pixels = Math.min(outWidth, Math.max(320, Math.round(cropW * size.w)));
    canvas.width = pixels;
    canvas.height = Math.round(pixels / ratio);
    const g = canvas.getContext("2d");
    let blob: Blob | null = null;
    if (g) {
      g.fillStyle = "#fff"; // for see-through PNGs
      g.fillRect(0, 0, canvas.width, canvas.height);
      g.imageSmoothingQuality = "high";
      g.drawImage(image.current, (x - cropW / 2) * size.w, (y - cropH / 2) * size.h, cropW * size.w, cropH * size.h, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.88, 0.8, 0.7, 0.55]) {
        blob = await toBlob(canvas, quality);
        if (blob && blob.size <= MAX_OUTPUT) break;
      }
    }
    setBusy(false);
    if (!blob) return setProblem("This picture could not be cropped. Try another file.");
    onDone(URL.createObjectURL(blob));
  }

  return (
    <dialog
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      onKeyDown={(e) => {
        // Enter in the zoom slider would submit the form behind this dialog.
        if (e.key === "Enter" && e.target instanceof HTMLInputElement) e.preventDefault();
      }}
      aria-label="Crop picture"
      className="m-auto w-[min(34rem,calc(100%-1.5rem))] rounded-sm bg-white p-5 text-ink backdrop:bg-navy/70 sm:p-6"
    >
      <h2 className="text-xl font-medium text-navy">Crop picture</h2>
      <p className="mt-1 text-sm text-muted">Drag the picture to move it, or use the arrow keys.</p>
      <div
        ref={frame}
        tabIndex={0}
        role="group"
        aria-label="Crop area. Use the arrow keys to move the picture."
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          last.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={drag}
        onKeyDown={(e) => {
          const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
          if (!by) return;
          e.preventDefault();
          pan(by[0]! * 0.02, by[1]! * 0.02);
        }}
        className="relative mx-auto mt-4 max-h-[55dvh] cursor-move touch-none overflow-hidden bg-columbia select-none"
        style={{ aspectRatio: css, width: shape === "person" ? "min(100%, calc(55dvh * 0.8))" : "100%" }}
      >
        <img
          ref={image}
          src={source}
          alt=""
          draggable={false}
          onLoad={(e) => setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
          onError={() => setProblem("This picture could not be opened. Try another file.")}
          className="absolute max-w-none"
          style={{ width: `${100 / cropW}%`, height: `${100 / cropH}%`, left: `${(-(x - cropW / 2) / cropW) * 100}%`, top: `${(-(y - cropH / 2) / cropH) * 100}%` }}
        />
      </div>
      <label className="mt-4 flex items-center gap-3">
        <span className="font-medium text-navy">Zoom</span>
        <input type="range" min="1" max="4" step="0.01" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="h-11 flex-1 accent-navy" />
      </label>
      {problem && <p role="alert" className="mt-2 font-medium text-danger">{problem}</p>}
      <div className="mt-4 flex flex-wrap justify-end gap-3">
        <button type="button" className={buttons.plain} onClick={onCancel}>Cancel</button>
        <button type="button" className={buttons.main} onClick={finish} disabled={!size || busy}>
          Use picture
        </button>
      </div>
    </dialog>
  );
}
