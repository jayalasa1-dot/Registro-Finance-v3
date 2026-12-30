"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Minus, Plus, RotateCcw, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const MIN_SCALE = 1;
const MAX_SCALE = 4;

export function VisorComprobante({
  imagenPath,
  titulo,
  onClose,
}: {
  imagenPath: string;
  titulo?: string;
  onClose: () => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const pinchRef = useRef<{ dist: number; scale: number } | null>(null);
  const lastTapRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    setCargando(true);
    setError(null);
    setUrl(null);
    setScale(1);
    setOffset({ x: 0, y: 0 });

    async function cargar() {
      try {
        if (/^https?:\/\//i.test(imagenPath)) {
          if (!cancelled) {
            setUrl(imagenPath);
            setCargando(false);
          }
          return;
        }
        const supabase = createClient();
        const { data, error: signError } = await supabase.storage
          .from("vouchers")
          .createSignedUrl(imagenPath, 300);
        if (signError || !data?.signedUrl) {
          throw new Error("No se pudo cargar el comprobante.");
        }
        if (!cancelled) {
          setUrl(data.signedUrl);
          setCargando(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "No se pudo abrir el comprobante.");
          setCargando(false);
        }
      }
    }

    void cargar();
    return () => {
      cancelled = true;
    };
  }, [imagenPath]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function clampScale(next: number) {
    return Math.min(MAX_SCALE, Math.max(MIN_SCALE, Number(next.toFixed(2))));
  }

  function cambiarZoom(delta: number) {
    setScale((prev) => {
      const next = clampScale(prev + delta);
      if (next === 1) setOffset({ x: 0, y: 0 });
      return next;
    });
  }

  function resetZoom() {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }

  function toggleDoubleTap() {
    setScale((prev) => {
      if (prev > 1.05) {
        setOffset({ x: 0, y: 0 });
        return 1;
      }
      return 2.2;
    });
  }

  function distancia(t1: React.Touch, t2: React.Touch) {
    return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
  }

  function onTouchStart(e: React.TouchEvent) {
    if (e.touches.length === 2) {
      pinchRef.current = {
        dist: distancia(e.touches[0], e.touches[1]),
        scale,
      };
      dragRef.current = null;
    } else if (e.touches.length === 1) {
      const now = Date.now();
      if (now - lastTapRef.current < 260) {
        toggleDoubleTap();
        lastTapRef.current = 0;
        return;
      }
      lastTapRef.current = now;
      if (scale > 1) {
        dragRef.current = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY,
          ox: offset.x,
          oy: offset.y,
        };
      }
    }
  }

  function onTouchMove(e: React.TouchEvent) {
    if (e.touches.length === 2 && pinchRef.current) {
      const ratio = distancia(e.touches[0], e.touches[1]) / (pinchRef.current.dist || 1);
      const next = clampScale(pinchRef.current.scale * ratio);
      setScale(next);
      if (next === 1) setOffset({ x: 0, y: 0 });
    } else if (e.touches.length === 1 && dragRef.current && scale > 1) {
      setOffset({
        x: dragRef.current.ox + (e.touches[0].clientX - dragRef.current.x),
        y: dragRef.current.oy + (e.touches[0].clientY - dragRef.current.y),
      });
    }
  }

  function onTouchEnd() {
    pinchRef.current = null;
    dragRef.current = null;
  }

  function onMouseDown(e: React.MouseEvent) {
    if (scale <= 1) return;
    e.preventDefault();
    dragRef.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
  }

  function onMouseMove(e: React.MouseEvent) {
    if (!dragRef.current || scale <= 1) return;
    setOffset({
      x: dragRef.current.ox + (e.clientX - dragRef.current.x),
      y: dragRef.current.oy + (e.clientY - dragRef.current.y),
    });
  }

  function onMouseUp() {
    dragRef.current = null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={titulo ? `Comprobante: ${titulo}` : "Comprobante"}
      className="fixed inset-0 z-[90] flex flex-col bg-[#111111]/92 backdrop-blur-sm"
    >
      <div className="flex items-center justify-between gap-3 border-b border-white/15 px-4 py-3 text-white">
        <p className="min-w-0 flex-1 truncate text-sm font-medium">{titulo || "Comprobante"}</p>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            aria-label="Alejar"
            onClick={() => cambiarZoom(-0.5)}
            disabled={scale <= MIN_SCALE || !url}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20 disabled:opacity-40"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="min-w-[3.2rem] text-center text-xs font-medium tabular-nums text-white/90">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            aria-label="Acercar"
            onClick={() => cambiarZoom(0.5)}
            disabled={scale >= MAX_SCALE || !url}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20 disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
          </button>
          {scale > 1 && (
            <button
              type="button"
              aria-label="Restablecer zoom"
              onClick={resetZoom}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            aria-label="Cerrar comprobante"
            onClick={onClose}
            className="ml-1 flex h-9 w-9 items-center justify-center rounded-full bg-[#00C2B5] text-[#111111] hover:opacity-90"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        className="relative flex flex-1 items-center justify-center overflow-hidden p-4 select-none"
        style={{ touchAction: "none" }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
      >
        {cargando && (
          <div className="flex flex-col items-center gap-2 text-white/80">
            <Loader2 className="h-6 w-6 animate-spin text-[#00C2B5]" />
            <p className="text-sm">Cargando comprobante…</p>
          </div>
        )}
        {error && !cargando && (
          <div className="max-w-sm rounded-2xl border border-white/20 bg-white/10 px-5 py-4 text-center text-sm text-white">
            {error}
          </div>
        )}
        {url && !cargando && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt={titulo ? `Comprobante de ${titulo}` : "Comprobante"}
            onDoubleClick={toggleDoubleTap}
            draggable={false}
            className="max-h-full max-w-full rounded-xl object-contain shadow-2xl transition-transform duration-100"
            style={{
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
              cursor: scale > 1 ? "grab" : "zoom-in",
            }}
          />
        )}
      </div>
    </div>
  );
}
