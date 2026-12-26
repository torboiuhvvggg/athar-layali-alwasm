import './style.css';
import { VOICES } from './data/voices';
import { DialogueEngine } from './dialogue/dialogueEngine';
import { SheikhTentCanvas2DFallback } from './scene/canvas2dFallback';
import { SheikhTentScene, type SceneCallbacks } from './scene/sheikhTentScene';
import { VoicesAndChecksState } from './systems/voicesAndChecks';
import { CouncilPanel } from './ui/councilPanel';
import { DialogueBar } from './ui/dialogueBar';
import { DiceRollOverlay } from './ui/diceRollOverlay';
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

  const voicesState = new VoicesAndChecksState();
  const dialogueEngine = new DialogueEngine();

  let hud: Phase1Hud | null = null;
  let dialogueBar: DialogueBar | null = null;
  let councilPanel: CouncilPanel | null = null;
  let diceOverlay: DiceRollOverlay | null = null;
  let scene: SceneController;
  let rollingActive = false;

  const syncBlockedState = (): void => {
    const blocked =
      Boolean(dialogueBar?.isVisible()) || Boolean(councilPanel?.isVisible()) || rollingActive;
    scene.setInputBlocked(blocked);
    hud?.setDialogueOpen(Boolean(dialogueBar?.isVisible()) || Boolean(councilPanel?.isVisible()));
  };

  const syncFinjanDisplays = (): void => {
    hud?.setFinjanCount(voicesState.getFinjans());
    dialogueBar?.refresh();
  };

  const openOpeningDialogue = (): void => {
    const snap = dialogueEngine.startOpening(voicesState.getAllLevels());
    dialogueBar?.show();
    dialogueBar?.render(snap);
    syncBlockedState();
  };

  const openKnot = (knotName: string): void => {
    const snap = dialogueEngine.startKnot(knotName, voicesState.getAllLevels());
    dialogueBar?.show();
    dialogueBar?.render(snap);
    syncBlockedState();
  };

  const openCouncil = (): void => {
    councilPanel?.show();
    syncBlockedState();
  };

  const callbacks: SceneCallbacks = {
    onHoverProp: (label) => hud?.setHoverLabel(label),
    onSelectProp: (propId) => {
      if (propId === 'sheikh_awwad_npc') {
        openOpeningDialogue();
      } else if (propId === 'overturned_saddle_clue') {
        // Inspecting the overturned saddle reveals new insight so players can retry failed Sand checks
        const gotInsight = voicesState.grantClueInsightOnce('saddle_seen_insight', 1);
        if (gotInsight) {
          hud?.showToast('بصيرة جديدة من الشداد (+1 لمحاولات الرمل)');
          syncFinjanDisplays();
        }
        openKnot('inspect_saddle');
      }
    },
    onFirstMove: () => hud?.hideHint(),
    onPlayerStatus: (status) => hud?.updateStatus(status),
    onAdjustedTarget: (hitLabel) => {
      if (hitLabel) hud?.showAdjustedNotice(hitLabel);
    },
  };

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
    onOpenCouncil: openCouncil,
    onToggleColliders: () => {
      const next = !scene.getShowColliders();
      scene.setShowColliders(next);
      return next;
    },
    onReset: () => scene.resetViewAndPlayer(),
    onZoomIn: () => scene.adjustZoom(0.14),
    onZoomOut: () => scene.adjustZoom(-0.14),
  });

  diceOverlay = new DiceRollOverlay(hudContainer);

  councilPanel = new CouncilPanel(hudContainer, voicesState, {
    onPourFinjan: (voiceId) => {
      const res = voicesState.pourFinjan(voiceId);
      if (!res.ok) return;
      dialogueEngine.syncVoiceLevels(voicesState.getAllLevels());
      councilPanel?.render();
      syncFinjanDisplays();
      const v = VOICES[voiceId];
      if (res.becameExcessive) {
        hud?.showToast(`تحذير: ${v.name} زاد عن حده (${v.excessFlaw})`);
      } else {
        hud?.showToast(`صببت فنجالًا لـ«${v.name}» · المستوى ${res.newLevel}`);
      }
    },
    onClose: () => {
      syncBlockedState();
    },
  });

  dialogueBar = new DialogueBar(
    hudContainer,
    {
      onContinue: () => {
        dialogueBar?.render(dialogueEngine.advance());
      },
      onChoose: (choice) => {
        if (choice.checkSpec) {
          const eligibility = voicesState.evaluateEligibility(choice.checkSpec);
          if (!eligibility.canAttempt) {
            if (eligibility.reason) hud?.showToast(eligibility.reason);
            return;
          }

          const result = voicesState.rollCheck(choice.checkSpec);
          rollingActive = true;
          syncBlockedState();

          diceOverlay?.playRoll(result, (done) => {
            rollingActive = false;

            // Reward +1 finjan upon succeeding the overturned saddle Rock check
            if (done.check.id === 'saddle_rock_check' && done.succeeded) {
              const awarded = voicesState.awardFinjanOnce('saddle_rock_finjan', 1);
              if (awarded) {
                hud?.showToast('كسبت فنجالًا إضافيًا لمجلس الراس!');
              }
            }

            const targetKnot = done.succeeded ? done.check.successKnot : done.check.failKnot;
            const nextSnap = dialogueEngine.jumpToKnotKeepingHistory(
              targetKnot,
              voicesState.getAllLevels()
            );
            dialogueBar?.render(nextSnap);
            syncFinjanDisplays();
            syncBlockedState();
          });
          return;
        }

        dialogueBar?.render(dialogueEngine.choose(choice.index));
      },
      onOpenCouncil: openCouncil,
      onClose: () => {
        syncBlockedState();
      },
      onRestart: () => {
        dialogueBar?.render(dialogueEngine.startOpening(voicesState.getAllLevels()));
      },
      evaluateCheck: (spec) => voicesState.evaluateEligibility(spec),
      getVoiceLevel: (voiceId) => voicesState.getLevel(voiceId),
      getClueBonus: () => voicesState.getClueBonus(),
      getFinjans: () => voicesState.getFinjans(),
    },
    () => {
      syncBlockedState();
    }
  );

  syncFinjanDisplays();
  // Start straight into the opening Ink scene
  openOpeningDialogue();

  // Keyboard shortcuts for desktop testing
  window.addEventListener('keydown', (e) => {
    if (e.key === 'c' || e.key === 'C' || e.key === 'ؤ') {
      const next = !scene.getShowColliders();
      scene.setShowColliders(next);
      hud?.setColliderToggleState(next);
    } else if (e.key === 'v' || e.key === 'V' || e.key === 'ر') {
      if (councilPanel?.isVisible()) councilPanel.hide();
      else openCouncil();
    } else if (
      (e.key === ' ' || e.key === 'Enter') &&
      dialogueBar?.isVisible() &&
      !councilPanel?.isVisible() &&
      !rollingActive
    ) {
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
