import { useState } from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  MoreHorizontal,
  Search,
  Image,
  Type,
  Shapes,
  SlidersHorizontal,
  FolderOpen,
  Plus,
  Trash2,
  Copy,
} from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { COLORS, BLEND_MODES, BLEND_MODE_LABELS } from '@/utils/constants';
import type { Layer, BlendMode } from '@/types';

interface LayerRowProps {
  layer: Layer;
  isActive: boolean;
  depth?: number;
}

function LayerRow({ layer, isActive, depth = 0 }: LayerRowProps) {
  const {
    toggleLayerVisibility,
    toggleLayerLock,
    setActiveLayer,
    setLayerName,
    deleteLayer,
    duplicateLayer,
  } = useAppStore();

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(layer.name);
  const [showMenu, setShowMenu] = useState(false);

  const getLayerIcon = () => {
    const iconProps = { size: 12, color: COLORS.ash };
    switch (layer.type) {
      case 'text': return <Type {...iconProps} />;
      case 'shape': return <Shapes {...iconProps} />;
      case 'adjustment': return <SlidersHorizontal {...iconProps} />;
      case 'group': return <FolderOpen {...iconProps} />;
      default: return <Image {...iconProps} />;
    }
  };

  const handleDoubleClick = () => {
    setIsEditing(true);
    setEditName(layer.name);
  };

  const handleRename = () => {
    setLayerName(layer.id, editName);
    setIsEditing(false);
  };

  // Generate thumbnail
  const generateThumbnail = () => {
    if (!layer.canvas) return null;
    const thumbSize = 32;
    const canvas = document.createElement('canvas');
    canvas.width = thumbSize;
    canvas.height = thumbSize;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(
      layer.canvas,
      0, 0, layer.canvas.width, layer.canvas.height,
      0, 0, thumbSize, thumbSize
    );
    return canvas.toDataURL();
  };

  const thumbnailData = layer.canvas ? generateThumbnail() : null;

  return (
    <div
      className="relative flex flex-col"
      style={{
        paddingLeft: depth * 16,
      }}
    >
      <div
        className="flex items-center gap-1 px-1 transition-colors cursor-pointer"
        style={{
          height: 48,
          backgroundColor: isActive ? COLORS.graphite : 'transparent',
          borderLeft: isActive ? `2px solid ${COLORS.warmGold}` : '2px solid transparent',
        }}
        onClick={() => setActiveLayer(layer.id)}
        onDoubleClick={handleDoubleClick}
        onContextMenu={(e) => {
          e.preventDefault();
          setShowMenu(!showMenu);
        }}
      >
        {/* Visibility */}
        <button
          className="flex items-center justify-center shrink-0"
          style={{ width: 20, height: 20 }}
          onClick={(e) => {
            e.stopPropagation();
            toggleLayerVisibility(layer.id);
          }}
        >
          {layer.visible ? (
            <Eye size={14} color={COLORS.mutedSilver} />
          ) : (
            <EyeOff size={14} color={COLORS.silver} />
          )}
        </button>

        {/* Lock */}
        <button
          className="flex items-center justify-center shrink-0"
          style={{ width: 20, height: 20 }}
          onClick={(e) => {
            e.stopPropagation();
            toggleLayerLock(layer.id);
          }}
        >
          {layer.locked ? (
            <Lock size={12} color={COLORS.mutedSilver} />
          ) : (
            <div style={{ width: 12, height: 12 }} />
          )}
        </button>

        {/* Thumbnail */}
        <div
          className="shrink-0 flex items-center justify-center"
          style={{
            width: 32,
            height: 32,
            backgroundColor: layer.type === 'adjustment' ? COLORS.graphite : COLORS.obsidian,
            border: `1px solid ${COLORS.iron}`,
            borderRadius: 2,
            overflow: 'hidden',
          }}
        >
          {thumbnailData ? (
            <img src={thumbnailData} alt="" style={{ width: 30, height: 30, objectFit: 'cover' }} />
          ) : (
            <div className="flex items-center justify-center">
              {getLayerIcon()}
            </div>
          )}
        </div>

        {/* Name */}
        <div className="flex-1 min-w-0 ml-1">
          {isEditing ? (
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onBlur={handleRename}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleRename();
                if (e.key === 'Escape') setIsEditing(false);
              }}
              autoFocus
              className="w-full text-xs px-1"
              style={{
                height: 20,
                backgroundColor: COLORS.obsidian,
                border: `1px solid ${COLORS.warmGold}`,
                borderRadius: 3,
                color: COLORS.mutedSilver,
                fontFamily: 'Inter, sans-serif',
              }}
            />
          ) : (
            <span
              className="text-xs truncate block"
              style={{
                color: layer.type === 'adjustment' ? COLORS.warmGold : COLORS.mutedSilver,
                fontFamily: 'Inter, sans-serif',
                fontWeight: isActive ? 500 : 400,
              }}
            >
              {layer.name}
            </span>
          )}
        </div>

        {/* Opacity (on hover/active) */}
        {isActive && (
          <div className="flex items-center gap-1 shrink-0">
            <span className="text-[10px]" style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif', width: 24, textAlign: 'right' }}>
              {layer.opacity}%
            </span>
          </div>
        )}
      </div>

      {/* Context Menu */}
      {showMenu && (
        <div
          className="absolute right-2 z-50 py-1"
          style={{
            top: 40,
            backgroundColor: COLORS.charcoal,
            border: `1px solid ${COLORS.iron}`,
            borderRadius: 4,
            boxShadow: '0 4px 16px rgba(0,0,0,0.5)',
            minWidth: 160,
          }}
        >
          <MenuButton
            icon={<Copy size={12} />}
            label="Duplicate Layer"
            onClick={() => {
              duplicateLayer(layer.id);
              setShowMenu(false);
            }}
          />
          <MenuButton
            icon={<Trash2 size={12} />}
            label="Delete Layer"
            onClick={() => {
              deleteLayer(layer.id);
              setShowMenu(false);
            }}
          />
          <div style={{ height: 1, backgroundColor: COLORS.iron, margin: '4px 0' }} />
          <MenuButton
            icon={<Eye size={12} />}
            label={layer.visible ? 'Hide' : 'Show'}
            onClick={() => {
              toggleLayerVisibility(layer.id);
              setShowMenu(false);
            }}
          />
          <MenuButton
            icon={<Lock size={12} />}
            label={layer.locked ? 'Unlock' : 'Lock'}
            onClick={() => {
              toggleLayerLock(layer.id);
              setShowMenu(false);
            }}
          />
        </div>
      )}
    </div>
  );
}

