import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const vertexShader = `
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const fragmentShader = `
precision highp float;

uniform float uTime;
uniform vec2 uViewportRes;
uniform float uAngle;
uniform float uLineCount;
uniform float uLineWidth;
uniform float uLineSpeed;
uniform float uAmplitude;
uniform float uAmpFreq;
uniform float uDashCount;
uniform float uDashGap;
uniform float uDashBinary;
uniform float uGlitchAngle;
uniform float uGlitchSpeed;
uniform vec3 uColor;
uniform float uOpacity;

varying vec2 vUv;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }

float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
    vec2 i  = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1;
    i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m*m;
    m = m*m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
}

float edge(float v) {
    return smoothstep(0.0, fwidth(v), v);
}

float customSmoothMin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
}

mat2 rot2(float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, -s, s, c);
}

vec2 linesMod(vec2 p, float angle) {
    vec2 r = rot2(angle);
    p = r * p;
    float spacing = 0.12;
    float halfSpacing = spacing * 0.5;
    float rep = mod(p.x + halfSpacing, spacing) - halfSpacing;
    return vec2(rep, p.y);
}

float line(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h);
}

float LineSegment(vec2 p, vec2 a, vec2 b, float radius) {
    float d = line(p, a, b);
    float segmentMask = smoothstep(radius, radius * 0.5, d);
    float capA = smoothstep(radius, radius * 0.5, length(p - a));
    float capB = smoothstep(radius, radius * 0.5, length(p - b));
    float capMask = max(capA, capB);
    return max(segmentMask, capMask * 0.3);
}

float LineDistance(vec2 uv, float lineWidth, float offset, float angle) {
    vec2 r = rot2(angle);
    vec2 p = r * uv;
    float spacing = 0.12;
    float idx = floor((p.x + offset) / spacing);
    float n = snoise(vec2(idx * 0.1, uTime * 0.02));
    float wave = sin(p.y * uAmpFreq * 6.28 + uTime * uLineSpeed + n * 3.14) * uAmplitude;
    float lineX = idx * spacing + spacing * 0.5 - offset;
    float dist = abs(p.x - lineX + wave);
    float dashPattern = step(0.5, fract(p.y * uDashCount + idx * 0.5 + uTime * 0.03));
    if (uDashBinary > 0.5) {
        dashPattern = step(uDashGap / uDashCount, fract(p.y * uDashCount * 2.0 + idx));
    }
    float d = smoothstep(lineWidth * 0.5 + fwidth(dist), lineWidth * 0.5, dist) * dashPattern;
    return d;
}

float glitchAngle(vec2 uv, float m, float t, float amp, float ma) {
    float n = snoise(vec2(uv.y * 3.0 + t * uGlitchSpeed, t * 0.1));
    float offset = n * amp;
    return ma + offset;
}

float glitchAngle2(vec2 uv, float m, float t, float amp, float ma) {
    float n = snoise(vec2(uv.x * 2.0 - t * uGlitchSpeed * 0.7, t * 0.15 + 10.0));
    float offset = n * amp;
    return ma + offset;
}

