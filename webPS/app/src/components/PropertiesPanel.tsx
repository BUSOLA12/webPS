import { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { COLORS, BLEND_MODES, BLEND_MODE_LABELS } from '@/utils/constants';
import type { BlendMode } from '@/types';
import ColorPicker from './ColorPicker';

interface PanelSectionProps {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

function PanelSection({ title, children, defaultOpen = true }: PanelSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div style={{ borderBottom: `1px solid ${COLORS.iron}` }}>
      <button
        className="w-full flex items-center justify-between px-2 transition-colors"
        style={{
          height: 28,
          backgroundColor: COLORS.charcoal,
        }}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span
          className="text-xs font-medium"
          style={{ color: COLORS.mutedSilver, fontFamily: 'Inter, sans-serif' }}
        >
          {title}
        </span>
        {isOpen ? (
          <ChevronDown size={12} color={COLORS.ash} />
        ) : (
          <ChevronRight size={12} color={COLORS.ash} />
        )}
      </button>
      <div
        className="overflow-hidden transition-all"
        style={{
          maxHeight: isOpen ? 800 : 0,
          opacity: isOpen ? 1 : 0,
          transition: 'max-height 0.25s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.15s 0.05s',
        }}
      >
        <div className="p-2">{children}</div>
      </div>
    </div>
  );
}

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

function SliderControl({ label, value, min, max, onChange }: SliderProps) {
  return (
    <div className="flex flex-col gap-1 mb-2">
      <div className="flex items-center justify-between">
        <span
          className="text-[11px]"
          style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}
        >
          {label}
        </span>
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          onChange={(e) => onChange(Number(e.target.value))}
          className="text-[11px] text-right px-1"
          style={{
            width: 44,
            height: 20,
            backgroundColor: COLORS.obsidian,
            border: `1px solid ${COLORS.iron}`,
            borderRadius: 3,
            color: COLORS.mutedSilver,
            fontFamily: 'Inter, sans-serif',
          }}
        />
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1 appearance-none rounded"
        style={{
          background: `linear-gradient(to right, ${COLORS.warmGold} ${((value - min) / (max - min)) * 100}%, ${COLORS.iron} ${((value - min) / (max - min)) * 100}%)`,
          accentColor: COLORS.warmGold,
        }}
      />
    </div>
  );
}

