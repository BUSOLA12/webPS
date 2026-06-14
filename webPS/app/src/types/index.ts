export type ToolType =
  | 'move' | 'marquee-rect' | 'marquee-ellipse' | 'lasso' | 'magic-wand'
  | 'crop' | 'eyedropper' | 'healing'
  | 'brush' | 'clone-stamp' | 'history-brush' | 'eraser' | 'gradient' | 'paint-bucket'
  | 'text' | 'pen' | 'shape-rect' | 'shape-ellipse' | 'shape-line' | 'shape-custom'
  | 'hand' | 'zoom';

export type BlendMode =
  | 'normal' | 'dissolve' | 'behind'
  | 'multiply' | 'screen' | 'overlay' | 'soft-light' | 'hard-light'
  | 'color-dodge' | 'color-burn' | 'darken' | 'lighten'
  | 'difference' | 'exclusion'
  | 'hue' | 'saturation' | 'color' | 'luminosity';

export type AdjustmentType =
  | 'brightness-contrast'
  | 'hue-saturation'
  | 'levels'
  | 'curves'
  | 'color-balance'
  | 'invert'
  | 'desaturate'
  | 'photo-filter'
  | 'channel-mixer'
  | 'gradient-map'
  | 'selective-color';

export type FilterCategory = 'blur' | 'sharpen' | 'distort' | 'stylize' | 'noise' | 'render';

export type FilterType =
  | 'gaussian-blur' | 'box-blur' | 'motion-blur'
  | 'unsharp-mask'
  | 'liquify' | 'pinch' | 'twirl'
  | 'find-edges' | 'oil-paint' | 'emboss'
  | 'add-noise' | 'reduce-noise'
  | 'lens-flare' | 'clouds';

export type LayerType = 'pixel' | 'text' | 'shape' | 'adjustment' | 'group' | 'smartObject';

export type UIMode = 'standard' | 'fullscreen-menu' | 'fullscreen';

export interface Position {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface TextLayerData {
  content: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: string;
  color: string;
  alignment: 'left' | 'center' | 'right' | 'justify';
  leading: number;
  tracking: number;
  position: Position;
}

export interface ShapeLayerData {
  shapeType: 'rectangle' | 'ellipse' | 'line' | 'polygon' | 'custom';
  fill: string | null;
  stroke: string | null;
  strokeWidth: number;
  path: Path2D | null;
  points: Position[];
  radius?: number;
  sides?: number;
}

export interface AdjustmentData {
  type: AdjustmentType;
  params: Record<string, number | boolean>;
}

export interface LayerMask {
  canvas: HTMLCanvasElement;
  linked: boolean;
}

export interface Layer {
  id: string;
  name: string;
  type: LayerType;
  visible: boolean;
  locked: boolean;
  opacity: number;
  fill: number;
  blendMode: BlendMode;
  canvas: HTMLCanvasElement | null;
  position: Position;
  textData?: TextLayerData;
  shapeData?: ShapeLayerData;
  adjustmentData?: AdjustmentData;
  groupChildren?: string[];
  mask?: LayerMask;
  parentId?: string | null;
  collapsed?: boolean;
}

export interface Selection {
  type: 'rect' | 'ellipse' | 'freehand' | 'magic-wand';
  bounds: { x: number; y: number; width: number; height: number } | null;
  path: Path2D | null;
  pixels: ImageData | null;
  feather: number;
  antiAlias: boolean;
  inverted: boolean;
}

export interface HistoryState {
  id: string;
  timestamp: number;
  action: string;
  layers: LayerSnapshot[];
  selection: Selection | null;
}

export interface LayerSnapshot {
  id: string;
  name: string;
  type: LayerType;
  visible: boolean;
  opacity: number;
  fill: number;
  blendMode: BlendMode;
  position: Position;
  canvasData: string | null;
  textData?: TextLayerData;
  shapeData?: ShapeLayerData;
  adjustmentData?: AdjustmentData;
  groupChildren?: string[];
  parentId?: string | null;
}

export interface Document {
  id: string;
  name: string;
  width: number;
  height: number;
  resolution: number;
  colorMode: 'rgb' | 'grayscale';
  layers: Layer[];
  activeLayerId: string | null;
  selection: Selection | null;
  history: HistoryState[];
  historyIndex: number;
  zoom: number;
  pan: Position;
  backgroundColor: string;
}

export interface ToolOptions {
  size?: number;
  hardness?: number;
  opacity?: number;
  flow?: number;
  smoothing?: number;
  blendMode?: BlendMode;
  tolerance?: number;
  contiguous?: boolean;
  feather?: number;
  antiAlias?: boolean;
  style?: 'normal' | 'fixed-ratio' | 'fixed-size';
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: string;
  textColor?: string;
  alignment?: 'left' | 'center' | 'right' | 'justify';
  shapeType?: string;
  fill?: string | null;
  stroke?: string | null;
  strokeWidth?: number;
  gradientType?: string;
  eraserMode?: 'brush' | 'pencil' | 'block';
}

export interface BrushSettings {
  size: number;
  hardness: number;
  opacity: number;
  flow: number;
  smoothing: number;
  blendMode: BlendMode;
  spacing: number;
}

export interface FilterParams {
  [key: string]: number | boolean | string;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: 'info' | 'success' | 'error';
  duration: number;
}

export interface PanelState {
  visible: boolean;
  width: number;
}

export interface AppPanels {
  layers: PanelState;
  properties: PanelState;
}