void main() {
    vec2 uv = (gl_FragCoord.xy - uViewportRes * 0.5) / min(uViewportRes.x, uViewportRes.y);
    float t = uTime;
    float aspect = uViewportRes.x / uViewportRes.y;
    uv.x *= aspect;
    float noiseDisp = snoise(vec3(uv * 0.5, t * 0.01)) * 0.15 * 0.015;
    uv += noiseDisp;
    float angle1 = glitchAngle(uv, 0.0, t, uGlitchAngle, uAngle);
    float angle2 = glitchAngle2(uv, 0.0, t, uGlitchAngle * 0.7, uAngle);
    float angle3 = glitchAngle(uv, 1.0, t + 5.0, uGlitchAngle * 0.5, uAngle + 0.3);
    float d1 = LineDistance(uv, uLineWidth, 0.0, angle1);
    float d2 = LineDistance(uv, uLineWidth * 0.8, 0.5, angle2);
    float d3 = LineDistance(uv, uLineWidth * 1.2, 0.25, angle3);
    float d = customSmoothMin(customSmoothMin(1.0 - d1, 1.0 - d2, 0.02), 1.0 - d3, 0.02);
    float line = edge(d);
    vec3 col = uColor * line * uOpacity;
    float sparkle = smoothstep(0.08, 0.0, d) * 0.8;
    col += uColor * 1.5 * sparkle;
    float perlinLine = snoise(uv * 5.0 + t * 0.01) * 0.5 + 0.5;
    col += uColor * perlinLine * 0.03;
    float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 0.04;
    col += grain;
    gl_FragColor = vec4(col, line * uOpacity);
}
`;

interface SplashScreenProps {
  onComplete: () => void;
}

export default function SplashScreen({ onComplete }: SplashScreenProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const frameRef = useRef<number>(0);
  const [visible, setVisible] = useState(true);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x000000, 0.001);

    const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 500);
    camera.position.set(0, -10, 100);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 1);
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const uniforms = {
      uTime: { value: 0 },
      uViewportRes: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
      uAngle: { value: Math.PI / 3.0 },
      uLineCount: { value: 150.0 },
      uLineWidth: { value: 0.05 },
      uLineSpeed: { value: 0.05 },
      uAmplitude: { value: 0.15 },
      uAmpFreq: { value: 0.02 },
      uDashCount: { value: 6.0 },
      uDashGap: { value: 3.0 },
      uDashBinary: { value: 1.0 },
      uGlitchAngle: { value: 0.5 },
      uGlitchSpeed: { value: 0.2 },
      uColor: { value: new THREE.Vector3(0.784, 0.643, 0.392) },
      uOpacity: { value: 1.0 },
    };

    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      transparent: true,
      depthWrite: false,
    });

    const geometry = new THREE.PlaneGeometry(300, 300);
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const clock = new THREE.Clock();

    function animate() {
      frameRef.current = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      uniforms.uTime.value = elapsed;
      renderer.render(scene, camera);
    }
    animate();

    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      uniforms.uViewportRes.value.set(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Auto-dismiss after 2.5s
    const timer = setTimeout(() => {
      handleDismiss();
    }, 2500);

    const handleKeyDown = () => handleDismiss();
    const handleClick = () => handleDismiss();
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('click', handleClick);

    let dismissed = false;
    function handleDismiss() {
      if (dismissed) return;
      dismissed = true;
      clearTimeout(timer);
      setFadeOut(true);
      setTimeout(() => {
        cancelAnimationFrame(frameRef.current);
        renderer.dispose();
        geometry.dispose();
        material.dispose();
        if (container.contains(renderer.domElement)) {
          container.removeChild(renderer.domElement);
        }
        setVisible(false);
        onComplete();
      }, 600);
    }

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('click', handleClick);
      cancelAnimationFrame(frameRef.current);
      renderer.dispose();
      geometry.dispose();
      material.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [onComplete]);

  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-black"
      style={{
        opacity: fadeOut ? 0 : 1,
        transform: fadeOut ? 'scale(1.05)' : 'scale(1)',
        transition: 'opacity 0.6s cubic-bezier(0.16, 1, 0.3, 1), transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      {/* Three.js canvas container */}
      <div ref={containerRef} className="absolute inset-0" />

      {/* Film grain overlay */}
      <div
        className="absolute inset-0 pointer-events-none z-10"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
          mixBlendMode: 'overlay',
          opacity: 0.06,
        }}
      />

      {/* Text content */}
      <div className="relative z-20 flex flex-col items-center mt-[30vh]">
        <h1
          className="text-2xl font-bold tracking-[0.05em]"
          style={{
            color: '#C8A464',
            fontFamily: 'Inter, sans-serif',
            opacity: fadeOut ? 0 : 1,
            transform: fadeOut ? 'translateY(-10px)' : 'translateY(0)',
            transition: 'opacity 0.4s, transform 0.4s',
          }}
        >
          Weave Studio
        </h1>
        <p
          className="mt-2 text-xs"
          style={{
            color: '#5A5A5A',
            fontFamily: 'Inter, sans-serif',
            animation: 'pulse 2s ease-in-out infinite',
          }}
        >
          Loading...
        </p>
      </div>

      {/* Version */}
      <div
        className="absolute bottom-4 right-4 z-20 text-[10px]"
        style={{ color: '#3E3E3E', fontFamily: 'Inter, sans-serif' }}
      >
        v1.0.0
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.5; }
          50% { opacity: 1; }
        }
      `}</style>
    </div>
  );
}