export default function PropertiesPanel() {
  const {
    getActiveDocument,
    activeTool,
    toolOptions,
    updateToolOption,
    foregroundColor,
    backgroundColor,
    setForegroundColor,
    setBackgroundColor,
    panels,
  } = useAppStore();

  const doc = getActiveDocument();
  const [showFgPicker, setShowFgPicker] = useState(false);
  const [showBgPicker, setShowBgPicker] = useState(false);

  if (!panels.properties.visible) return null;

  const currentToolOpts = toolOptions[activeTool] || {};

  const getActiveLayer = () => {
    if (!doc?.activeLayerId) return null;
    return doc.layers.find((l) => l.id === doc.activeLayerId) || null;
  };

  const activeLayer = getActiveLayer();

  return (
    <div
      className="flex flex-col overflow-y-auto shrink-0"
      style={{
        width: panels.properties.width,
        backgroundColor: COLORS.charcoal,
        borderLeft: `1px solid ${COLORS.iron}`,
      }}
    >
      {/* Header */}
      <div
        className="flex items-center px-2"
        style={{
          height: 28,
          borderBottom: `1px solid ${COLORS.iron}`,
        }}
      >
        <span
          className="text-[11px] font-medium uppercase tracking-[0.05em]"
          style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}
        >
          Properties
        </span>
      </div>

      {/* Color Swatches */}
      <div
        className="flex items-center gap-3 px-3 py-2"
        style={{ borderBottom: `1px solid ${COLORS.iron}` }}
      >
        <div className="relative">
          <div className="flex">
            <button
              className="relative transition-transform active:scale-95"
              style={{
                width: 28,
                height: 28,
                backgroundColor: foregroundColor,
                border: `1px solid ${COLORS.iron}`,
                borderRadius: 2,
                zIndex: 2,
              }}
              onClick={() => {
                setShowFgPicker(!showFgPicker);
                setShowBgPicker(false);
              }}
            />
            <button
              className="relative -ml-1.5 transition-transform active:scale-95"
              style={{
                width: 28,
                height: 28,
                backgroundColor: backgroundColor,
                border: `1px solid ${COLORS.iron}`,
                borderRadius: 2,
                zIndex: 1,
              }}
              onClick={() => {
                setShowBgPicker(!showBgPicker);
                setShowFgPicker(false);
              }}
            />
          </div>
          {(showFgPicker || showBgPicker) && (
            <div className="absolute top-full left-0 mt-1 z-50">
              <ColorPicker
                color={showFgPicker ? foregroundColor : backgroundColor}
                onChange={(color) => {
                  if (showFgPicker) setForegroundColor(color);
                  else setBackgroundColor(color);
                }}
                onClose={() => {
                  setShowFgPicker(false);
                  setShowBgPicker(false);
                }}
              />
            </div>
          )}
        </div>
        <div className="flex flex-col">
          <span className="text-[10px]" style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}>
            {foregroundColor}
          </span>
          <span className="text-[10px]" style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}>
            {backgroundColor}
          </span>
        </div>
      </div>

      {/* Layer Properties */}
      {activeLayer && (
        <PanelSection title="Layer">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px]" style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}>
                Opacity
              </span>
              <input
                type="number"
                value={activeLayer.opacity}
                min={0}
                max={100}
                onChange={(e) =>
                  useAppStore.getState().setLayerOpacity(activeLayer.id, Number(e.target.value))
                }
                className="text-[11px] text-right px-1"
                style={{
                  width: 44,
                  height: 20,
                  backgroundColor: COLORS.obsidian,
                  border: `1px solid ${COLORS.iron}`,
                  borderRadius: 3,
                  color: COLORS.mutedSilver,
                  fontFamily: 'Inter, sans-serif',
                }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={activeLayer.opacity}
              onChange={(e) =>
                useAppStore.getState().setLayerOpacity(activeLayer.id, Number(e.target.value))
              }
              className="w-full h-1 appearance-none rounded"
              style={{
                background: `linear-gradient(to right, ${COLORS.warmGold} ${activeLayer.opacity}%, ${COLORS.iron} ${activeLayer.opacity}%)`,
              }}
            />
            <div className="flex items-center justify-between mt-1">
              <span className="text-[11px]" style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}>
                Blend Mode
              </span>
              <select
                value={activeLayer.blendMode}
                onChange={(e) =>
                  useAppStore.getState().setLayerBlendMode(activeLayer.id, e.target.value as BlendMode)
                }
                className="text-[11px] px-1"
                style={{
                  height: 22,
                  backgroundColor: COLORS.obsidian,
                  border: `1px solid ${COLORS.iron}`,
                  borderRadius: 3,
                  color: COLORS.mutedSilver,
                  fontFamily: 'Inter, sans-serif',
                  width: 120,
                }}
              >
                {BLEND_MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {BLEND_MODE_LABELS[mode]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </PanelSection>
      )}

      {/* Brush Controls */}
      {(activeTool === 'brush' || activeTool === 'eraser' || activeTool === 'clone-stamp' || activeTool === 'healing') && (
        <PanelSection title="Brush">
          <SliderControl
            label="Size"
            value={(currentToolOpts.size as number) || 25}
            min={1}
            max={5000}
            onChange={(v) => updateToolOption(activeTool, 'size', v)}
          />
          <SliderControl
            label="Hardness"
            value={(currentToolOpts.hardness as number) || 100}
            min={0}
            max={100}
            onChange={(v) => updateToolOption(activeTool, 'hardness', v)}
          />
          <SliderControl
            label="Opacity"
            value={(currentToolOpts.opacity as number) || 100}
            min={1}
            max={100}
            onChange={(v) => updateToolOption(activeTool, 'opacity', v)}
          />
          {activeTool === 'brush' && (
            <>
              <SliderControl
                label="Flow"
                value={(currentToolOpts.flow as number) || 100}
                min={1}
                max={100}
                onChange={(v) => updateToolOption(activeTool, 'flow', v)}
              />
              <SliderControl
                label="Smoothing"
                value={(currentToolOpts.smoothing as number) || 10}
                min={0}
                max={100}
                onChange={(v) => updateToolOption(activeTool, 'smoothing', v)}
              />
              <div className="flex items-center justify-between mt-1">
                <span className="text-[11px]" style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}>
                  Mode
                </span>
                <select
                  value={(currentToolOpts.blendMode as string) || 'normal'}
                  onChange={(e) => updateToolOption(activeTool, 'blendMode', e.target.value)}
                  className="text-[11px] px-1"
                  style={{
                    height: 22,
                    backgroundColor: COLORS.obsidian,
                    border: `1px solid ${COLORS.iron}`,
                    borderRadius: 3,
                    color: COLORS.mutedSilver,
                    fontFamily: 'Inter, sans-serif',
                    width: 120,
                  }}
                >
                  {BLEND_MODES.map((mode) => (
                    <option key={mode} value={mode}>
                      {BLEND_MODE_LABELS[mode]}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}
        </PanelSection>
      )}

      {/* Marquee Controls */}
      {(activeTool === 'marquee-rect' || activeTool === 'marquee-ellipse') && (
        <PanelSection title="Selection">
          <SliderControl
            label="Feather"
            value={(currentToolOpts.feather as number) || 0}
            min={0}
            max={250}
            onChange={(v) => updateToolOption(activeTool, 'feather', v)}
          />
          <div className="flex items-center gap-2 mb-2">
            <input
              type="checkbox"
              checked={(currentToolOpts.antiAlias as boolean) ?? true}
              onChange={(e) => updateToolOption(activeTool, 'antiAlias', e.target.checked)}
              className="accent-amber-500"
            />
            <span className="text-[11px]" style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}>
              Anti-alias
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[11px]" style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}>
              Style
            </span>
            <select
              value={(currentToolOpts.style as string) || 'normal'}
              onChange={(e) => updateToolOption(activeTool, 'style', e.target.value)}
              className="text-[11px] px-1"
              style={{
                height: 22,
                backgroundColor: COLORS.obsidian,
                border: `1px solid ${COLORS.iron}`,
                borderRadius: 3,
                color: COLORS.mutedSilver,
                fontFamily: 'Inter, sans-serif',
                width: 120,
              }}
            >
              <option value="normal">Normal</option>
              <option value="fixed-ratio">Fixed Ratio</option>
              <option value="fixed-size">Fixed Size</option>
            </select>
          </div>
        </PanelSection>
      )}

      {/* Text Controls */}
      {activeTool === 'text' && (
        <PanelSection title="Character">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px]" style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}>
                Font
              </span>
              <select
                value={(currentToolOpts.fontFamily as string) || 'Inter'}
                onChange={(e) => updateToolOption(activeTool, 'fontFamily', e.target.value)}
                className="text-[11px] px-1"
                style={{
                  height: 22,
                  backgroundColor: COLORS.obsidian,
                  border: `1px solid ${COLORS.iron}`,
                  borderRadius: 3,
                  color: COLORS.mutedSilver,
                  fontFamily: 'Inter, sans-serif',
                  width: 120,
                }}
              >
                <option>Inter</option>
                <option>Arial</option>
                <option>Helvetica</option>
                <option>Times New Roman</option>
                <option>Georgia</option>
                <option>Verdana</option>
                <option>Courier New</option>
              </select>
            </div>
            <SliderControl
              label="Size"
              value={(currentToolOpts.fontSize as number) || 24}
              min={6}
              max={200}
              onChange={(v) => updateToolOption(activeTool, 'fontSize', v)}
            />
            <div className="flex items-center justify-between">
              <span className="text-[11px]" style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}>
                Color
              </span>
              <div className="flex items-center gap-1">
                <div
                  className="w-5 h-5 rounded border"
                  style={{
                    backgroundColor: foregroundColor,
                    borderColor: COLORS.iron,
                  }}
                />
                <span className="text-[10px]" style={{ color: COLORS.ash }}>
                  {foregroundColor}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1 mt-1">
              {(['left', 'center', 'right', 'justify'] as const).map((align) => (
                <button
                  key={align}
                  className="flex-1 h-6 text-[10px] transition-colors"
                  style={{
                    backgroundColor:
                      (currentToolOpts.alignment as string) === align
                        ? COLORS.graphite
                        : COLORS.obsidian,
                    border: `1px solid ${COLORS.iron}`,
                    borderRadius: 3,
                    color:
                      (currentToolOpts.alignment as string) === align
                        ? COLORS.warmGold
                        : COLORS.ash,
                    fontFamily: 'Inter, sans-serif',
                  }}
                  onClick={() => updateToolOption(activeTool, 'alignment', align)}
                >
                  {align.charAt(0).toUpperCase() + align.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </PanelSection>
      )}

      {/* Shape Controls */}
      {activeTool.startsWith('shape-') && (
        <PanelSection title="Shape">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px]" style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}>
                Fill
              </span>
              <div
                className="w-5 h-5 rounded border"
                style={{
                  backgroundColor: (currentToolOpts.fill as string) || 'transparent',
                  borderColor: COLORS.iron,
                }}
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[11px]" style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}>
                Stroke
              </span>
              <div className="flex items-center gap-2">
                <div
                  className="w-5 h-5 rounded border"
                  style={{
                    backgroundColor: (currentToolOpts.stroke as string) || 'transparent',
                    borderColor: COLORS.iron,
                  }}
                />
                <input
                  type="number"
                  value={(currentToolOpts.strokeWidth as number) || 1}
                  min={0}
                  max={100}
                  onChange={(e) => updateToolOption(activeTool, 'strokeWidth', Number(e.target.value))}
                  className="text-[11px] text-right px-1"
                  style={{
                    width: 40,
                    height: 20,
                    backgroundColor: COLORS.obsidian,
                    border: `1px solid ${COLORS.iron}`,
                    borderRadius: 3,
                    color: COLORS.mutedSilver,
                    fontFamily: 'Inter, sans-serif',
                  }}
                />
              </div>
            </div>
          </div>
        </PanelSection>
      )}

      {/* Adjustment Layer Controls */}
      {activeLayer?.type === 'adjustment' && activeLayer.adjustmentData && (
        <PanelSection title={activeLayer.adjustmentData.type}>
          <div className="flex flex-col gap-2">
            {activeLayer.adjustmentData.type === 'brightness-contrast' && (
              <>
                <SliderControl
                  label="Brightness"
                  value={(activeLayer.adjustmentData.params.brightness as number) || 0}
                  min={-150}
                  max={150}
                  onChange={(v) => {
                    const layer = { ...activeLayer };
                    if (layer.adjustmentData) {
                      layer.adjustmentData.params.brightness = v;
                      useAppStore.setState((state) => ({
                        documents: state.documents.map((d) =>
                          d.id === doc?.id
                            ? {
                                ...d,
                                layers: d.layers.map((l) =>
                                  l.id === activeLayer.id ? layer : l
                                ),
                              }
                            : d
                        ),
                      }));
                    }
                  }}
                />
                <SliderControl
                  label="Contrast"
                  value={(activeLayer.adjustmentData.params.contrast as number) || 0}
                  min={-100}
                  max={100}
                  onChange={(v) => {
                    const layer = { ...activeLayer };
                    if (layer.adjustmentData) {
                      layer.adjustmentData.params.contrast = v;
                      useAppStore.setState((state) => ({
                        documents: state.documents.map((d) =>
                          d.id === doc?.id
                            ? {
                                ...d,
                                layers: d.layers.map((l) =>
                                  l.id === activeLayer.id ? layer : l
                                ),
                              }
                            : d
                        ),
                      }));
                    }
                  }}
                />
              </>
            )}
            {activeLayer.adjustmentData.type === 'hue-saturation' && (
              <>
                <SliderControl
                  label="Hue"
                  value={(activeLayer.adjustmentData.params.hue as number) || 0}
                  min={-180}
                  max={180}
                  onChange={(v) => {
                    const layer = { ...activeLayer };
                    if (layer.adjustmentData) {
                      layer.adjustmentData.params.hue = v;
                      useAppStore.setState((state) => ({
                        documents: state.documents.map((d) =>
                          d.id === doc?.id
                            ? {
                                ...d,
                                layers: d.layers.map((l) =>
                                  l.id === activeLayer.id ? layer : l
                                ),
                              }
                            : d
                        ),
                      }));
                    }
                  }}
                />
                <SliderControl
                  label="Saturation"
                  value={(activeLayer.adjustmentData.params.saturation as number) || 0}
                  min={-100}
                  max={100}
                  onChange={(v) => {
                    const layer = { ...activeLayer };
                    if (layer.adjustmentData) {
                      layer.adjustmentData.params.saturation = v;
                      useAppStore.setState((state) => ({
                        documents: state.documents.map((d) =>
                          d.id === doc?.id
                            ? {
                                ...d,
                                layers: d.layers.map((l) =>
                                  l.id === activeLayer.id ? layer : l
                                ),
                              }
                            : d
                        ),
                      }));
                    }
                  }}
                />
                <SliderControl
                  label="Lightness"
                  value={(activeLayer.adjustmentData.params.lightness as number) || 0}
                  min={-100}
                  max={100}
                  onChange={(v) => {
                    const layer = { ...activeLayer };
                    if (layer.adjustmentData) {
                      layer.adjustmentData.params.lightness = v;
                      useAppStore.setState((state) => ({
                        documents: state.documents.map((d) =>
                          d.id === doc?.id
                            ? {
                                ...d,
                                layers: d.layers.map((l) =>
                                  l.id === activeLayer.id ? layer : l
                                ),
                              }
                            : d
                        ),
                      }));
                    }
                  }}
                />
              </>
            )}
          </div>
        </PanelSection>
      )}

      {/* Document Info */}
      {doc && (
        <PanelSection title="Document" defaultOpen={false}>
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px]" style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}>
                Size
              </span>
              <span className="text-[11px]" style={{ color: COLORS.mutedSilver, fontFamily: 'Inter, sans-serif' }}>
                {doc.width} x {doc.height} px
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[11px]" style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}>
                Resolution
              </span>
              <span className="text-[11px]" style={{ color: COLORS.mutedSilver, fontFamily: 'Inter, sans-serif' }}>
                {doc.resolution} PPI
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[11px]" style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}>
                Mode
              </span>
              <span className="text-[11px]" style={{ color: COLORS.mutedSilver, fontFamily: 'Inter, sans-serif' }}>
                {doc.colorMode.toUpperCase()}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[11px]" style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}>
                Layers
              </span>
              <span className="text-[11px]" style={{ color: COLORS.mutedSilver, fontFamily: 'Inter, sans-serif' }}>
                {doc.layers.length}
              </span>
            </div>
          </div>
        </PanelSection>
      )}
    </div>
  );
}
