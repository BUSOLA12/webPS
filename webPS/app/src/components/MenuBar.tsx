import { useState, useRef, useEffect } from 'react';
import { useAppStore } from '@/stores/useAppStore';
import { COLORS } from '@/utils/constants';

interface MenuItem {
  label: string;
  shortcut?: string;
  action?: () => void;
  separator?: boolean;
  submenu?: MenuItem[];
}

interface MenuCategory {
  label: string;
  items: MenuItem[];
}

export default function MenuBar() {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    createDocument,
    getActiveDocument,
    closeDocument,
    addAdjustmentLayer,
    setActiveTool,
    exportImage,
    undo,
    redo,
    addToast,
  } = useAppStore();

  const activeDoc = getActiveDocument();

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setActiveMenu(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleOpenFile = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        useAppStore.getState().openDocument(img, file.name);
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
    setActiveMenu(null);
  };

  const menus: MenuCategory[] = [
    {
      label: 'File',
      items: [
        {
          label: 'New...',
          shortcut: 'Ctrl+N',
          action: () => {
            createDocument('Untitled', 1920, 1080, '#FFFFFF');
            setActiveMenu(null);
          },
        },
        {
          label: 'Open...',
          shortcut: 'Ctrl+O',
          action: () => {
            handleOpenFile();
            setActiveMenu(null);
          },
        },
        { separator: true, label: '' },
        {
          label: 'Save',
          shortcut: 'Ctrl+S',
          action: () => {
            addToast('Document saved', 'success');
            setActiveMenu(null);
          },
        },
        {
          label: 'Export',
          submenu: [
            {
              label: 'PNG',
              action: () => {
                exportImage('png');
                setActiveMenu(null);
              },
            },
            {
              label: 'JPEG',
              action: () => {
                exportImage('jpeg');
                setActiveMenu(null);
              },
            },
            {
              label: 'WebP',
              action: () => {
                exportImage('webp');
                setActiveMenu(null);
              },
            },
          ],
        },
        { separator: true, label: '' },
        {
          label: 'Close',
          shortcut: 'Ctrl+W',
          action: () => {
            if (activeDoc) closeDocument(activeDoc.id);
            setActiveMenu(null);
          },
        },
      ],
    },
    {
      label: 'Edit',
      items: [
        {
          label: 'Undo',
          shortcut: 'Ctrl+Z',
          action: () => {
            undo();
            setActiveMenu(null);
          },
        },
        {
          label: 'Redo',
          shortcut: 'Ctrl+Shift+Z',
          action: () => {
            redo();
            setActiveMenu(null);
          },
        },
        { separator: true, label: '' },
        {
          label: 'Cut',
          shortcut: 'Ctrl+X',
          action: () => setActiveMenu(null),
        },
        {
          label: 'Copy',
          shortcut: 'Ctrl+C',
          action: () => setActiveMenu(null),
        },
        {
          label: 'Paste',
          shortcut: 'Ctrl+V',
          action: () => setActiveMenu(null),
        },
        { separator: true, label: '' },
        {
          label: 'Free Transform',
          shortcut: 'Ctrl+T',
          action: () => setActiveMenu(null),
        },
      ],
    },
    {
      label: 'Image',
      items: [
        {
          label: 'Adjustments',
          submenu: [
            {
              label: 'Brightness/Contrast...',
              action: () => {
                addAdjustmentLayer('brightness-contrast');
                setActiveMenu(null);
              },
            },
            {
              label: 'Hue/Saturation...',
              action: () => {
                addAdjustmentLayer('hue-saturation');
                setActiveMenu(null);
              },
            },
            {
              label: 'Levels...',
              action: () => {
                addAdjustmentLayer('levels');
                setActiveMenu(null);
              },
            },
            {
              label: 'Curves...',
              action: () => {
                addAdjustmentLayer('curves');
                setActiveMenu(null);
              },
            },
            {
              label: 'Invert',
              action: () => {
                addAdjustmentLayer('invert');
                setActiveMenu(null);
              },
            },
            {
              label: 'Desaturate',
              action: () => {
                addAdjustmentLayer('desaturate');
                setActiveMenu(null);
              },
            },
          ],
        },
        { separator: true, label: '' },
        { label: 'Auto Tone', action: () => setActiveMenu(null) },
        { label: 'Auto Contrast', action: () => setActiveMenu(null) },
      ],
    },
    {
      label: 'Layer',
      items: [
        {
          label: 'New Layer',
          shortcut: 'Ctrl+Shift+N',
          action: () => {
            useAppStore.getState().addLayer('Layer ' + (useAppStore.getState().getActiveDocument()?.layers.length || 0 + 1), 'pixel');
            setActiveMenu(null);
          },
        },
        {
          label: 'Duplicate Layer',
          shortcut: 'Ctrl+J',
          action: () => {
            const doc = useAppStore.getState().getActiveDocument();
            if (doc?.activeLayerId) {
              useAppStore.getState().duplicateLayer(doc.activeLayerId);
            }
            setActiveMenu(null);
          },
        },
        {
          label: 'Delete Layer',
          action: () => {
            const doc = useAppStore.getState().getActiveDocument();
            if (doc?.activeLayerId) {
              useAppStore.getState().deleteLayer(doc.activeLayerId);
            }
            setActiveMenu(null);
          },
        },
        { separator: true, label: '' },
        {
          label: 'Merge Down',
          shortcut: 'Ctrl+E',
          action: () => setActiveMenu(null),
        },
        {
          label: 'Merge Visible',
          shortcut: 'Ctrl+Shift+E',
          action: () => setActiveMenu(null),
        },
        {
          label: 'Flatten Image',
          action: () => setActiveMenu(null),
        },
      ],
    },
    {
      label: 'Select',
      items: [
        { label: 'All', shortcut: 'Ctrl+A', action: () => setActiveMenu(null) },
        { label: 'Deselect', shortcut: 'Ctrl+D', action: () => setActiveMenu(null) },
        { label: 'Inverse', shortcut: 'Ctrl+Shift+I', action: () => setActiveMenu(null) },
        { separator: true, label: '' },
        { label: 'Feather...', action: () => setActiveMenu(null) },
      ],
    },
    {
      label: 'Filter',
      items: [
        {
          label: 'Last Filter',
          shortcut: 'Ctrl+F',
          action: () => setActiveMenu(null),
        },
        { separator: true, label: '' },
        {
          label: 'Blur',
          submenu: [
            { label: 'Gaussian Blur...', action: () => { setActiveTool('brush'); setActiveMenu(null); } },
            { label: 'Box Blur...', action: () => setActiveMenu(null) },
            { label: 'Motion Blur...', action: () => setActiveMenu(null) },
          ],
        },
        {
          label: 'Stylize',
          submenu: [
            { label: 'Find Edges', action: () => setActiveMenu(null) },
            { label: 'Oil Paint...', action: () => setActiveMenu(null) },
            { label: 'Emboss...', action: () => setActiveMenu(null) },
          ],
        },
        {
          label: 'Noise',
          submenu: [
            { label: 'Add Noise...', action: () => setActiveMenu(null) },
            { label: 'Reduce Noise...', action: () => setActiveMenu(null) },
          ],
        },
      ],
    },
    {
      label: 'View',
      items: [
        { label: 'Fit on Screen', shortcut: 'Ctrl+0', action: () => setActiveMenu(null) },
        { label: 'Actual Pixels', shortcut: 'Ctrl+1', action: () => setActiveMenu(null) },
        { label: 'Zoom In', shortcut: 'Ctrl++', action: () => setActiveMenu(null) },
        { label: 'Zoom Out', shortcut: 'Ctrl+-', action: () => setActiveMenu(null) },
        { separator: true, label: '' },
        { label: 'Rulers', shortcut: 'Ctrl+R', action: () => setActiveMenu(null) },
        { label: 'Grid', shortcut: "Ctrl+'", action: () => setActiveMenu(null) },
        { label: 'Snap', action: () => setActiveMenu(null) },
      ],
    },
    {
      label: 'Help',
      items: [
        { label: 'Keyboard Shortcuts', action: () => setActiveMenu(null) },
        { label: 'About Weave Studio', action: () => setActiveMenu(null) },
      ],
    },
  ];

  return (
    <div
      ref={menuRef}
      className="flex items-center select-none relative"
      style={{
        height: 36,
        backgroundColor: COLORS.obsidian,
        borderBottom: `1px solid ${COLORS.iron}`,
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileSelected}
      />
      {menus.map((menu) => (
        <div key={menu.label} className="relative">
          <button
            className="px-3 py-1 text-xs transition-colors duration-100"
            style={{
              color: activeMenu === menu.label ? COLORS.white : COLORS.mutedSilver,
              backgroundColor: activeMenu === menu.label ? COLORS.graphite : 'transparent',
              fontFamily: 'Inter, sans-serif',
            }}
            onClick={() => setActiveMenu(activeMenu === menu.label ? null : menu.label)}
            onMouseEnter={() => {
              if (activeMenu !== null) setActiveMenu(menu.label);
            }}
          >
            {menu.label}
          </button>

          {activeMenu === menu.label && (
            <div
              className="absolute top-full left-0 z-50 min-w-[200px] py-1"
              style={{
                backgroundColor: COLORS.charcoal,
                border: `1px solid ${COLORS.iron}`,
                borderRadius: 4,
                boxShadow: '0 4px 16px rgba(0,0,0,0.5)',
              }}
            >
              {menu.items.map((item, idx) =>
                item.separator ? (
                  <div
                    key={`sep-${idx}`}
                    className="my-1 mx-2"
                    style={{ height: 1, backgroundColor: COLORS.iron }}
                  />
                ) : (
                  <MenuDropdownItem
                    key={`${item.label}-${idx}`}
                    item={item}
                    onClose={() => setActiveMenu(null)}
                  />
                )
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function MenuDropdownItem({ item, onClose }: { item: MenuItem; onClose: () => void }) {
  const [showSubmenu, setShowSubmenu] = useState(false);
  const itemRef = useRef<HTMLDivElement>(null);

  const hasSubmenu = !!item.submenu && item.submenu.length > 0;

  return (
    <div
      ref={itemRef}
      className="relative"
      onMouseEnter={() => hasSubmenu && setShowSubmenu(true)}
      onMouseLeave={() => hasSubmenu && setShowSubmenu(false)}
    >
      <button
        className="w-full flex items-center justify-between px-3 py-1.5 text-xs transition-colors duration-75"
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
        onClick={() => {
          if (!hasSubmenu && item.action) {
            item.action();
            onClose();
          }
        }}
      >
        <span>{item.label}</span>
        <div className="flex items-center gap-2">
          {item.shortcut && (
            <span style={{ color: COLORS.ash, fontSize: 10 }}>{item.shortcut}</span>
          )}
          {hasSubmenu && (
            <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
              <path d="M2 1L6 4L2 7" stroke={COLORS.ash} strokeWidth="1.5" />
            </svg>
          )}
        </div>
      </button>

      {showSubmenu && hasSubmenu && item.submenu && (
        <div
          className="absolute top-0 left-full z-50 min-w-[180px] py-1"
          style={{
            backgroundColor: COLORS.charcoal,
            border: `1px solid ${COLORS.iron}`,
            borderRadius: 4,
            boxShadow: '0 4px 16px rgba(0,0,0,0.5)',
          }}
        >
          {item.submenu.map((subItem, idx) =>
            subItem.separator ? (
              <div
                key={`subsep-${idx}`}
                className="my-1 mx-2"
                style={{ height: 1, backgroundColor: COLORS.iron }}
              />
            ) : (
              <button
                key={`${subItem.label}-${idx}`}
                className="w-full text-left px-3 py-1.5 text-xs transition-colors duration-75"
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
                onClick={() => {
                  if (subItem.action) subItem.action();
                  onClose();
                }}
              >
                {subItem.label}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}
