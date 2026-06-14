import { create } from 'zustand';
import type { 
  ToolType, 
  BlendMode, 
  Document, 
  Layer, 
  Selection, 
  HistoryState,
  LayerSnapshot,
  Position,
  UIMode,
  ToastMessage,
  AdjustmentType,
} from '@/types';
import { 
  TOOL_OPTIONS, 
  DEFAULT_DOCUMENT, 
  CANVAS_COMPOSITE_OPS,
  HISTORY_LIMIT,
} from '@/utils/constants';
import { createOffscreenCanvas, copyCanvas } from '@/utils/canvas';
import { clamp } from '@/utils/math';

interface AppState {
  // Splash
  showSplash: boolean;
  setShowSplash: (show: boolean) => void;

  // Documents
  documents: Document[];
  activeDocumentId: string | null;
  createDocument: (name: string, width: number, height: number, bgColor?: string) => void;
  openDocument: (image: HTMLImageElement, name: string) => void;
  closeDocument: (id: string) => void;
  getActiveDocument: () => Document | null;

  // Tools
  activeTool: ToolType;
  setActiveTool: (tool: ToolType) => void;
  toolOptions: Record<ToolType, Record<string, unknown>>;
  updateToolOption: (tool: ToolType, key: string, value: unknown) => void;

  // Colors
  foregroundColor: string;
  backgroundColor: string;
  setForegroundColor: (color: string) => void;
  setBackgroundColor: (color: string) => void;
  swapColors: () => void;
  resetColors: () => void;

  // UI State
  panels: {
    layers: { visible: boolean; width: number };
    properties: { visible: boolean; width: number };
  };
  togglePanel: (panel: 'layers' | 'properties') => void;
  uiMode: UIMode;
  setUIMode: (mode: UIMode) => void;

  // Modifiers
  shiftPressed: boolean;
  altPressed: boolean;
  ctrlPressed: boolean;
  spacePressed: boolean;
  setModifier: (key: 'shift' | 'alt' | 'ctrl' | 'space', pressed: boolean) => void;

  // Toasts
  toasts: ToastMessage[];
  addToast: (message: string, type?: 'info' | 'success' | 'error') => void;
  removeToast: (id: string) => void;

  // Layer operations
  addLayer: (name: string, type: Layer['type'], canvas?: HTMLCanvasElement | null) => void;
  deleteLayer: (layerId: string) => void;
  duplicateLayer: (layerId: string) => void;
  setActiveLayer: (layerId: string) => void;
  toggleLayerVisibility: (layerId: string) => void;
  toggleLayerLock: (layerId: string) => void;
  setLayerOpacity: (layerId: string, opacity: number) => void;
  setLayerBlendMode: (layerId: string, blendMode: BlendMode) => void;
  setLayerName: (layerId: string, name: string) => void;
  reorderLayers: (layerId: string, targetIndex: number) => void;
  moveLayer: (layerId: string, dx: number, dy: number) => void;
  addAdjustmentLayer: (type: AdjustmentType) => void;

  // Selection
  setSelection: (selection: Selection | null) => void;
  deselect: () => void;

  // History
  addHistoryState: (action: string) => void;
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;

  // Canvas view
  setZoom: (zoom: number) => void;
  setPan: (pan: Position) => void;

  // Filters
  applyFilter: (filterType: string, params: Record<string, number | boolean>) => void;

  // Export
  exportImage: (format: 'png' | 'jpeg' | 'webp', quality?: number) => void;
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
}

function createBackgroundLayer(width: number, height: number, bgColor: string): Layer {
  const canvas = createOffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  return {
    id: generateId(),
    name: 'Background',
    type: 'pixel',
    visible: true,
    locked: false,
    opacity: 100,
    fill: 100,
    blendMode: 'normal',
    canvas,
    position: { x: 0, y: 0 },
    parentId: null,
  };
}

