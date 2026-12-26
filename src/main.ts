import './style.css';
import { DialogueEngine } from './dialogue/dialogueEngine';
import { SheikhTentCanvas2DFallback } from './scene/canvas2dFallback';
import { SheikhTentScene, type SceneCallbacks } from './scene/sheikhTentScene';
import { DialogueBar } from './ui/dialogueBar';
import { Phase1Hud } from './ui/phase1Hud';

interface SceneController {
  setShowColliders(show: boolean): void;
  getShowColliders(): boolean;
  setInputBlocked(blocked: boolean): void;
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
  let dialogueBar: DialogueBar | null = null;
  const dialogueEngine = new DialogueEngine();

  const openOpeningDialogue = (): void => {
    const snap = dialogueEngine.startOpening();
    dialogueBar?.show();
    dialogueBar?.render(snap);
  };

  const openKnot = (knotName: string): void => {
    const snap = dialogueEngine.startKnot(knotName);
    dialogueBar?.show();
    dialogueBar?.render(snap);
  };

  const callbacks: SceneCallbacks = {
    onHoverProp: (label) => hud?.setHoverLabel(label),
    onSelectProp: (propId) => {
      if (propId === 'sheikh_awwad_npc') {
        openOpeningDialogue();
      } else if (propId === 'overturned_saddle_clue') {
        openKnot('inspect_saddle');
      }
    },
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
    onOpenDialogue: openOpeningDialogue,
    onToggleColliders: () => {
      const next = !scene.getShowColliders();
      scene.setShowColliders(next);
      return next;
    },
    onReset: () => scene.resetViewAndPlayer(),
    onZoomIn: () => scene.adjustZoom(0.14),
    onZoomOut: () => scene.adjustZoom(-0.14),
  });

  dialogueBar = new DialogueBar(
    hudContainer,
    {
      onContinue: () => {
        dialogueBar?.render(dialogueEngine.advance());
      },
      onChoose: (index) => {
        dialogueBar?.render(dialogueEngine.choose(index));
      },
      onClose: () => {
        scene.setInputBlocked(false);
        hud?.setDialogueOpen(false);
      },
      onRestart: () => {
        dialogueBar?.render(dialogueEngine.startOpening());
      },
    },
    (visible) => {
      scene.setInputBlocked(visible);
      hud?.setDialogueOpen(visible);
    }
  );

  // Start straight into the opening Ink scene as featured in Phase 2
  openOpeningDialogue();

  // Keyboard shortcut (C) to toggle collision wireframes on desktop
  window.addEventListener('keydown', (e) => {
    if (e.key === 'c' || e.key === 'C' || e.key === 'ؤ') {
      const next = !scene.getShowColliders();
      scene.setShowColliders(next);
      hud?.setColliderToggleState(next);
    } else if ((e.key === ' ' || e.key === 'Enter') && dialogueBar?.isVisible()) {
      const snap = dialogueEngine.getSnapshot();
      if (snap.canContinue) {
        e.preventDefault();
        dialogueBar.render(dialogueEngine.advance());
      }
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
