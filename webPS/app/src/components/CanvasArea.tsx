import { useRef, useEffect, useState, useCallback } from 'react';
import { useAppStore } from '@/stores/useAppStore';
import { COLORS, CANVAS_COMPOSITE_OPS } from '@/utils/constants';
import { getPixelColor } from '@/utils/canvas';
import { clamp, distance } from '@/utils/math';

interface CanvasAreaProps {
  onMouseMove?: (pos: { x: number; y: number }) => void;
}

export default function CanvasArea({ onMouseMove }: CanvasAreaProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animFrameRef = useRef<number>(0);
  const marchingAntsOffsetRef = useRef(0);
  const isDrawingRef = useRef(false);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);
  const isPanningRef = useRef(false);
  const panStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const brushPreviewRef = useRef<{ x: number; y: number; visible: boolean }>({ x: 0, y: 0, visible: false });

  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

  const {
    getActiveDocument,
    activeTool,
    toolOptions,
    foregroundColor,
    setZoom,
    setPan,
    setSelection,
    addHistoryState,
    moveLayer,
    setForegroundColor,
    shiftPressed,
    spacePressed,
  } = useAppStore();

  const doc = getActiveDocument();
  const zoom = doc?.zoom ?? 100;
  const pan = doc?.pan ?? { x: 0, y: 0 };

  // Measure container size
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setCanvasSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Main render loop
  useEffect(() => {
    const canvasEl = canvasRef.current;
    const overlay = overlayRef.current;
    if (!canvasEl || !overlay || canvasSize.width === 0) return;

    canvasEl.width = canvasSize.width;
    canvasEl.height = canvasSize.height;
    overlay.width = canvasSize.width;
    overlay.height = canvasSize.height;

    const ctx = canvasEl.getContext('2d')!;
    const overlayCtx = overlay.getContext('2d')!;

    function render() {
      animFrameRef.current = requestAnimationFrame(render);

      // Clear
      ctx.fillStyle = COLORS.obsidian;
      ctx.fillRect(0, 0, canvasEl!.width, canvasEl!.height);

      const activeDoc = useAppStore.getState().getActiveDocument();
      if (!activeDoc) return;

      const scale = activeDoc.zoom / 100;

      ctx.save();
      ctx.translate(activeDoc.pan.x, activeDoc.pan.y);
      ctx.scale(scale, scale);

      // Draw checkerboard if no layers
      if (activeDoc.layers.length === 0) {
        drawCheckerboard(ctx, activeDoc.width, activeDoc.height, scale);
      } else {
        // Draw document background
        ctx.fillStyle = activeDoc.backgroundColor;
        ctx.fillRect(0, 0, activeDoc.width, activeDoc.height);

        // Draw all visible layers (bottom to top)
        for (const layer of activeDoc.layers) {
          if (!layer.visible) continue;
          if (!layer.canvas) {
            // Text layer or adjustment layer rendering
            if (layer.type === 'text' && layer.textData) {
              ctx.save();
              ctx.globalAlpha = layer.opacity / 100;
              ctx.font = `${layer.textData.fontWeight} ${layer.textData.fontSize}px ${layer.textData.fontFamily}`;
              ctx.fillStyle = layer.textData.color;
              ctx.textAlign = layer.textData.alignment as CanvasTextAlign;
              ctx.fillText(layer.textData.content, layer.position.x, layer.position.y);
              ctx.restore();
            }
            continue;
          }

          ctx.save();
          ctx.globalAlpha = layer.opacity / 100;
          const compositeOp = CANVAS_COMPOSITE_OPS[layer.blendMode];
          if (compositeOp) ctx.globalCompositeOperation = compositeOp;
          ctx.drawImage(layer.canvas, layer.position.x, layer.position.y);
          ctx.restore();
        }

        // Draw selection marching ants
        if (activeDoc.selection?.bounds) {
          marchingAntsOffsetRef.current = (marchingAntsOffsetRef.current + 1) % 8;
          const sel = activeDoc.selection.bounds;
          overlayCtx.save();
          overlayCtx.translate(activeDoc.pan.x, activeDoc.pan.y);
          overlayCtx.scale(scale, scale);
          overlayCtx.strokeStyle = COLORS.selectionBlue;
          overlayCtx.lineWidth = 1 / scale;
          overlayCtx.setLineDash([4 / scale, 4 / scale]);
          overlayCtx.lineDashOffset = -marchingAntsOffsetRef.current / scale;

          if (activeDoc.selection.type === 'ellipse') {
            overlayCtx.beginPath();
            overlayCtx.ellipse(
              sel.x + sel.width / 2,
              sel.y + sel.height / 2,
              Math.abs(sel.width) / 2,
              Math.abs(sel.height) / 2,
              0, 0, Math.PI * 2
            );
            overlayCtx.stroke();
          } else {
            overlayCtx.strokeRect(sel.x, sel.y, sel.width, sel.height);
          }
          overlayCtx.restore();
        }
      }

      ctx.restore();

      // Draw brush cursor preview
      if (brushPreviewRef.current.visible && (activeTool === 'brush' || activeTool === 'eraser')) {
        const brushSize = (toolOptions[activeTool]?.size as number) || 25;
        const hardness = (toolOptions[activeTool]?.hardness as number) || 100;
        const scale = activeDoc.zoom / 100;
        const screenX = brushPreviewRef.current.x;
        const screenY = brushPreviewRef.current.y;
        const radius = (brushSize / 2) * scale;

        overlayCtx.save();
        overlayCtx.strokeStyle = 'rgba(255,255,255,0.8)';
        overlayCtx.lineWidth = 1;
        overlayCtx.setLineDash([]);
        overlayCtx.beginPath();
        overlayCtx.arc(screenX, screenY, Math.max(radius, 1), 0, Math.PI * 2);
        overlayCtx.stroke();

        if (hardness < 100 && radius > 2) {
          overlayCtx.strokeStyle = 'rgba(255,255,255,0.3)';
          overlayCtx.beginPath();
          overlayCtx.arc(screenX, screenY, Math.max(radius * (hardness / 100), 1), 0, Math.PI * 2);
          overlayCtx.stroke();
        }
        overlayCtx.restore();
      }
    }

    render();

    return () => {
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [canvasSize, activeTool, toolOptions, foregroundColor]);

  function drawCheckerboard(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    _scale: number
  ) {
    const size = 16;
    ctx.fillStyle = '#2A2A2A';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#333333';
    for (let y = 0; y < h; y += size) {
      for (let x = 0; x < w; x += size) {
        if ((Math.floor(x / size) + Math.floor(y / size)) % 2 === 1) {
          ctx.fillRect(x, y, size, size);
        }
      }
    }
  }

  // Convert screen coordinates to document coordinates
  const screenToDoc = useCallback(
    (screenX: number, screenY: number) => {
      const scale = zoom / 100;
      return {
        x: (screenX - pan.x) / scale,
        y: (screenY - pan.y) / scale,
      };
    },
    [zoom, pan]
  );

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!doc) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const docPos = screenToDoc(screenX, screenY);

    if (spacePressed || activeTool === 'hand') {
      isPanningRef.current = true;
      panStartRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
      return;
    }

    if (activeTool === 'move') {
      // Move layer logic
      isDrawingRef.current = true;
      lastPosRef.current = docPos;
      return;
    }

    if (activeTool === 'brush' || activeTool === 'eraser') {
      isDrawingRef.current = true;
      lastPosRef.current = docPos;
      drawBrushStroke(docPos, docPos, activeTool === 'eraser');
      return;
    }

    if (activeTool === 'marquee-rect') {
      isDrawingRef.current = true;
      lastPosRef.current = docPos;
      return;
    }

    if (activeTool === 'eyedropper') {
      const layer = doc.layers.find((l) => l.id === doc.activeLayerId);
      if (layer?.canvas) {
        const localX = docPos.x - layer.position.x;
        const localY = docPos.y - layer.position.y;
        if (localX >= 0 && localX < layer.canvas.width && localY >= 0 && localY < layer.canvas.height) {
          const ctx = layer.canvas.getContext('2d')!;
          const pixel = getPixelColor(ctx, localX, localY);
          const hex = `#${pixel.r.toString(16).padStart(2, '0')}${pixel.g.toString(16).padStart(2, '0')}${pixel.b.toString(16).padStart(2, '0')}`.toUpperCase();
          setForegroundColor(hex);
        }
      }
      return;
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!doc) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;
    const docPos = screenToDoc(screenX, screenY);

    onMouseMove?.(docPos);
    brushPreviewRef.current = { x: screenX, y: screenY, visible: activeTool === 'brush' || activeTool === 'eraser' };

    if (isPanningRef.current) {
      setPan({ x: e.clientX - panStartRef.current.x, y: e.clientY - panStartRef.current.y });
      return;
    }

    if (!isDrawingRef.current || !lastPosRef.current) return;

    if (activeTool === 'move') {
      const dx = docPos.x - lastPosRef.current.x;
      const dy = docPos.y - lastPosRef.current.y;
      if (doc.activeLayerId) {
        moveLayer(doc.activeLayerId, dx, dy);
      }
      lastPosRef.current = docPos;
      return;
    }

    if (activeTool === 'brush' || activeTool === 'eraser') {
      drawBrushStroke(lastPosRef.current, docPos, activeTool === 'eraser');
      lastPosRef.current = docPos;
      return;
    }

    if (activeTool === 'marquee-rect' && lastPosRef.current) {
      const x = Math.min(lastPosRef.current.x, docPos.x);
      const y = Math.min(lastPosRef.current.y, docPos.y);
      const w = Math.abs(docPos.x - lastPosRef.current.x);
      const h = Math.abs(docPos.y - lastPosRef.current.y);

      if (shiftPressed) {
        const size = Math.max(w, h);
        setSelection({
          type: 'rect',
          bounds: { x: lastPosRef.current.x < docPos.x ? x : lastPosRef.current.x - size, y: lastPosRef.current.y < docPos.y ? y : lastPosRef.current.y - size, width: size, height: size },
          path: null,
          pixels: null,
          feather: 0,
          antiAlias: true,
          inverted: false,
        });
      } else {
        setSelection({
          type: 'rect',
          bounds: { x, y, width: w, height: h },
          path: null,
          pixels: null,
          feather: 0,
          antiAlias: true,
          inverted: false,
        });
      }
    }
  };

  const handleMouseUp = () => {
    if (isDrawingRef.current && (activeTool === 'brush' || activeTool === 'eraser')) {
      addHistoryState(activeTool === 'eraser' ? 'Erase' : 'Brush Stroke');
    }
    isDrawingRef.current = false;
    isPanningRef.current = false;
    lastPosRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (!doc) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;

    if (e.ctrlKey || e.metaKey) {
      // Zoom
      const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
      const newZoom = clamp(doc.zoom * zoomFactor, 1, 3200);
      const scale = newZoom / doc.zoom;
      const newPanX = screenX - (screenX - doc.pan.x) * scale;
      const newPanY = screenY - (screenY - doc.pan.y) * scale;
      setZoom(newZoom);
      setPan({ x: newPanX, y: newPanY });
    } else {
      // Pan
      setPan({
        x: doc.pan.x - e.deltaX,
        y: doc.pan.y - e.deltaY,
      });
    }
  };

  const handleDoubleClick = () => {
    if (activeTool === 'hand') {
      setZoom(100);
      setPan({ x: 0, y: 0 });
    }
  };

  function drawBrushStroke(from: { x: number; y: number }, to: { x: number; y: number }, isEraser: boolean) {
    const doc = useAppStore.getState().getActiveDocument();
    if (!doc?.activeLayerId) return;

    const layer = doc.layers.find((l) => l.id === doc.activeLayerId);
    if (!layer?.canvas || layer.locked) return;

    const ctx = layer.canvas.getContext('2d')!;
    const toolOpts = useAppStore.getState().toolOptions;
    const brushSize = (toolOpts[useAppStore.getState().activeTool]?.size as number) || 25;
    const hardness = (toolOpts[useAppStore.getState().activeTool]?.hardness as number) || 100;
    const opacity = (toolOpts[useAppStore.getState().activeTool]?.opacity as number) || 100;
    const fgColor = useAppStore.getState().foregroundColor;

    const localFromX = from.x - layer.position.x;
    const localFromY = from.y - layer.position.y;
    const localToX = to.x - layer.position.x;
    const localToY = to.y - layer.position.y;

    const dist = distance(localFromX, localFromY, localToX, localToY);
    const steps = Math.max(1, Math.floor(dist / Math.max(brushSize * 0.3, 2)));

    ctx.save();

    if (isEraser) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = opacity / 100;
    } else {
      ctx.globalAlpha = opacity / 100;
      ctx.fillStyle = fgColor;
    }

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = localFromX + (localToX - localFromX) * t;
      const y = localFromY + (localToY - localFromY) * t;

      if (hardness >= 100) {
        ctx.beginPath();
        ctx.arc(x, y, brushSize / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, brushSize / 2);
        const alpha = Math.round((opacity / 100) * 255).toString(16).padStart(2, '0');
        const colorWithAlpha = isEraser ? '#000000' : fgColor;
        const innerRadius = (brushSize / 2) * (hardness / 100) / (brushSize / 2);
        gradient.addColorStop(0, colorWithAlpha + alpha);
        gradient.addColorStop(Math.max(0.01, innerRadius), colorWithAlpha + alpha);
        gradient.addColorStop(1, colorWithAlpha + '00');
        ctx.fillStyle = gradient;
        ctx.fillRect(x - brushSize / 2, y - brushSize / 2, brushSize, brushSize);
        if (!isEraser) ctx.fillStyle = fgColor;
      }
    }

    ctx.restore();
  }

  // Handle drag and drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (files.length > 0 && files[0].type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          useAppStore.getState().openDocument(img, files[0].name);
        };
        img.src = ev.target?.result as string;
      };
      reader.readAsDataURL(files[0]);
    }
  };

  // Cursor style based on active tool
  const getCursor = () => {
    if (spacePressed || activeTool === 'hand') return isPanningRef.current ? 'grabbing' : 'grab';
    if (activeTool === 'move') return 'move';
    if (activeTool === 'brush' || activeTool === 'eraser') return 'crosshair';
    if (activeTool === 'text') return 'text';
    if (activeTool === 'marquee-rect' || activeTool === 'marquee-ellipse') return 'crosshair';
    if (activeTool === 'eyedropper') return 'crosshair';
    if (activeTool === 'zoom') return 'zoom-in';
    return 'default';
  };

  return (
    <div
      ref={containerRef}
      className="flex-1 relative overflow-hidden"
      style={{ backgroundColor: COLORS.obsidian, cursor: getCursor() }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
      onDoubleClick={handleDoubleClick}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0"
        style={{ width: canvasSize.width, height: canvasSize.height }}
      />
      <canvas
        ref={overlayRef}
        className="absolute inset-0 pointer-events-none"
        style={{ width: canvasSize.width, height: canvasSize.height }}
      />

      {/* Empty state message */}
      {!doc && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <div
            className="text-center"
            style={{
              backgroundImage: `
                linear-gradient(45deg, #2A2A2A 25%, transparent 25%),
                linear-gradient(-45deg, #2A2A2A 25%, transparent 25%),
                linear-gradient(45deg, transparent 75%, #2A2A2A 75%),
                linear-gradient(-45deg, transparent 75%, #2A2A2A 75%)
              `,
              backgroundSize: '16px 16px',
              backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
              backgroundColor: '#333333',
              width: 200,
              height: 200,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 4,
            }}
          >
            <div className="text-center" style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif', fontSize: 12 }}>
              <p className="font-medium mb-1" style={{ color: COLORS.mutedSilver }}>No Document Open</p>
              <p>File &gt; New or Open to start</p>
              <p className="mt-1">or drag an image here</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