function createPixelLayer(name: string, width: number, height: number, canvas?: HTMLCanvasElement | null): Layer {
  const layerCanvas = canvas || createOffscreenCanvas(width, height);
  if (!canvas) {
    const ctx = layerCanvas.getContext('2d')!;
    ctx.clearRect(0, 0, width, height);
  }

  return {
    id: generateId(),
    name,
    type: 'pixel',
    visible: true,
    locked: false,
    opacity: 100,
    fill: 100,
    blendMode: 'normal',
    canvas: layerCanvas,
    position: { x: 0, y: 0 },
    parentId: null,
  };
}

function layerToSnapshot(layer: Layer): LayerSnapshot {
  return {
    id: layer.id,
    name: layer.name,
    type: layer.type,
    visible: layer.visible,
    opacity: layer.opacity,
    fill: layer.fill,
    blendMode: layer.blendMode,
    position: { ...layer.position },
    canvasData: layer.canvas ? layer.canvas.toDataURL() : null,
    textData: layer.textData ? { ...layer.textData } : undefined,
    shapeData: layer.shapeData ? { ...layer.shapeData } : undefined,
    adjustmentData: layer.adjustmentData ? { 
      type: layer.adjustmentData.type, 
      params: { ...layer.adjustmentData.params } 
    } : undefined,
    groupChildren: layer.groupChildren ? [...layer.groupChildren] : undefined,
    parentId: layer.parentId,
  };
}

function snapshotToLayer(snapshot: LayerSnapshot): Layer {
  let canvas: HTMLCanvasElement | null = null;
  if (snapshot.canvasData) {
    const img = new Image();
    img.src = snapshot.canvasData;
    canvas = document.createElement('canvas');
    // Note: actual dimensions will be set when image loads
  }

  return {
    id: snapshot.id,
    name: snapshot.name,
    type: snapshot.type,
    visible: snapshot.visible,
    locked: false,
    opacity: snapshot.opacity,
    fill: snapshot.fill,
    blendMode: snapshot.blendMode,
    canvas,
    position: { ...snapshot.position },
    textData: snapshot.textData ? { ...snapshot.textData } : undefined,
    shapeData: snapshot.shapeData ? { ...snapshot.shapeData } : undefined,
    adjustmentData: snapshot.adjustmentData ? {
      type: snapshot.adjustmentData.type,
      params: { ...snapshot.adjustmentData.params },
    } : undefined,
    groupChildren: snapshot.groupChildren ? [...snapshot.groupChildren] : undefined,
    parentId: snapshot.parentId,
  };
}

