import { useState, useRef, useEffect } from 'react';
import {
  Move,
  SquareDashed,
  CircleDashed,
  Wand2,
  Wand,
  Crop,
  Pipette,
  Sparkles,
  Paintbrush,
  Copy,
  Undo2,
  Eraser,
  Blend,
  PaintBucket,
  Type,
  PenTool,
  Shapes,
  Hand,
  ZoomIn,
} from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { COLORS } from '@/utils/constants';
import type { ToolType } from '@/types';

interface ToolDef {
  id: ToolType;
  icon: React.ComponentType<{ size?: number; color?: string }>;
  label: string;
  shortcut?: string;
  group: number;
}

const TOOLS: ToolDef[] = [
  // Group 1: Selection
  { id: 'move', icon: Move, label: 'Move Tool', shortcut: 'V', group: 1 },
  { id: 'marquee-rect', icon: SquareDashed, label: 'Rectangular Marquee', shortcut: 'M', group: 1 },
  { id: 'marquee-ellipse', icon: CircleDashed, label: 'Elliptical Marquee', shortcut: 'M', group: 1 },
  { id: 'lasso', icon: Wand2, label: 'Lasso Tool', shortcut: 'L', group: 1 },
  { id: 'magic-wand', icon: Wand, label: 'Magic Wand', shortcut: 'W', group: 1 },

  // Group 2: Editing
  { id: 'crop', icon: Crop, label: 'Crop Tool', shortcut: 'C', group: 2 },
  { id: 'eyedropper', icon: Pipette, label: 'Eyedropper Tool', shortcut: 'I', group: 2 },
  { id: 'healing', icon: Sparkles, label: 'Spot Healing Brush', shortcut: 'J', group: 2 },

  // Group 3: Brush
  { id: 'brush', icon: Paintbrush, label: 'Brush Tool', shortcut: 'B', group: 3 },
  { id: 'clone-stamp', icon: Copy, label: 'Clone Stamp', shortcut: 'S', group: 3 },
  { id: 'history-brush', icon: Undo2, label: 'History Brush', shortcut: 'Y', group: 3 },
  { id: 'eraser', icon: Eraser, label: 'Eraser Tool', shortcut: 'E', group: 3 },
  { id: 'gradient', icon: Blend, label: 'Gradient Tool', shortcut: 'G', group: 3 },
  { id: 'paint-bucket', icon: PaintBucket, label: 'Paint Bucket', shortcut: 'G', group: 3 },

  // Group 4: Vector/Text
  { id: 'text', icon: Type, label: 'Text Tool', shortcut: 'T', group: 4 },
  { id: 'pen', icon: PenTool, label: 'Pen Tool', shortcut: 'P', group: 4 },
  { id: 'shape-rect', icon: Shapes, label: 'Shape Tool', shortcut: 'U', group: 4 },

  // Group 5: Navigation
  { id: 'hand', icon: Hand, label: 'Hand Tool', shortcut: 'H', group: 5 },
  { id: 'zoom', icon: ZoomIn, label: 'Zoom Tool', shortcut: 'Z', group: 5 },
];

const TOOL_GROUPS = [1, 2, 3, 4, 5];

export default function Toolbar() {
  const { activeTool, setActiveTool } = useAppStore();
  const [hoveredTool, setHoveredTool] = useState<string | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const tooltipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [showTooltip, setShowTooltip] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      const keyMap: Record<string, ToolType> = {
        'v': 'move',
        'b': 'brush',
        'e': 'eraser',
        'm': 'marquee-rect',
        't': 'text',
        'l': 'lasso',
        'w': 'magic-wand',
        'c': 'crop',
        'i': 'eyedropper',
        's': 'clone-stamp',
        'y': 'history-brush',
        'g': 'gradient',
        'p': 'pen',
        'u': 'shape-rect',
        'h': 'hand',
        'z': 'zoom',
      };

      const tool = keyMap[e.key.toLowerCase()];
      if (tool) {
        setActiveTool(tool);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setActiveTool]);

  const handleMouseEnter = (toolId: string, e: React.MouseEvent) => {
    setHoveredTool(toolId);
    setTooltipPos({ x: e.clientX, y: e.clientY });
    tooltipTimerRef.current = setTimeout(() => {
      setShowTooltip(true);
    }, 600);
  };

  const handleMouseLeave = () => {
    setHoveredTool(null);
    setShowTooltip(false);
    if (tooltipTimerRef.current) {
      clearTimeout(tooltipTimerRef.current);
    }
  };

  return (
    <div
      className="flex flex-col items-center py-1 overflow-y-auto shrink-0"
      style={{
        width: 52,
        backgroundColor: COLORS.charcoal,
        borderRight: `1px solid ${COLORS.iron}`,
      }}
    >
      {TOOL_GROUPS.map((groupNum, groupIdx) => (
        <div key={groupNum} className="flex flex-col items-center w-full">
          {groupIdx > 0 && (
            <div
              className="my-1"
              style={{ width: 32, height: 1, backgroundColor: COLORS.iron }}
            />
          )}
          {TOOLS.filter((t) => t.group === groupNum).map((tool) => {
            const isActive = activeTool === tool.id;
            const isHovered = hoveredTool === tool.id;
            const Icon = tool.icon;

            return (
              <button
                key={tool.id}
                className="flex items-center justify-center relative transition-all duration-150"
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 3,
                  backgroundColor: isActive ? COLORS.graphite : isHovered ? COLORS.graphite : 'transparent',
                  boxShadow: isActive ? `inset 0 0 0 1px ${COLORS.warmGold}40` : 'none',
                  transform: isActive ? 'scale(0.98)' : 'scale(1)',
                }}
                onClick={() => setActiveTool(tool.id)}
                onMouseEnter={(e) => handleMouseEnter(tool.id, e)}
                onMouseLeave={handleMouseLeave}
              >
                <span style={{ transition: 'color 0.2s cubic-bezier(0.16, 1, 0.3, 1)' }}>
                  <Icon
                    size={20}
                    color={isActive ? COLORS.warmGold : isHovered ? COLORS.mutedSilver : COLORS.ash}
                  />
                </span>
              </button>
            );
          })}
        </div>
      ))}

      {/* Tooltip */}
      {showTooltip && hoveredTool && (
        <div
          className="fixed z-[9999] pointer-events-none px-2 py-1 text-[11px]"
          style={{
            left: tooltipPos.x + 50,
            top: tooltipPos.y - 10,
            backgroundColor: COLORS.graphite,
            border: `1px solid ${COLORS.iron}`,
            borderRadius: 4,
            color: COLORS.mutedSilver,
            fontFamily: 'Inter, sans-serif',
            boxShadow: '0 4px 8px rgba(0,0,0,0.3)',
            animation: 'tooltipIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <span className="font-medium">
            {TOOLS.find((t) => t.id === hoveredTool)?.label}
          </span>
          {TOOLS.find((t) => t.id === hoveredTool)?.shortcut && (
            <span style={{ color: COLORS.ash, marginLeft: 8 }}>
              {TOOLS.find((t) => t.id === hoveredTool)?.shortcut}
            </span>
          )}
        </div>
      )}

      <style>{`
        @keyframes tooltipIn {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
