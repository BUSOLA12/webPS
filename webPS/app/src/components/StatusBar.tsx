import { useAppStore } from '@/stores/useAppStore';
import { COLORS } from '@/utils/constants';
import { ZoomIn, ZoomOut } from 'lucide-react';

interface StatusBarProps {
  mousePos: { x: number; y: number };
}

export default function StatusBar({ mousePos }: StatusBarProps) {
  const { getActiveDocument, activeTool, setZoom } = useAppStore();
  const doc = getActiveDocument();

  const getToolLabel = () => {
    const labels: Record<string, string> = {
      'move': 'Move Tool',
      'marquee-rect': 'Rectangular Marquee',
      'marquee-ellipse': 'Elliptical Marquee',
      'lasso': 'Lasso Tool',
      'magic-wand': 'Magic Wand',
      'crop': 'Crop Tool',
      'eyedropper': 'Eyedropper',
      'healing': 'Spot Healing Brush',
      'brush': 'Brush Tool',
      'clone-stamp': 'Clone Stamp',
      'history-brush': 'History Brush',
      'eraser': 'Eraser Tool',
      'gradient': 'Gradient Tool',
      'paint-bucket': 'Paint Bucket',
      'text': 'Text Tool',
      'pen': 'Pen Tool',
      'shape-rect': 'Shape Tool',
      'hand': 'Hand Tool',
      'zoom': 'Zoom Tool',
    };
    return labels[activeTool] || activeTool;
  };

  const handleZoomChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setZoom(Number(e.target.value));
  };

  return (
    <div
      className="flex items-center justify-between px-2 select-none shrink-0"
      style={{
        height: 24,
        backgroundColor: COLORS.obsidian,
        borderTop: `1px solid ${COLORS.iron}`,
      }}
    >
      {/* Left section */}
      <div className="flex items-center gap-3">
        {/* Zoom */}
        <div className="flex items-center gap-1">
          <button
            className="flex items-center justify-center transition-colors"
            style={{ width: 16, height: 16 }}
            onClick={() => {
              const currentDoc = useAppStore.getState().getActiveDocument();
              if (currentDoc) setZoom(Math.max(1, currentDoc.zoom - 10));
            }}
          >
            <ZoomOut size={12} color={COLORS.ash} />
          </button>
          <select
            value={doc?.zoom || 100}
            onChange={handleZoomChange}
            className="text-[11px] bg-transparent cursor-pointer"
            style={{
              color: COLORS.ash,
              fontFamily: 'Inter, sans-serif',
              border: 'none',
              outline: 'none',
              width: 55,
            }}
          >
            {[1, 3.125, 6.25, 12.5, 25, 33.33, 50, 66.67, 100, 150, 200, 300, 400, 600, 800, 1200, 1600, 2400, 3200].map(
              (z) => (
                <option key={z} value={z} style={{ backgroundColor: COLORS.charcoal }}>
                  {z}%
                </option>
              )
            )}
          </select>
          <button
            className="flex items-center justify-center"
            style={{ width: 16, height: 16 }}
            onClick={() => {
              const currentDoc = useAppStore.getState().getActiveDocument();
              if (currentDoc) setZoom(Math.min(3200, currentDoc.zoom + 10));
            }}
          >
            <ZoomIn size={12} color={COLORS.ash} />
          </button>
        </div>

        {/* Tool name */}
        <span
          className="text-[11px]"
          style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}
        >
          {getToolLabel()}
        </span>
      </div>

      {/* Right section */}
      <div className="flex items-center gap-3">
        {/* Document size */}
        {doc && (
          <span
            className="text-[11px]"
            style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}
          >
            {doc.width} x {doc.height} px
          </span>
        )}

        {/* Mouse position */}
        {doc && (
          <span
            className="text-[11px] tabular-nums"
            style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif', width: 100, textAlign: 'right' }}
          >
            X: {Math.round(mousePos.x)} Y: {Math.round(mousePos.y)}
          </span>
        )}

        {!doc && (
          <span
            className="text-[11px]"
            style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}
          >
            Ready
          </span>
        )}
      </div>
    </div>
  );
}