export const useAppStore = create<AppState>((set, get) => ({
  // Splash
  showSplash: true,
  setShowSplash: (show) => set({ showSplash: show }),

  // Documents
  documents: [],
  activeDocumentId: null,

  createDocument: (name, width, height, bgColor = '#FFFFFF') => {
    const bgLayer = createBackgroundLayer(width, height, bgColor);
    const doc: Document = {
      id: generateId(),
      name,
      width,
      height,
      resolution: DEFAULT_DOCUMENT.resolution,
      colorMode: 'rgb',
      layers: [bgLayer],
      activeLayerId: bgLayer.id,
      selection: null,
      history: [],
      historyIndex: -1,
      zoom: 100,
      pan: { x: 0, y: 0 },
      backgroundColor: bgColor,
    };

    set((state) => ({
      documents: [...state.documents, doc],
      activeDocumentId: doc.id,
    }));

    get().addHistoryState('Create Document');
  },

  openDocument: (image, name) => {
    const canvas = createOffscreenCanvas(image.naturalWidth, image.naturalHeight);
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(image, 0, 0);

    const layer = createPixelLayer('Layer 1', image.naturalWidth, image.naturalHeight, canvas);
    const bgLayer = createBackgroundLayer(image.naturalWidth, image.naturalHeight, '#FFFFFF');

    const doc: Document = {
      id: generateId(),
      name: name.replace(/\.[^/.]+$/, ''),
      width: image.naturalWidth,
      height: image.naturalHeight,
      resolution: 72,
      colorMode: 'rgb',
      layers: [bgLayer, layer],
      activeLayerId: layer.id,
      selection: null,
      history: [],
      historyIndex: -1,
      zoom: 100,
      pan: { x: 0, y: 0 },
      backgroundColor: '#FFFFFF',
    };

    set((state) => ({
      documents: [...state.documents, doc],
      activeDocumentId: doc.id,
    }));

    get().addToast(`Opened "${doc.name}"`, 'success');
  },

  closeDocument: (id) => {
    set((state) => {
      const docs = state.documents.filter(d => d.id !== id);
      const newActiveId = docs.length > 0 ? docs[docs.length - 1].id : null;
      return { documents: docs, activeDocumentId: newActiveId };
    });
  },

  getActiveDocument: () => {
    const state = get();
    return state.documents.find(d => d.id === state.activeDocumentId) || null;
  },

  // Tools
  activeTool: 'move',
  setActiveTool: (tool) => set({ activeTool: tool }),
  toolOptions: { ...TOOL_OPTIONS } as Record<ToolType, Record<string, unknown>>,
  updateToolOption: (tool, key, value) =>
    set((state) => ({
      toolOptions: {
        ...state.toolOptions,
        [tool]: { ...state.toolOptions[tool], [key]: value },
      },
    })),

  // Colors
  foregroundColor: '#FFFFFF',
  backgroundColor: '#000000',
  setForegroundColor: (color) => set({ foregroundColor: color }),
  setBackgroundColor: (color) => set({ backgroundColor: color }),
  swapColors: () =>
    set((state) => ({
      foregroundColor: state.backgroundColor,
      backgroundColor: state.foregroundColor,
    })),
  resetColors: () => set({ foregroundColor: '#FFFFFF', backgroundColor: '#000000' }),

  // UI State
  panels: {
    layers: { visible: true, width: 280 },
    properties: { visible: true, width: 260 },
  },
  togglePanel: (panel) =>
    set((state) => ({
      panels: {
        ...state.panels,
        [panel]: { ...state.panels[panel], visible: !state.panels[panel].visible },
      },
    })),
  uiMode: 'standard',
  setUIMode: (mode) => set({ uiMode: mode }),

  // Modifiers
  shiftPressed: false,
  altPressed: false,
  ctrlPressed: false,
  spacePressed: false,
  setModifier: (key, pressed) => set({ [`${key}Pressed`]: pressed }),

  // Toasts
  toasts: [],
  addToast: (message, type = 'info') => {
    const id = generateId();
    const toast: ToastMessage = { id, message, type, duration: 3000 };
    set((state) => ({ toasts: [...state.toasts, toast] }));
    setTimeout(() => get().removeToast(id), 3000);
  },
  removeToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

  // Layer operations
  addLayer: (name, type, canvas) => {
    const doc = get().getActiveDocument();
    if (!doc) return;

    const newLayer = createPixelLayer(name, doc.width, doc.height, canvas || null);
    newLayer.type = type;

    set((state) => ({
      documents: state.documents.map((d) =>
        d.id === doc.id
          ? { ...d, layers: [...d.layers, newLayer], activeLayerId: newLayer.id }
          : d
      ),
    }));

    get().addHistoryState(`Add ${type} Layer`);
    get().addToast(`Added layer "${name}"`, 'success');
  },

  deleteLayer: (layerId) => {
    const doc = get().getActiveDocument();
    if (!doc) return;

    const layer = doc.layers.find(l => l.id === layerId);
    if (!layer) return;

    set((state) => ({
      documents: state.documents.map((d) =>
        d.id === doc.id
          ? {
              ...d,
              layers: d.layers.filter((l) => l.id !== layerId),
              activeLayerId: d.layers.length > 1 ? d.layers[0].id : null,
            }
          : d
      ),
    }));

    get().addHistoryState('Delete Layer');
    get().addToast(`Deleted layer "${layer?.name}"`, 'info');
  },

  duplicateLayer: (layerId) => {
    const doc = get().getActiveDocument();
    if (!doc) return;

    const layer = doc.layers.find(l => l.id === layerId);
    if (!layer) return;

    const newLayer: Layer = {
      ...layer,
      id: generateId(),
      name: `${layer.name} copy`,
      canvas: layer.canvas ? copyCanvas(layer.canvas) : null,
      position: { ...layer.position },
      locked: false,
    };

    const layerIndex = doc.layers.findIndex(l => l.id === layerId);

    set((state) => ({
      documents: state.documents.map((d) =>
        d.id === doc.id
          ? {
              ...d,
              layers: [...d.layers.slice(0, layerIndex + 1), newLayer, ...d.layers.slice(layerIndex + 1)],
              activeLayerId: newLayer.id,
            }
          : d
      ),
    }));

    get().addHistoryState('Duplicate Layer');
    get().addToast(`Duplicated layer "${layer.name}"`, 'success');
  },

  setActiveLayer: (layerId) => {
    const doc = get().getActiveDocument();
    if (!doc) return;

    set((state) => ({
      documents: state.documents.map((d) =>
        d.id === doc.id ? { ...d, activeLayerId: layerId } : d
      ),
    }));
  },

  toggleLayerVisibility: (layerId) => {
    const doc = get().getActiveDocument();
    if (!doc) return;

    set((state) => ({
      documents: state.documents.map((d) =>
        d.id === doc.id
          ? {
              ...d,
              layers: d.layers.map((l) =>
                l.id === layerId ? { ...l, visible: !l.visible } : l
              ),
            }
          : d
      ),
    }));
  },

  toggleLayerLock: (layerId) => {
    const doc = get().getActiveDocument();
    if (!doc) return;

    set((state) => ({
      documents: state.documents.map((d) =>
        d.id === doc.id
          ? {
              ...d,
              layers: d.layers.map((l) =>
                l.id === layerId ? { ...l, locked: !l.locked } : l
              ),
            }
          : d
      ),
    }));
  },

  setLayerOpacity: (layerId, opacity) => {
    const doc = get().getActiveDocument();
    if (!doc) return;

    set((state) => ({
      documents: state.documents.map((d) =>
        d.id === doc.id
          ? {
              ...d,
              layers: d.layers.map((l) =>
                l.id === layerId ? { ...l, opacity: clamp(opacity, 0, 100) } : l
              ),
            }
          : d
      ),
    }));
  },

  setLayerBlendMode: (layerId, blendMode) => {
    const doc = get().getActiveDocument();
    if (!doc) return;

    set((state) => ({
      documents: state.documents.map((d) =>
        d.id === doc.id
          ? {
              ...d,
              layers: d.layers.map((l) =>
                l.id === layerId ? { ...l, blendMode } : l
              ),
            }
          : d
      ),
    }));
  },

  setLayerName: (layerId, name) => {
    const doc = get().getActiveDocument();
    if (!doc) return;

    set((state) => ({
      documents: state.documents.map((d) =>
        d.id === doc.id
          ? {
              ...d,
              layers: d.layers.map((l) =>
                l.id === layerId ? { ...l, name } : l
              ),
            }
          : d
      ),
    }));
  },

  reorderLayers: (layerId, targetIndex) => {
    const doc = get().getActiveDocument();
    if (!doc) return;

    const layers = [...doc.layers];
    const fromIndex = layers.findIndex(l => l.id === layerId);
    if (fromIndex === -1) return;

    const [movedLayer] = layers.splice(fromIndex, 1);
    layers.splice(targetIndex, 0, movedLayer);

    set((state) => ({
      documents: state.documents.map((d) =>
        d.id === doc.id ? { ...d, layers } : d
      ),
    }));

    get().addHistoryState('Reorder Layers');
  },

  moveLayer: (layerId, dx, dy) => {
    const doc = get().getActiveDocument();
    if (!doc) return;

    set((state) => ({
      documents: state.documents.map((d) =>
        d.id === doc.id
          ? {
              ...d,
              layers: d.layers.map((l) =>
                l.id === layerId ? { ...l, position: { x: l.position.x + dx, y: l.position.y + dy } } : l
              ),
            }
          : d
      ),
    }));
  },

  addAdjustmentLayer: (type) => {
    const doc = get().getActiveDocument();
    if (!doc) return;

    const defaultParams: Record<string, number | boolean> = {};
    switch (type) {
      case 'brightness-contrast':
        defaultParams.brightness = 0;
        defaultParams.contrast = 0;
        break;
      case 'hue-saturation':
        defaultParams.hue = 0;
        defaultParams.saturation = 0;
        defaultParams.lightness = 0;
        break;
      case 'levels':
        defaultParams.shadows = 0;
        defaultParams.midtones = 1;
        defaultParams.highlights = 255;
        break;
      case 'invert':
        break;
      case 'desaturate':
        break;
    }

    const newLayer: Layer = {
      id: generateId(),
      name: `${type.charAt(0).toUpperCase() + type.slice(1)}`,
      type: 'adjustment',
      visible: true,
      locked: false,
      opacity: 100,
      fill: 100,
      blendMode: 'normal',
      canvas: null,
      position: { x: 0, y: 0 },
      adjustmentData: { type, params: defaultParams },
      parentId: null,
    };

    set((state) => ({
      documents: state.documents.map((d) =>
        d.id === doc.id
          ? { ...d, layers: [...d.layers, newLayer], activeLayerId: newLayer.id }
          : d
      ),
    }));

    get().addHistoryState(`Add ${type} Adjustment`);
    get().addToast(`Added ${type} adjustment`, 'success');
  },

  // Selection
  setSelection: (selection) => {
    const doc = get().getActiveDocument();
    if (!doc) return;

    set((state) => ({
      documents: state.documents.map((d) =>
        d.id === doc.id ? { ...d, selection } : d
      ),
    }));
  },

  deselect: () => {
    const doc = get().getActiveDocument();
    if (!doc) return;

    set((state) => ({
      documents: state.documents.map((d) =>
        d.id === doc.id ? { ...d, selection: null } : d
      ),
    }));
  },

  // History
  addHistoryState: (action) => {
    const doc = get().getActiveDocument();
    if (!doc) return;

    const snapshots = doc.layers.map(layerToSnapshot);
    const state: HistoryState = {
      id: generateId(),
      timestamp: Date.now(),
      action,
      layers: snapshots,
      selection: doc.selection ? { ...doc.selection } : null,
    };

    set((s) => ({
      documents: s.documents.map((d) => {
        if (d.id !== doc.id) return d;
        const newHistory = [...d.history.slice(0, d.historyIndex + 1), state];
        if (newHistory.length > HISTORY_LIMIT) newHistory.shift();
        return {
          ...d,
          history: newHistory,
          historyIndex: newHistory.length - 1,
        };
      }),
    }));
  },

  undo: () => {
    const doc = get().getActiveDocument();
    if (!doc || doc.historyIndex <= 0) return;

    const newIndex = doc.historyIndex - 1;
    const historyState = doc.history[newIndex];

    set((state) => ({
      documents: state.documents.map((d) => {
        if (d.id !== doc.id) return d;
        return {
          ...d,
          layers: historyState.layers.map(snapshotToLayer),
          selection: historyState.selection,
          historyIndex: newIndex,
        };
      }),
    }));

    get().addToast('Undo', 'info');
  },

  redo: () => {
    const doc = get().getActiveDocument();
    if (!doc || doc.historyIndex >= doc.history.length - 1) return;

    const newIndex = doc.historyIndex + 1;
    const historyState = doc.history[newIndex];

    set((state) => ({
      documents: state.documents.map((d) => {
        if (d.id !== doc.id) return d;
        return {
          ...d,
          layers: historyState.layers.map(snapshotToLayer),
          selection: historyState.selection,
          historyIndex: newIndex,
        };
      }),
    }));

    get().addToast('Redo', 'info');
  },

  canUndo: () => {
    const doc = get().getActiveDocument();
    return doc ? doc.historyIndex > 0 : false;
  },

  canRedo: () => {
    const doc = get().getActiveDocument();
    return doc ? doc.historyIndex < doc.history.length - 1 : false;
  },

  // Canvas view
  setZoom: (zoom) => {
    const doc = get().getActiveDocument();
    if (!doc) return;

    set((state) => ({
      documents: state.documents.map((d) =>
        d.id === doc.id ? { ...d, zoom: clamp(zoom, 1, 3200) } : d
      ),
    }));
  },

  setPan: (pan) => {
    const doc = get().getActiveDocument();
    if (!doc) return;

    set((state) => ({
      documents: state.documents.map((d) =>
        d.id === doc.id ? { ...d, pan } : d
      ),
    }));
  },

  // Filters
  applyFilter: (filterType, params) => {
    const doc = get().getActiveDocument();
    if (!doc) return;

    const layer = doc.layers.find(l => l.id === doc.activeLayerId);
    if (!layer || !layer.canvas) return;

    const ctx = layer.canvas.getContext('2d')!;
    const imageData = ctx.getImageData(0, 0, layer.canvas.width, layer.canvas.height);

    let result: ImageData;

    switch (filterType) {
      case 'gaussian-blur':
        result = applyGaussianBlurToImageData(imageData, (params.radius as number) || 5);
        break;
      case 'brightness-contrast':
        result = applyBrightnessContrastToImageData(imageData, (params.brightness as number) || 0, (params.contrast as number) || 0);
        break;
      case 'hue-saturation':
        result = applyHueSaturationToImageData(imageData, (params.hue as number) || 0, (params.saturation as number) || 0, (params.lightness as number) || 0);
        break;
      case 'invert':
        result = applyInvertToImageData(imageData);
        break;
      case 'desaturate':
        result = applyDesaturateToImageData(imageData);
        break;
      case 'add-noise':
        result = applyAddNoise(imageData, (params.amount as number) || 10);
        break;
      case 'find-edges':
        result = applyFindEdges(imageData);
        break;
      case 'emboss':
        result = applyEmboss(imageData);
        break;
      default:
        result = imageData;
    }

    ctx.putImageData(result, 0, 0);

    set((state) => ({
      documents: state.documents.map((d) =>
        d.id === doc.id
          ? {
              ...d,
              layers: d.layers.map((l) =>
                l.id === layer.id ? { ...l, canvas: layer.canvas } : l
              ),
            }
          : d
      ),
    }));

    get().addHistoryState(`Apply ${filterType}`);
    get().addToast(`Applied ${filterType}`, 'success');
  },

  // Export
  exportImage: (format, quality = 0.92) => {
    const doc = get().getActiveDocument();
    if (!doc) return;

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = doc.width;
    exportCanvas.height = doc.height;
    const ctx = exportCanvas.getContext('2d')!;

    // Composite all visible layers
    const visibleLayers = doc.layers.filter(l => l.visible);
    for (const layer of visibleLayers) {
      if (!layer.canvas) continue;
      ctx.save();
      ctx.globalAlpha = layer.opacity / 100;
      ctx.globalCompositeOperation = CANVAS_COMPOSITE_OPS[layer.blendMode] || 'source-over';
      ctx.drawImage(layer.canvas, layer.position.x, layer.position.y);
      ctx.restore();
    }

    const mimeType = format === 'png' ? 'image/png' : format === 'jpeg' ? 'image/jpeg' : 'image/webp';
    const dataUrl = exportCanvas.toDataURL(mimeType, quality);

    const link = document.createElement('a');
    link.download = `${doc.name}.${format}`;
    link.href = dataUrl;
    link.click();

    get().addToast(`Exported as ${format.toUpperCase()}`, 'success');
  },
}));

