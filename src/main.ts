import './style.css';
import { SheikhTentCanvas2DFallback } from './scene/canvas2dFallback';
import { SheikhTentScene, type SceneCallbacks } from './scene/sheikhTentScene';
import { Phase1Hud } from './ui/phase1Hud';

interface SceneController {
  setShowColliders(show: boolean): void;
  getShowColliders(): boolean;
  resetViewAndPlayer(): void;
  adjustZoom(delta: number): void;
  getSceneInfo(): { name: string; subtitle: string };
}

function showFatalError(container: HTMLElement, err: unknown): void {
  const msg = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
  container.innerHTML = `
    <div style="position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;background:#1F2A44;color:#F1E9DA;font-family:'Tajawal',sans-serif;direction:rtl;text-align:center;">
      <div style="max-width:420px;background:#1E1A17;border:1px solid #9C3B2E;padding:18px 20px;border-radius:6px;">
        <h2 style="margin:0 0 8px;font-size:1.15rem;color:#D9B77C;">تعذّر تشغيل المشهد</h2>
        <p style="margin:0 0 10px;font-size:0.9rem;opacity:0.9;">تفاصيل الخطأ:</p>
        <code style="display:block;font-size:0.78rem;direction:ltr;word-break:break-word;background:#120F0C;padding:8px;border-radius:4px;color:#F1E9DA;">${msg}</code>
      </div>
    </div>
  `;
}

function bootstrap(): void {
  const canvasContainer = document.getElementById('canvas-container');
  const hudContainer = document.getElementById('hud-layer');
  if (!canvasContainer || !hudContainer) return;

  let hud: Phase1Hud | null = null;
  const callbacks: SceneCallbacks = {
    onHoverProp: (label) => hud?.setHoverLabel(label),
    onFirstMove: () => hud?.hideHint(),
    onPlayerStatus: (status) => hud?.updateStatus(status),
    onAdjustedTarget: (hitLabel) => {
      if (hitLabel) hud?.showAdjustedNotice(hitLabel);
    },
  };

  let scene: SceneController;
  try {
    scene = new SheikhTentScene(canvasContainer, callbacks);
  } catch (webglErr) {
    console.warn('WebGL unavailable, falling back to 2D isometric canvas:', webglErr);
    // Clear any partial canvas left behind before initializing 2D fallback
    canvasContainer.innerHTML = '';
    try {
      scene = new SheikhTentCanvas2DFallback(canvasContainer, callbacks);
    } catch (fallbackErr) {
      showFatalError(hudContainer, fallbackErr);
      return;
    }
  }

  const info = scene.getSceneInfo();
  hud = new Phase1Hud(hudContainer, {
    sceneName: info.name,
    sceneSubtitle: info.subtitle,
    onToggleColliders: () => {
      const next = !scene.getShowColliders();
      scene.setShowColliders(next);
      return next;
    },
    onReset: () => scene.resetViewAndPlayer(),
    onZoomIn: () => scene.adjustZoom(0.14),
    onZoomOut: () => scene.adjustZoom(-0.14),
  });

  // Keyboard shortcut (C) to toggle collision wireframes on desktop
  window.addEventListener('keydown', (e) => {
    if (e.key === 'c' || e.key === 'C' || e.key === 'ؤ') {
      const next = !scene.getShowColliders();
      scene.setShowColliders(next);
      hud?.setColliderToggleState(next);
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
