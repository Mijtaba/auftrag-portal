"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";

export function SignaturePad() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [signature, setSignature] = useState("");
  const [drawing, setDrawing] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.floor(rect.width * ratio));
      canvas.height = Math.max(1, Math.floor(rect.height * ratio));
      const context = canvas.getContext("2d");
      context?.scale(ratio, ratio);
      if (context) {
        context.lineCap = "round";
        context.lineJoin = "round";
        context.lineWidth = 2;
        context.strokeStyle = "#17211b";
      }
    };

    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  function point(event: React.PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function start(event: React.PointerEvent<HTMLCanvasElement>) {
    const context = event.currentTarget.getContext("2d");
    if (!context) return;
    const current = point(event);
    event.currentTarget.setPointerCapture(event.pointerId);
    context.beginPath();
    context.moveTo(current.x, current.y);
    setDrawing(true);
  }

  function move(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing) return;
    const context = event.currentTarget.getContext("2d");
    if (!context) return;
    const current = point(event);
    context.lineTo(current.x, current.y);
    context.stroke();
  }

  function finish(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing) return;
    setDrawing(false);
    setSignature(event.currentTarget.toDataURL("image/png"));
  }

  function clear() {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (canvas && context) {
      context.clearRect(0, 0, canvas.width, canvas.height);
    }
    setSignature("");
  }

  return (
    <div>
      <div className="overflow-hidden rounded-2xl border border-black/10 bg-white">
        <canvas
          ref={canvasRef}
          className="h-44 w-full touch-none cursor-crosshair"
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={finish}
          onPointerCancel={finish}
          aria-label="Unterschriftsfeld"
        />
        <div className="flex items-center justify-between border-t border-black/5 px-4 py-3">
          <span className="text-xs text-black/40">
            Bitte mit Maus, Stift oder Finger unterschreiben
          </span>
          <button
            type="button"
            onClick={clear}
            className="inline-flex items-center gap-2 text-xs font-bold text-forest"
          >
            <RotateCcw className="size-3.5" />
            Löschen
          </button>
        </div>
      </div>
      <input type="hidden" name="signatureData" value={signature} />
    </div>
  );
}