function MenuButton({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      className="w-full flex items-center gap-2 px-3 py-1.5 text-xs transition-colors"
      style={{
        color: COLORS.mutedSilver,
        fontFamily: 'Inter, sans-serif',
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLElement).style.backgroundColor = COLORS.selectionBlue;
        (e.currentTarget as HTMLElement).style.color = COLORS.white;
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
        (e.currentTarget as HTMLElement).style.color = COLORS.mutedSilver;
      }}
      onClick={onClick}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

export default function LayersPanel() {
  const {
    getActiveDocument,
    addLayer,
    panels,
    setLayerOpacity,
    setLayerBlendMode,
  } = useAppStore();

  const doc = getActiveDocument();
  const [searchQuery, setSearchQuery] = useState('');

  if (!panels.layers.visible) return null;

  const activeLayer = doc?.layers.find((l) => l.id === doc.activeLayerId);

  const filteredLayers = doc?.layers.filter((l) =>
    l.name.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  return (
    <div
      className="flex flex-col shrink-0"
      style={{
        width: panels.layers.width,
        backgroundColor: COLORS.charcoal,
        borderLeft: `1px solid ${COLORS.iron}`,
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-2"
        style={{
          height: 36,
          borderBottom: `1px solid ${COLORS.iron}`,
        }}
      >
        <span
          className="text-[11px] font-medium uppercase tracking-[0.05em]"
          style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}
        >
          Layers
        </span>
        <div className="flex items-center gap-1">
          <button
            className="flex items-center justify-center transition-colors"
            style={{ width: 20, height: 20 }}
            onClick={() => addLayer(`Layer ${(doc?.layers.length || 0) + 1}`, 'pixel')}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.color = COLORS.warmGold;
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.color = COLORS.ash;
            }}
          >
            <Plus size={14} color={COLORS.ash} />
          </button>
          <button
            className="flex items-center justify-center"
            style={{ width: 20, height: 20 }}
          >
            <MoreHorizontal size={14} color={COLORS.ash} />
          </button>
        </div>
      </div>

      {/* Search */}
      <div
        className="flex items-center px-2 py-1"
        style={{ borderBottom: `1px solid ${COLORS.iron}` }}
      >
        <Search size={12} color={COLORS.ash} className="absolute ml-1.5" />
        <input
          type="text"
          placeholder="Filter layers"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full text-xs pl-5 pr-1"
          style={{
            height: 22,
            backgroundColor: COLORS.obsidian,
            border: `1px solid ${COLORS.iron}`,
            borderRadius: 3,
            color: COLORS.mutedSilver,
            fontFamily: 'Inter, sans-serif',
          }}
        />
      </div>

      {/* Layer Controls (for active layer) */}
      {activeLayer && (
        <div
          className="flex items-center gap-2 px-2 py-1"
          style={{ borderBottom: `1px solid ${COLORS.iron}` }}
        >
          <select
            value={activeLayer.blendMode}
            onChange={(e) => setLayerBlendMode(activeLayer.id, e.target.value as BlendMode)}
            className="text-[10px]"
            style={{
              height: 20,
              backgroundColor: COLORS.obsidian,
              border: `1px solid ${COLORS.iron}`,
              borderRadius: 3,
              color: COLORS.mutedSilver,
              fontFamily: 'Inter, sans-serif',
              flex: 1,
            }}
          >
            {BLEND_MODES.map((mode) => (
              <option key={mode} value={mode}>
                {BLEND_MODE_LABELS[mode]}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-1">
            <span className="text-[10px]" style={{ color: COLORS.ash }}>Op</span>
            <input
              type="number"
              value={activeLayer.opacity}
              min={0}
              max={100}
              onChange={(e) => setLayerOpacity(activeLayer.id, Number(e.target.value))}
              className="text-[10px] text-center"
              style={{
                width: 32,
                height: 18,
                backgroundColor: COLORS.obsidian,
                border: `1px solid ${COLORS.iron}`,
                borderRadius: 3,
                color: COLORS.mutedSilver,
                fontFamily: 'Inter, sans-serif',
              }}
            />
          </div>
        </div>
      )}

      {/* Layer List */}
      <div className="flex-1 overflow-y-auto">
        {!doc && (
          <div
            className="flex items-center justify-center p-4 text-center"
            style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif', fontSize: 12 }}
          >
            Create a new document or open an image to start editing
          </div>
        )}
        {doc && filteredLayers.length === 0 && (
          <div
            className="flex items-center justify-center p-4 text-center"
            style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif', fontSize: 12 }}
          >
            No layers match your search
          </div>
        )}
        {doc &&
          filteredLayers.map((layer) => (
            <LayerRow
              key={layer.id}
              layer={layer}
              isActive={layer.id === doc.activeLayerId}
            />
          ))}
      </div>
    </div>
  );
}
