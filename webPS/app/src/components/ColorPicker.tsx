import { useState, useEffect, useRef, useCallback } from 'react';
import { hexToRgb, rgbToHex, hexToHsb, hsbToHex, hsbToRgb } from '@/utils/color';
import { COLORS } from '@/utils/constants';
import { clamp } from '@/utils/math';

interface ColorPickerProps {
  color: string;
  onChange: (color: string) => void;
  onClose: () => void;
}

type ColorMode = 'hsb' | 'rgb' | 'hex';

export default function ColorPicker({ color, onChange, onClose }: ColorPickerProps) {
  const [mode, setMode] = useState<ColorMode>('hsb');
  const pickerRef = useRef<HTMLDivElement>(null);
  const hueCanvasRef = useRef<HTMLCanvasElement>(null);
  const sbCanvasRef = useRef<HTMLCanvasElement>(null);

  const hsb = hexToHsb(color);
  const [h, setH] = useState(hsb.h);
  const [s, setS] = useState(hsb.s);
  const [b, setB] = useState(hsb.b);

  useEffect(() => {
    const newHsb = hexToHsb(color);
    setH(newHsb.h);
    setS(newHsb.s);
    setB(newHsb.b);
  }, [color]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        onClose();
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  useEffect(() => {
    drawHueSlider();
    drawSBField();
  }, [h, s, b]);

  const drawHueSlider = () => {
    const canvas = hueCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const w = canvas.width;
    const h = canvas.height;

    for (let x = 0; x < w; x++) {
      const hue = (x / w) * 360;
      ctx.fillStyle = `hsl(${hue}, 100%, 50%)`;
      ctx.fillRect(x, 0, 1, h);
    }
  };

  const drawSBField = () => {
    const canvas = sbCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const w = canvas.width;
    const h = canvas.height;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const sat = x / w;
        const bri = 1 - y / h;
        const rgb = hsbToRgb(h, sat * 100, bri * 100);
        ctx.fillStyle = `rgb(${rgb.r},${rgb.g},${rgb.b})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  };

  const handleSBChange = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = sbCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    const y = clamp((e.clientY - rect.top) / rect.height, 0, 1);
    setS(x * 100);
    setB((1 - y) * 100);
    onChange(hsbToHex(h, x * 100, (1 - y) * 100));
  }, [h, onChange]);

  const handleHueChange = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = hueCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    setH(x * 360);
    onChange(hsbToHex(x * 360, s, b));
  }, [s, b, onChange]);

  const { r, g, b: bv } = hexToRgb(color);

  return (
    <div
      ref={pickerRef}
      className="flex flex-col gap-2 p-3"
      style={{
        width: 220,
        backgroundColor: COLORS.charcoal,
        border: `1px solid ${COLORS.iron}`,
        borderRadius: 4,
        boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
      }}
    >
      {/* Current color preview */}
      <div className="flex items-center gap-2">
        <div
          className="rounded"
          style={{
            width: 36,
            height: 36,
            backgroundColor: color,
            border: `1px solid ${COLORS.iron}`,
          }}
        />
        <div className="flex flex-col">
          <span
            className="text-[11px] font-medium"
            style={{ color: COLORS.mutedSilver, fontFamily: 'Inter, sans-serif' }}
          >
            {color.toUpperCase()}
          </span>
          <span className="text-[10px]" style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}>
            RGB: {r}, {g}, {bv}
          </span>
        </div>
      </div>

      {/* Saturation/Brightness field */}
      <canvas
        ref={sbCanvasRef}
        width={180}
        height={140}
        className="cursor-crosshair rounded"
        style={{
          width: 180,
          height: 140,
          border: `1px solid ${COLORS.iron}`,
        }}
        onClick={handleSBChange}
        onMouseDown={() => {
          const handleMove = (ev: MouseEvent) => {
            handleSBChange(ev as unknown as React.MouseEvent<HTMLCanvasElement>);
          };
          const handleUp = () => {
            document.removeEventListener('mousemove', handleMove);
            document.removeEventListener('mouseup', handleUp);
          };
          document.addEventListener('mousemove', handleMove);
          document.addEventListener('mouseup', handleUp);
        }}
      >
        {/* Indicator dot */}
        <div
          className="absolute pointer-events-none"
          style={{
            left: (s / 100) * 180,
            top: (1 - b / 100) * 140,
            width: 8,
            height: 8,
            borderRadius: '50%',
            border: '2px solid white',
            boxShadow: '0 0 2px rgba(0,0,0,0.5)',
            transform: 'translate(-50%, -50%)',
          }}
        />
      </canvas>

      {/* Hue slider */}
      <canvas
        ref={hueCanvasRef}
        width={180}
        height={16}
        className="cursor-pointer rounded"
        style={{
          width: 180,
          height: 16,
          border: `1px solid ${COLORS.iron}`,
        }}
        onClick={handleHueChange}
      />

      {/* Mode tabs */}
      <div className="flex gap-1">
        {(['hsb', 'rgb', 'hex'] as ColorMode[]).map((m) => (
          <button
            key={m}
            className="flex-1 text-[10px] py-1 transition-colors uppercase"
            style={{
              backgroundColor: mode === m ? COLORS.graphite : COLORS.obsidian,
              border: `1px solid ${mode === m ? COLORS.warmGold : COLORS.iron}`,
              borderRadius: 3,
              color: mode === m ? COLORS.warmGold : COLORS.ash,
              fontFamily: 'Inter, sans-serif',
            }}
            onClick={() => setMode(m)}
          >
            {m}
          </button>
        ))}
      </div>

      {/* Mode-specific inputs */}
      {mode === 'hsb' && (
        <div className="flex flex-col gap-1">
          <NumberInput label="H" value={Math.round(h)} min={0} max={360} onChange={(v) => { setH(v); onChange(hsbToHex(v, s, b)); }} />
          <NumberInput label="S" value={Math.round(s)} min={0} max={100} onChange={(v) => { setS(v); onChange(hsbToHex(h, v, b)); }} />
          <NumberInput label="B" value={Math.round(b)} min={0} max={100} onChange={(v) => { setB(v); onChange(hsbToHex(h, s, v)); }} />
        </div>
      )}

      {mode === 'rgb' && (
        <div className="flex flex-col gap-1">
          <NumberInput label="R" value={r} min={0} max={255} onChange={(v) => onChange(rgbToHex(v, g, bv))} />
          <NumberInput label="G" value={g} min={0} max={255} onChange={(v) => onChange(rgbToHex(r, v, bv))} />
          <NumberInput label="B" value={bv} min={0} max={255} onChange={(v) => onChange(rgbToHex(r, g, v))} />
        </div>
      )}

      {mode === 'hex' && (
        <div className="flex items-center gap-1">
          <span className="text-[11px]" style={{ color: COLORS.ash }}>#</span>
          <input
            type="text"
            value={color.replace('#', '').toUpperCase()}
            maxLength={6}
            onChange={(e) => {
              const val = e.target.value.replace(/[^0-9A-Fa-f]/g, '');
              if (val.length === 6) {
                onChange(`#${val.toUpperCase()}`);
              }
            }}
            className="flex-1 text-[11px] px-1"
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
      )}

      {/* Recent colors */}
      <div className="flex flex-wrap gap-1 mt-1">
        {['#FFFFFF', '#000000', '#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF', '#00FFFF', '#C8A464', '#808080'].map(
          (c) => (
            <button
              key={c}
              className="transition-transform hover:scale-110"
              style={{
                width: 16,
                height: 16,
                backgroundColor: c,
                border: `1px solid ${COLORS.iron}`,
                borderRadius: 2,
              }}
              onClick={() => onChange(c)}
            />
          )
        )}
      </div>
    </div>
  );
}

function NumberInput({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center gap-1">
      <span
        className="text-[10px] w-3"
        style={{ color: COLORS.ash, fontFamily: 'Inter, sans-serif' }}
      >
        {label}
      </span>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange(clamp(Number(e.target.value), min, max))}
        className="flex-1 text-[11px] px-1"
        style={{
          height: 18,
          backgroundColor: COLORS.obsidian,
          border: `1px solid ${COLORS.iron}`,
          borderRadius: 3,
          color: COLORS.mutedSilver,
          fontFamily: 'Inter, sans-serif',
        }}
      />
    </div>
  );
}
