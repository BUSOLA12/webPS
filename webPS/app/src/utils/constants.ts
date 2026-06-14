import type { BlendMode, ToolType } from '@/types';

export const COLORS = {
  obsidian: '#1E1E1E',
  charcoal: '#242424',
  graphite: '#2D2D2D',
  iron: '#3E3E3E',
  silver: '#5A5A5A',
  ash: '#808080',
  platinum: '#A0A0A0',
  mutedSilver: '#D4D4D4',
  white: '#FFFFFF',
  warmGold: '#C8A464',
  paleGold: '#E8D5A8',
  deepGold: '#9B7A3A',
  pureBlack: '#000000',
  selectionBlue: '#3B8AFF',
  selectionGlow: '#3B8AFF40',
  errorRed: '#FF4444',
  successGreen: '#44AA44',
  smartGuide: '#FF69B4',
} as const;

export const SIZES = {
  menuBarHeight: 36,
  toolbarWidth: 52,
  propertiesWidth: 260,
  layersWidth: 280,
  statusBarHeight: 24,
  panelPadding: 8,
  panelGap: 4,
  borderRadius: 3,
  panelBorderRadius: 4,
  dialogBorderRadius: 6,
  iconSize: 20,
  panelIconSize: 16,
  inlineIconSize: 12,
  buttonHeight: 28,
  compactButtonHeight: 24,
  inputHeight: 26,
  panelSectionGap: 16,
  layerRowHeight: 48,
  rulerSize: 20,
  tooltipDelay: 600,
  tooltipDuration: 300,
} as const;

export const BRUSH_DEFAULTS = {
  size: 25,
  hardness: 100,
  opacity: 100,
  flow: 100,
  smoothing: 10,
  spacing: 25,
} as const;

export const TOOL_OPTIONS: Record<ToolType, Record<string, unknown>> = {
  'move': {},
  'marquee-rect': { feather: 0, antiAlias: true, style: 'normal' },
  'marquee-ellipse': { feather: 0, antiAlias: true, style: 'normal' },
  'lasso': { feather: 0, antiAlias: true },
  'magic-wand': { tolerance: 32, contiguous: true, antiAlias: true },
  'crop': {},
  'eyedropper': {},
  'healing': { size: 25, hardness: 100, opacity: 100 },
  'brush': { size: 25, hardness: 100, opacity: 100, flow: 100, smoothing: 10, blendMode: 'normal' },
  'clone-stamp': { size: 25, hardness: 100, opacity: 100, blendMode: 'normal' },
  'history-brush': { size: 25, hardness: 100, opacity: 100 },
  'eraser': { size: 25, hardness: 100, opacity: 100, mode: 'brush' },
  'gradient': { type: 'linear', blendMode: 'normal', opacity: 100 },
  'paint-bucket': { tolerance: 32, opacity: 100, contiguous: true },
  'text': { fontFamily: 'Inter', fontSize: 24, fontWeight: '400', textColor: '#FFFFFF', alignment: 'left' },
  'pen': {},
  'shape-rect': { fill: '#FFFFFF', stroke: null, strokeWidth: 1 },
  'shape-ellipse': { fill: '#FFFFFF', stroke: null, strokeWidth: 1 },
  'shape-line': { fill: null, stroke: '#FFFFFF', strokeWidth: 2 },
  'shape-custom': { fill: '#FFFFFF', stroke: null, strokeWidth: 1 },
  'hand': {},
  'zoom': { mode: 'in' },
};

export const BLEND_MODE_LABELS: Record<BlendMode, string> = {
  'normal': 'Normal',
  'dissolve': 'Dissolve',
  'behind': 'Behind',
  'multiply': 'Multiply',
  'screen': 'Screen',
  'overlay': 'Overlay',
  'soft-light': 'Soft Light',
  'hard-light': 'Hard Light',
  'color-dodge': 'Color Dodge',
  'color-burn': 'Color Burn',
  'darken': 'Darken',
  'lighten': 'Lighten',
  'difference': 'Difference',
  'exclusion': 'Exclusion',
  'hue': 'Hue',
  'saturation': 'Saturation',
  'color': 'Color',
  'luminosity': 'Luminosity',
};

export const BLEND_MODES: BlendMode[] = [
  'normal', 'dissolve', 'behind',
  'multiply', 'screen', 'overlay', 'soft-light', 'hard-light',
  'color-dodge', 'color-burn', 'darken', 'lighten',
  'difference', 'exclusion',
  'hue', 'saturation', 'color', 'luminosity',
];

export const CANVAS_COMPOSITE_OPS: Record<BlendMode, GlobalCompositeOperation> = {
  'normal': 'source-over',
  'dissolve': 'source-over',
  'behind': 'destination-over',
  'multiply': 'multiply',
  'screen': 'screen',
  'overlay': 'overlay',
  'soft-light': 'soft-light',
  'hard-light': 'hard-light',
  'color-dodge': 'color-dodge',
  'color-burn': 'color-burn',
  'darken': 'darken',
  'lighten': 'lighten',
  'difference': 'difference',
  'exclusion': 'exclusion',
  'hue': 'hue',
  'saturation': 'saturation',
  'color': 'color',
  'luminosity': 'luminosity',
};

export const DEFAULT_DOCUMENT = {
  width: 1920,
  height: 1080,
  resolution: 72,
  colorMode: 'rgb' as const,
  backgroundColor: '#FFFFFF',
};

export const ZOOM_LEVELS = [1, 3.125, 6.25, 12.5, 25, 33.33, 50, 66.67, 100, 150, 200, 300, 400, 600, 800, 1200, 1600, 2400, 3200];
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 3200;

export const HISTORY_LIMIT = 50;

export const SPLASH_DURATION = 2500;

export const ADJUSTMENT_TYPES: { type: string; label: string }[] = [
  { type: 'brightness-contrast', label: 'Brightness/Contrast' },
  { type: 'hue-saturation', label: 'Hue/Saturation' },
  { type: 'levels', label: 'Levels' },
  { type: 'curves', label: 'Curves' },
  { type: 'color-balance', label: 'Color Balance' },
  { type: 'invert', label: 'Invert' },
  { type: 'desaturate', label: 'Desaturate' },
];

export const FILTER_CATEGORIES = [
  { id: 'blur' as const, label: 'Blur', filters: ['gaussian-blur', 'box-blur', 'motion-blur'] },
  { id: 'sharpen' as const, label: 'Sharpen', filters: ['unsharp-mask'] },
  { id: 'distort' as const, label: 'Distort', filters: ['pinch', 'twirl'] },
  { id: 'stylize' as const, label: 'Stylize', filters: ['find-edges', 'emboss'] },
  { id: 'noise' as const, label: 'Noise', filters: ['add-noise', 'reduce-noise'] },
  { id: 'render' as const, label: 'Render', filters: ['lens-flare', 'clouds'] },
];
