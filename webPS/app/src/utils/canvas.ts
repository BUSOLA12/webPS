export function createOffscreenCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function getCanvasContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Failed to get 2D context');
  return ctx;
}

export function canvasToDataUrl(canvas: HTMLCanvasElement, type = 'image/png', quality = 1): string {
  return canvas.toDataURL(type, quality);
}

export function canvasToBlob(canvas: HTMLCanvasElement, type = 'image/png', quality = 1): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(resolve, type, quality);
  });
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        loadImage(reader.result).then(resolve).catch(reject);
      }
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function createCheckerboardPattern(
  ctx: CanvasRenderingContext2D,
  size: number,
  color1: string,
  color2: string
): CanvasPattern {
  const canvas = createOffscreenCanvas(size * 2, size * 2);
  const c = canvas.getContext('2d')!;
  c.fillStyle = color1;
  c.fillRect(0, 0, size * 2, size * 2);
  c.fillStyle = color2;
  c.fillRect(0, 0, size, size);
  c.fillRect(size, size, size, size);
  return ctx.createPattern(canvas, 'repeat')!;
}

export function getImageData(ctx: CanvasRenderingContext2D, x = 0, y = 0, w?: number, h?: number): ImageData {
  const width = w ?? ctx.canvas.width;
  const height = h ?? ctx.canvas.height;
  return ctx.getImageData(x, y, width, height);
}

export function putImageData(ctx: CanvasRenderingContext2D, imageData: ImageData, x = 0, y = 0): void {
  ctx.putImageData(imageData, x, y);
}

export function clearCanvas(ctx: CanvasRenderingContext2D): void {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

export function fillCanvas(ctx: CanvasRenderingContext2D, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

export function copyCanvas(source: HTMLCanvasElement): HTMLCanvasElement {
  const canvas = createOffscreenCanvas(source.width, source.height);
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(source, 0, 0);
  return canvas;
}

export function resizeCanvas(
  source: HTMLCanvasElement,
  newWidth: number,
  newHeight: number
): HTMLCanvasElement {
  const canvas = createOffscreenCanvas(newWidth, newHeight);
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(source, 0, 0, newWidth, newHeight);
  return canvas;
}

export function getPixelColor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number
): { r: number; g: number; b: number; a: number } {
  const data = ctx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data;
  return { r: data[0], g: data[1], b: data[2], a: data[3] };
}

export function drawSoftBrush(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  hardness: number,
  color: string,
  opacity: number
): void {
  const halfSize = size / 2;
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, halfSize);
  const alpha = opacity / 100;

  if (hardness >= 100) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, halfSize, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    return;
  }

  const innerRadius = halfSize * (hardness / 100);
  const innerAlpha = alpha;
  const outerAlpha = 0;

  gradient.addColorStop(0, color + Math.round(innerAlpha * 255).toString(16).padStart(2, '0'));
  gradient.addColorStop(innerRadius / halfSize, color + Math.round(innerAlpha * 255).toString(16).padStart(2, '0'));
  gradient.addColorStop(1, color + Math.round(outerAlpha).toString(16).padStart(2, '0'));

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, halfSize, 0, Math.PI * 2);
  ctx.fill();
}

export function drawMarchingAnts(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  offset: number
): void {
  ctx.save();
  ctx.strokeStyle = '#3B8AFF';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.lineDashOffset = -offset;
  ctx.strokeRect(x, y, width, height);
  ctx.restore();
}

