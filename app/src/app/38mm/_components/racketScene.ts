import {
  AmbientLight,
  BoxGeometry,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Path,
  PerspectiveCamera,
  Scene,
  Shape,
  SRGBColorSpace,
  WebGLRenderer,
} from "three";
import { HOLES } from "../_lib/shapes";

/** SVG units (400 × 1000 box) to scene units: 100 SVG units = 1 scene unit, y flipped, centred at x = 200. */
const sx = (x: number) => (x - 200) / 100;
const sy = (y: number) => (480 - y) / 100;

function teardropHead(): Shape {
  // Same outline as HEAD_PATHS.teardrop, drawn with three's path API.
  const s = new Shape();
  s.moveTo(sx(200), sy(20));
  s.bezierCurveTo(sx(305), sy(20), sx(372), sy(100), sx(372), sy(215));
  s.bezierCurveTo(sx(372), sy(330), sx(330), sy(420), sx(282), sy(500));
  s.bezierCurveTo(sx(262), sy(534), sx(252), sy(560), sx(250), sy(610));
  s.lineTo(sx(150), sy(610));
  s.bezierCurveTo(sx(148), sy(560), sx(138), sy(534), sx(118), sy(500));
  s.bezierCurveTo(sx(70), sy(420), sx(28), sy(330), sx(28), sy(215));
  s.bezierCurveTo(sx(28), sy(100), sx(95), sy(20), sx(200), sy(20));
  for (const [x, y] of HOLES) {
    const h = new Path();
    h.absarc(sx(x), sy(y), 0.075, 0, Math.PI * 2, true);
    s.holes.push(h);
  }
  return s;
}

export interface RacketScene {
  /** 0 = first view (edge-on three-quarter), 1 = face-on. */
  setProgress(p: number): void;
  resize(width: number, height: number): void;
  dispose(): void;
}

/**
 * Builds the unbranded 38MM shape model procedurally: no downloaded model, no textures.
 * Renders on demand only (when progress or size changes), so an idle page costs no GPU time.
 */
export function createRacketScene(canvas: HTMLCanvasElement, opts: { animate: boolean }): RacketScene {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 21);

  const depth = 0.5; // 38 mm at this model's scale
  const headGeo = new ExtrudeGeometry(teardropHead(), {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 48,
  });
  headGeo.translate(0, 0, -depth / 2);
  const face = new MeshStandardMaterial({ color: 0x24282f, roughness: 0.6, metalness: 0.25 });
  const rim = new MeshStandardMaterial({ color: 0x3d434d, roughness: 0.4, metalness: 0.45 });
  const head = new Mesh(headGeo, [face, rim]);

  const grip = new MeshStandardMaterial({ color: 0x101114, roughness: 0.85, metalness: 0 });
  const handle = new Mesh(new CylinderGeometry(0.33, 0.36, 3.0, 32), grip);
  handle.position.set(0, sy(640) - 1.5, 0);
  const cap = new Mesh(new CylinderGeometry(0.44, 0.44, 0.3, 32), rim);
  cap.position.set(0, sy(640) - 3.05, 0);
  const band = new Mesh(new BoxGeometry(0.78, 0.07, depth + 0.1), new MeshStandardMaterial({ color: 0xff4d00, roughness: 0.5 }));
  band.position.set(0, sy(612), 0);

  const racket = new Group();
  racket.add(head, handle, cap, band);
  racket.position.y = 0.2;
  const pivot = new Group();
  pivot.add(racket);
  scene.add(pivot);

  scene.add(new AmbientLight(0xffffff, 0.55));
  const key = new DirectionalLight(0xffffff, 2.2);
  key.position.set(4, 6, 9);
  const rimLight = new DirectionalLight(0xff4d00, 3.2);
  rimLight.position.set(-7, 3, -4);
  const fill = new DirectionalLight(0xbfc6d1, 0.6);
  fill.position.set(-3, -5, 6);
  scene.add(key, rimLight, fill);

  let progress = 0;
  let frame = 0;
  let disposed = false;
  const start = performance.now();

  const apply = (t: number) => {
    const p = Math.min(1, Math.max(0, progress));
    const sway = opts.animate ? Math.sin(t / 1600) * 0.06 : 0;
    pivot.rotation.set(0.18 - p * 0.12, -1.15 + p * 1.2 + sway, 0.42 - p * 0.18);
  };

  const draw = () => {
    frame = 0;
    if (disposed) return;
    apply(performance.now() - start);
    renderer.render(scene, camera);
    if (opts.animate) frame = requestAnimationFrame(draw);
  };
  const request = () => {
    if (!frame && !disposed) frame = requestAnimationFrame(draw);
  };

  return {
    setProgress(p) {
      progress = p;
      request();
    },
    resize(width, height) {
      if (width <= 0 || height <= 0) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      // Keep the whole racket in frame on tall, narrow stages.
      const a = width / height;
      camera.position.z = a < 0.75 ? 28 : a < 1 ? 25 : 21;
      camera.updateProjectionMatrix();
      request();
    },
    dispose() {
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      scene.traverse((o) => {
        if (o instanceof Mesh) {
          o.geometry.dispose();
          const m = o.material;
          (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose());
        }
      });
      renderer.dispose();
    },
  };
}