// Filter helper functions
function applyGaussianBlurToImageData(imageData: ImageData, radius: number): ImageData {
  if (radius <= 0.5) return imageData;
  const data = imageData.data;
  const width = imageData.width;
  const height = imageData.height;
  const output = new Uint8ClampedArray(data);

  const kernelSize = Math.min(Math.ceil(radius * 3) * 2 + 1, 51);
  const kernel: number[] = [];
  const halfSize = Math.floor(kernelSize / 2);
  const sigma = radius;
  let sum = 0;

  for (let i = -halfSize; i <= halfSize; i++) {
    const value = Math.exp(-(i * i) / (2 * sigma * sigma));
    kernel.push(value);
    sum += value;
  }
  const normalizedKernel = kernel.map(v => v / sum);

  // Horizontal pass
  const temp = new Uint8ClampedArray(data);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let k = -halfSize; k <= halfSize; k++) {
        const px = Math.min(width - 1, Math.max(0, x + k));
        const idx = (y * width + px) * 4;
        const weight = normalizedKernel[k + halfSize];
        r += data[idx] * weight;
        g += data[idx + 1] * weight;
        b += data[idx + 2] * weight;
        a += data[idx + 3] * weight;
      }
      const idx = (y * width + x) * 4;
      temp[idx] = r;
      temp[idx + 1] = g;
      temp[idx + 2] = b;
      temp[idx + 3] = a;
    }
  }

  // Vertical pass
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let k = -halfSize; k <= halfSize; k++) {
        const py = Math.min(height - 1, Math.max(0, y + k));
        const idx = (py * width + x) * 4;
        const weight = normalizedKernel[k + halfSize];
        r += temp[idx] * weight;
        g += temp[idx + 1] * weight;
        b += temp[idx + 2] * weight;
        a += temp[idx + 3] * weight;
      }
      const idx = (y * width + x) * 4;
      output[idx] = r;
      output[idx + 1] = g;
      output[idx + 2] = b;
      output[idx + 3] = a;
    }
  }

  return new ImageData(output, width, height);
}

