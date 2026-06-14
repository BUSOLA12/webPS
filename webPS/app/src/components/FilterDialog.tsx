import { useState } from 'react';
import { X } from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { COLORS, FILTER_CATEGORIES } from '@/utils/constants';

interface FilterDialogProps {
  onClose: () => void;
}

export default function FilterDialog({ onClose }: FilterDialogProps) {
  const [activeCategory, setActiveCategory] = useState('blur');
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [params, setParams] = useState<Record<string, number>>({});
  const { applyFilter } = useAppStore();

  const getFilterParams = (filterType: string) => {
    switch (filterType) {
      case 'gaussian-blur':
        return { radius: 5 };
      case 'box-blur':
        return { radius: 5 };
      case 'motion-blur':
        return { distance: 10, angle: 0 };
      case 'unsharp-mask':
        return { amount: 100, radius: 1, threshold: 0 };
      case 'pinch':
        return { amount: 50 };
      case 'twirl':
        return { angle: 90 };
      case 'find-edges':
        return {};
      case 'oil-paint':
        return { brushSize: 4 };
      case 'emboss':
        return { angle: 135, height: 1, amount: 100 };
      case 'add-noise':
        return { amount: 10, distribution: 0 };
      case 'reduce-noise':
        return { strength: 10 };
      case 'lens-flare':
        return { brightness: 100 };
      case 'clouds':
        return {};
      default:
        return {};
    }
  };

  const getFilterLabel = (filterType: string) => {
    return filterType
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  };

  const handleSelectFilter = (filterType: string) => {
    setActiveFilter(filterType);
    const newParams = getFilterParams(filterType) as Record<string, number>;
    setParams(newParams);
  };

  const handleApply = () => {
    if (!activeFilter) return;
    const allParams: Record<string, number | boolean> = { ...params };
    applyFilter(activeFilter, allParams);
    onClose();
  };

  const currentCategory = FILTER_CATEGORIES.find((c) => c.id === activeCategory);

  return (
    <div
      className="fixed inset-0 z-[9998] flex items-center justify-center"
      style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
    >
      <div
        className="flex flex-col"
        style={{
          width: 480,
          maxHeight: '80vh',
          backgroundColor: COLORS.charcoal,
          border: `1px solid ${COLORS.iron}`,
          borderRadius: 6,
          boxShadow: '0 12px 48px rgba(0,0,0,0.7)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-4 py-3"
          style={{ borderBottom: `1px solid ${COLORS.iron}` }}
        >
          <h2
            className="text-base font-medium"
            style={{ color: COLORS.white, fontFamily: 'Inter, sans-serif' }}
          >
            Filter Gallery
          </h2>
          <button
            className="flex items-center justify-center transition-colors"
            style={{ width: 24, height: 24 }}
            onClick={onClose}
            onMouseEnter={(e) => (e.currentTarget.style.color = COLORS.warmGold)}
            onMouseLeave={(e) => (e.currentTarget.style.color = COLORS.ash)}
          >
            <X size={16} color={COLORS.ash} />
          </button>
        </div>

        {/* Category Tabs */}
        <div className="flex" style={{ borderBottom: `1px solid ${COLORS.iron}` }}>
          {FILTER_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              className="px-3 py-2 text-xs transition-colors"
              style={{
                color: activeCategory === cat.id ? COLORS.warmGold : COLORS.ash,
                borderBottom: activeCategory === cat.id ? `2px solid ${COLORS.warmGold}` : '2px solid transparent',
                fontFamily: 'Inter, sans-serif',
              }}
              onClick={() => setActiveCategory(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex flex-1 overflow-hidden">
          {/* Filter List */}
          <div
            className="w-40 overflow-y-auto"
            style={{
              borderRight: `1px solid ${COLORS.iron}`,
              backgroundColor: COLORS.obsidian,
            }}
          >
            {currentCategory?.filters.map((filter) => (
              <button
                key={filter}
                className="w-full text-left px-3 py-2 text-xs transition-colors"
                style={{
                  color: activeFilter === filter ? COLORS.warmGold : COLORS.mutedSilver,
                  backgroundColor: activeFilter === filter ? COLORS.graphite : 'transparent',
                  fontFamily: 'Inter, sans-serif',
                }}
                onClick={() => handleSelectFilter(filter)}
              >
                {getFilterLabel(filter)}
              </button>
            ))}
          </div>

          {/* Parameters */}
          <div className="flex-1 p-4 overflow-y-auto">
            {activeFilter ? (
              <div className="flex flex-col gap-3">
                <h3
                  className="text-sm font-medium"
                  style={{ color: COLORS.mutedSilver, fontFamily: 'Inter, sans-serif' }}
                >
                  {getFilterLabel(activeFilter)}
                </h3>

                {Object.entries(params).map(([key, value]) => (
                  <div key={key} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <span
                        className="text-[11px] capitalize"
                        style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}
                      >
                        {key}
                      </span>
                      <input
                        type="number"
                        value={value}
                        onChange={(e) =>
                          setParams({ ...params, [key]: Number(e.target.value) })
                        }
                        className="text-[11px] text-right px-1"
                        style={{
                          width: 50,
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
                      max={key === 'radius' ? 100 : key === 'angle' ? 360 : 100}
                      value={value}
                      onChange={(e) =>
                        setParams({ ...params, [key]: Number(e.target.value) })
                      }
                      className="w-full h-1 appearance-none rounded"
                      style={{
                        background: `linear-gradient(to right, ${COLORS.warmGold} ${(value / 100) * 100}%, ${COLORS.iron} ${(value / 100) * 100}%)`,
                      }}
                    />
                  </div>
                ))}

                {Object.keys(params).length === 0 && (
                  <p className="text-xs" style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}>
                    This filter has no parameters.
                  </p>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-center h-full">
                <p className="text-xs" style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}>
                  Select a filter to configure
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-end gap-2 px-4 py-3"
          style={{ borderTop: `1px solid ${COLORS.iron}` }}
        >
          <button
            className="px-4 py-1.5 text-xs transition-colors"
            style={{
              color: COLORS.mutedSilver,
              border: `1px solid ${COLORS.iron}`,
              borderRadius: 3,
              fontFamily: 'Inter, sans-serif',
              backgroundColor: 'transparent',
            }}
            onClick={onClose}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = COLORS.graphite)}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            Cancel
          </button>
          <button
            className="px-4 py-1.5 text-xs transition-colors"
            style={{
              color: COLORS.obsidian,
              backgroundColor: COLORS.warmGold,
              borderRadius: 3,
              fontFamily: 'Inter, sans-serif',
              fontWeight: 500,
            }}
            onClick={handleApply}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = COLORS.paleGold)}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = COLORS.warmGold)}
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
}