export function drawEllipseMarchingAnts(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  offset: number
): void {
  ctx.save();
  ctx.strokeStyle = '#3B8AFF';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.lineDashOffset = -offset;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function applyBrightnessContrast(
  imageData: ImageData,
  brightness: number,
  contrast: number
): ImageData {
  const data = imageData.data;
  const brightnessFactor = brightness;
  const contrastFactor = (259 * (contrast + 255)) / (255 * (259 - contrast));

  for (let i = 0; i < data.length; i += 4) {
    data[i] = clamp(contrastFactor * (data[i] + brightnessFactor) - contrastFactor * 128 + 128);
    data[i + 1] = clamp(contrastFactor * (data[i + 1] + brightnessFactor) - contrastFactor * 128 + 128);
    data[i + 2] = clamp(contrastFactor * (data[i + 2] + brightnessFactor) - contrastFactor * 128 + 128);
  }

  return imageData;
}

export function applyHueSaturation(
  imageData: ImageData,
  hue: number,
  saturation: number,
  lightness: number
): ImageData {
  const data = imageData.data;

  for (let i = 0; i < data.length; i += 4) {
    const hsl = rgbToHsl(data[i], data[i + 1], data[i + 2]);
    hsl.h = (hsl.h + hue) % 360;
    if (hsl.h < 0) hsl.h += 360;
    hsl.s = clamp(hsl.s * (1 + saturation / 100), 0, 100);
    hsl.l = clamp(hsl.l + lightness, 0, 100);
    const rgb = hslToRgb(hsl.h, hsl.s, hsl.l);
    data[i] = rgb.r;
    data[i + 1] = rgb.g;
    data[i + 2] = rgb.b;
  }

  return imageData;
}

export function applyInvert(imageData: ImageData): ImageData {
  const data = imageData.data;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 255 - data[i];
    data[i + 1] = 255 - data[i + 1];
    data[i + 2] = 255 - data[i + 2];
  }
  return imageData;
}

export function applyDesaturate(imageData: ImageData): ImageData {
  const data = imageData.data;
  for (let i = 0; i < data.length; i += 4) {
    const gray = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    data[i] = gray;
    data[i + 1] = gray;
    data[i + 2] = gray;
  }
  return imageData;
}

export function applyGaussianBlur(imageData: ImageData, radius: number): ImageData {
  if (radius <= 0) return imageData;
  const data = imageData.data;
  const width = imageData.width;
  const height = imageData.height;
  const output = new Uint8ClampedArray(data);

  const kernel = createGaussianKernel(radius);
  const kernelSize = kernel.length;
  const halfSize = Math.floor(kernelSize / 2);

  // Horizontal pass
  const temp = new Uint8ClampedArray(data);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      let weightSum = 0;
      for (let k = -halfSize; k <= halfSize; k++) {
        const px = clamp(x + k, 0, width - 1);
        const idx = (y * width + px) * 4;
        const weight = kernel[k + halfSize];
        r += data[idx] * weight;
        g += data[idx + 1] * weight;
        b += data[idx + 2] * weight;
        a += data[idx + 3] * weight;
        weightSum += weight;
      }
      const idx = (y * width + x) * 4;
      temp[idx] = r / weightSum;
      temp[idx + 1] = g / weightSum;
      temp[idx + 2] = b / weightSum;
      temp[idx + 3] = a / weightSum;
    }
  }

  // Vertical pass
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      let weightSum = 0;
      for (let k = -halfSize; k <= halfSize; k++) {
        const py = clamp(y + k, 0, height - 1);
        const idx = (py * width + x) * 4;
        const weight = kernel[k + halfSize];
        r += temp[idx] * weight;
        g += temp[idx + 1] * weight;
        b += temp[idx + 2] * weight;
        a += temp[idx + 3] * weight;
        weightSum += weight;
      }
      const idx = (y * width + x) * 4;
      output[idx] = r / weightSum;
      output[idx + 1] = g / weightSum;
      output[idx + 2] = b / weightSum;
      output[idx + 3] = a / weightSum;
    }
  }

  return new ImageData(output, width, height);
}

function createGaussianKernel(radius: number): number[] {
  const size = Math.ceil(radius * 3) * 2 + 1;
  const kernel: number[] = [];
  const sigma = radius;
  const halfSize = Math.floor(size / 2);
  let sum = 0;

  for (let i = -halfSize; i <= halfSize; i++) {
    const value = Math.exp(-(i * i) / (2 * sigma * sigma));
    kernel.push(value);
    sum += value;
  }

  return kernel.map(v => v / sum);
}

function clamp(v: number, min = 0, max = 255): number {
  return Math.min(max, Math.max(min, v));
}

function rgbToHsl(r: number, g: number, b: number) {
  const rNorm = r / 255;
  const gNorm = g / 255;
  const bNorm = b / 255;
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
  const hNorm = h / 360;
  const sNorm = s / 100;
  const lNorm = l / 100;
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