function applyBrightnessContrastToImageData(imageData: ImageData, brightness: number, contrast: number): ImageData {
  const data = new Uint8ClampedArray(imageData.data);
  const contrastFactor = (259 * (contrast + 255)) / (255 * (259 - contrast));

  for (let i = 0; i < data.length; i += 4) {
    data[i] = Math.min(255, Math.max(0, contrastFactor * (data[i] + brightness) - contrastFactor * 128 + 128));
    data[i + 1] = Math.min(255, Math.max(0, contrastFactor * (data[i + 1] + brightness) - contrastFactor * 128 + 128));
    data[i + 2] = Math.min(255, Math.max(0, contrastFactor * (data[i + 2] + brightness) - contrastFactor * 128 + 128));
  }

  return new ImageData(data, imageData.width, imageData.height);
}

function applyHueSaturationToImageData(imageData: ImageData, hue: number, saturation: number, lightness: number): ImageData {
  const data = new Uint8ClampedArray(imageData.data);

  for (let i = 0; i < data.length; i += 4) {
    const hsl = rgbToHsl(data[i], data[i + 1], data[i + 2]);
    hsl.h = (hsl.h + hue + 360) % 360;
    hsl.s = Math.min(100, Math.max(0, hsl.s * (1 + saturation / 100)));
    hsl.l = Math.min(100, Math.max(0, hsl.l + lightness));
    const rgb = hslToRgb(hsl.h, hsl.s, hsl.l);
    data[i] = rgb.r;
    data[i + 1] = rgb.g;
    data[i + 2] = rgb.b;
  }

  return new ImageData(data, imageData.width, imageData.height);
}

