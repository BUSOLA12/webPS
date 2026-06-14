import { useState, useEffect, useCallback } from 'react';
import { useAppStore } from '@/stores/useAppStore';
import { COLORS } from '@/utils/constants';
import SplashScreen from '@/components/SplashScreen';
import MenuBar from '@/components/MenuBar';
import Toolbar from '@/components/Toolbar';
import CanvasArea from '@/components/CanvasArea';
import PropertiesPanel from '@/components/PropertiesPanel';
import LayersPanel from '@/components/LayersPanel';
import StatusBar from '@/components/StatusBar';
import ToastNotification from '@/components/ToastNotification';
import FilterDialog from '@/components/FilterDialog';

export default function App() {
  const [appReady, setAppReady] = useState(false);
  const [showFilterDialog, setShowFilterDialog] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const {
    showSplash,
    setShowSplash,
    setModifier,
    undo,
    redo,
    createDocument,
    setActiveTool,
    swapColors,
    resetColors,
    getActiveDocument,
    addLayer,
    togglePanel,
  } = useAppStore();

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
    setAppReady(true);
  }, [setShowSplash]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const { shiftPressed } = useAppStore.getState();
      
      // Update modifiers
      if (e.key === 'Shift') setModifier('shift', true);
      if (e.key === 'Alt') setModifier('alt', true);
      if (e.key === 'Control') setModifier('ctrl', true);
      if (e.key === ' ') setModifier('space', true);

      // Don't trigger shortcuts when typing in inputs
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }

      const ctrl = e.ctrlKey || e.metaKey;

      // File operations
      if (ctrl && e.key === 'n') {
        e.preventDefault();
        createDocument('Untitled', 1920, 1080, '#FFFFFF');
        return;
      }

      if (ctrl && e.key === 'o') {
        e.preventDefault();
        // Trigger file open
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = (ev) => {
          const file = (ev.target as HTMLInputElement).files?.[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = () => {
              const img = new Image();
              img.onload = () => {
                useAppStore.getState().openDocument(img, file.name);
              };
              img.src = reader.result as string;
            };
            reader.readAsDataURL(file);
          }
        };
        input.click();
        return;
      }

      if (ctrl && e.key === 's') {
        e.preventDefault();
        useAppStore.getState().addToast('Document saved', 'success');
        return;
      }

      // Edit
      if (ctrl && !shiftPressed && e.key === 'z') {
        e.preventDefault();
        undo();
        return;
      }

      if (ctrl && shiftPressed && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        redo();
        return;
      }

      // Layer
      if (ctrl && shiftPressed && e.key === 'n') {
        e.preventDefault();
        const doc = getActiveDocument();
        addLayer(`Layer ${(doc?.layers.length || 0) + 1}`, 'pixel');
        return;
      }

      if (ctrl && e.key === 'j') {
        e.preventDefault();
        const doc = getActiveDocument();
        if (doc?.activeLayerId) {
          useAppStore.getState().duplicateLayer(doc.activeLayerId);
        }
        return;
      }

      // Tools
      if (!ctrl && !shiftPressed && e.key.length === 1) {
        const key = e.key.toLowerCase();
        const toolMap: Record<string, string> = {
          'v': 'move',
          'b': 'brush',
          'e': 'eraser',
          't': 'text',
          'm': 'marquee-rect',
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

        if (toolMap[key]) {
          e.preventDefault();
          setActiveTool(toolMap[key] as any);
          return;
        }

        // Colors
        if (key === 'x') {
          e.preventDefault();
          swapColors();
          return;
        }
        if (key === 'd') {
          e.preventDefault();
          resetColors();
          return;
        }
      }

      // Zoom
      if (ctrl && (e.key === '+' || e.key === '=')) {
        e.preventDefault();
        const doc = getActiveDocument();
        if (doc) useAppStore.getState().setZoom(Math.min(3200, doc.zoom + 10));
        return;
      }
      if (ctrl && e.key === '-') {
        e.preventDefault();
        const doc = getActiveDocument();
        if (doc) useAppStore.getState().setZoom(Math.max(1, doc.zoom - 10));
        return;
      }
      if (ctrl && e.key === '0') {
        e.preventDefault();
        useAppStore.getState().setZoom(100);
        useAppStore.getState().setPan({ x: 0, y: 0 });
        return;
      }

      // Tab toggle panels
      if (e.key === 'Tab') {
        e.preventDefault();
        if (e.shiftKey) {
          // Hide all except toolbar
        } else {
          togglePanel('layers');
          togglePanel('properties');
        }
        return;
      }

      // Filter Gallery
      if (ctrl && shiftPressed && e.key === 'f') {
        e.preventDefault();
        setShowFilterDialog(true);
        return;
      }

      // Delete layer
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const doc = getActiveDocument();
        if (doc?.activeLayerId) {
          useAppStore.getState().deleteLayer(doc.activeLayerId);
        }
        return;
      }

      // Brush size shortcuts
      if (e.key === '[' || e.key === ']') {
        e.preventDefault();
        const { activeTool, toolOptions, updateToolOption } = useAppStore.getState();
        const currentSize = (toolOptions[activeTool]?.size as number) || 25;
        const newSize = e.key === '[' 
          ? Math.max(1, currentSize - 5) 
          : Math.min(5000, currentSize + 5);
        updateToolOption(activeTool, 'size', newSize);
        return;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') setModifier('shift', false);
      if (e.key === 'Alt') setModifier('alt', false);
      if (e.key === 'Control') setModifier('ctrl', false);
      if (e.key === ' ') setModifier('space', false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [setModifier, undo, redo, createDocument, setActiveTool, swapColors, resetColors, addLayer, getActiveDocument, togglePanel]);

  // Create default document on first load
  useEffect(() => {
    if (appReady && !getActiveDocument()) {
      createDocument('Untitled', 1920, 1080, '#FFFFFF');
    }
  }, [appReady, createDocument, getActiveDocument]);

  return (
    <div
      className="w-screen h-screen overflow-hidden flex flex-col"
      style={{
        backgroundColor: COLORS.obsidian,
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
    >
      {/* Splash Screen */}
      {showSplash && <SplashScreen onComplete={handleSplashComplete} />}

      {/* Main Editor */}
      {appReady && (
        <>
          {/* Menu Bar */}
          <MenuBar />

          {/* Main Content */}
          <div className="flex flex-1 overflow-hidden">
            {/* Toolbar */}
            <Toolbar />

            {/* Canvas Area */}
            <CanvasArea onMouseMove={(pos) => setMousePos(pos)} />

            {/* Right Panels */}
            <div className="flex shrink-0">
              <PropertiesPanel />
              <LayersPanel />
            </div>
          </div>

          {/* Status Bar */}
          <StatusBar mousePos={mousePos} />

          {/* Toast Notifications */}
          <ToastNotification />

          {/* Filter Dialog */}
          {showFilterDialog && (
            <FilterDialog onClose={() => setShowFilterDialog(false)} />
          )}
        </>
      )}
    </div>
  );
}