function applyInvertToImageData(imageData: ImageData): ImageData {
  const data = new Uint8ClampedArray(imageData.data);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 255 - data[i];
    data[i + 1] = 255 - data[i + 1];
    data[i + 2] = 255 - data[i + 2];
  }
  return new ImageData(data, imageData.width, imageData.height);
}

function applyDesaturateToImageData(imageData: ImageData): ImageData {
  const data = new Uint8ClampedArray(imageData.data);
  for (let i = 0; i < data.length; i += 4) {
    const gray = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    data[i] = gray;
    data[i + 1] = gray;
    data[i + 2] = gray;
  }
  return new ImageData(data, imageData.width, imageData.height);
}

function applyAddNoise(imageData: ImageData, amount: number): ImageData {
  const data = new Uint8ClampedArray(imageData.data);
  const noiseAmount = amount * 2.55;

  for (let i = 0; i < data.length; i += 4) {
    const noise = (Math.random() - 0.5) * noiseAmount;
    data[i] = Math.min(255, Math.max(0, data[i] + noise));
    data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + noise));
    data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + noise));
  }

  return new ImageData(data, imageData.width, imageData.height);
}

function applyFindEdges(imageData: ImageData): ImageData {
  const data = imageData.data;
  const width = imageData.width;
  const height = imageData.height;
  const output = new Uint8ClampedArray(data);

  const sobelX = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
  const sobelY = [-1, -2, -1, 0, 0, 0, 1, 2, 1];

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      let gx = 0, gy = 0;
      for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
          const idx = ((y + ky) * width + (x + kx)) * 4;
          const gray = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
          const ki = (ky + 1) * 3 + (kx + 1);
          gx += gray * sobelX[ki];
          gy += gray * sobelY[ki];
        }
      }
      const magnitude = Math.min(255, Math.sqrt(gx * gx + gy * gy));
      const idx = (y * width + x) * 4;
      output[idx] = magnitude;
      output[idx + 1] = magnitude;
      output[idx + 2] = magnitude;
    }
  }

  return new ImageData(output, width, height);
}

function applyEmboss(imageData: ImageData): ImageData {
  const data = imageData.data;
  const width = imageData.width;
  const height = imageData.height;
  const output = new Uint8ClampedArray(data);

  const kernel = [-2, -1, 0, -1, 1, 1, 0, 1, 2];

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      let r = 0, g = 0, b = 0;
      for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
          const idx = ((y + ky) * width + (x + kx)) * 4;
          const ki = (ky + 1) * 3 + (kx + 1);
          r += data[idx] * kernel[ki];
          g += data[idx + 1] * kernel[ki];
          b += data[idx + 2] * kernel[ki];
        }
      }
      const idx = (y * width + x) * 4;
      output[idx] = Math.min(255, Math.max(0, r + 128));
      output[idx + 1] = Math.min(255, Math.max(0, g + 128));
      output[idx + 2] = Math.min(255, Math.max(0, b + 128));
    }
  }

  return new ImageData(output, width, height);
}

function rgbToHsl(r: number, g: number, b: number) {
  const rNorm = r / 255, gNorm = g / 255, bNorm = b / 255;
  const max = Math.max(rNorm, gNorm, bNorm);
  const min = Math.min(rNorm, gNorm, bNorm);
  let h = 0, s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rNorm: h = ((gNorm - bNorm) / d + (gNorm < bNorm ? 6 : 0)) / 6; break;
      case gNorm: h = ((bNorm - rNorm) / d + 2) / 6; break;
      case bNorm: h = ((rNorm - gNorm) / d + 4) / 6; break;
    }
  }

  return { h: h * 360, s: s * 100, l: l * 100 };
}

function hslToRgb(h: number, s: number, l: number) {
  const hNorm = h / 360, sNorm = s / 100, lNorm = l / 100;
  let r: number, g: number, b: number;

  if (sNorm === 0) {
    r = g = b = lNorm;
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    const q = lNorm < 0.5 ? lNorm * (1 + sNorm) : lNorm + sNorm - lNorm * sNorm;
    const p = 2 * lNorm - q;
    r = hue2rgb(p, q, hNorm + 1 / 3);
    g = hue2rgb(p, q, hNorm);
    b = hue2rgb(p, q, hNorm - 1 / 3);
  }

  return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
}
