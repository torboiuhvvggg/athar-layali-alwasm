import './style.css';
import { VOICES } from './data/voices';
import { DialogueEngine } from './dialogue/dialogueEngine';
import { SheikhTentCanvas2DFallback } from './scene/canvas2dFallback';
import { SheikhTentScene, type SceneCallbacks } from './scene/sheikhTentScene';
import { InvestigationGameState, type TimePeriodInfo } from './systems/gameState';
import { clearSavedGame, loadGameState, saveGameState } from './systems/saveManager';
import { VoicesAndChecksState } from './systems/voicesAndChecks';
import { CouncilPanel } from './ui/councilPanel';
import { DialogueBar } from './ui/dialogueBar';
import { DiceRollOverlay } from './ui/diceRollOverlay';
import { HayaNotebookPanel } from './ui/hayaNotebookPanel';
import { Phase1Hud } from './ui/phase1Hud';

interface SceneController {
  setShowColliders(show: boolean): void;
  getShowColliders(): boolean;
  setInputBlocked(blocked: boolean): void;
  getPlayerPosition(): { x: number; z: number };
  setPlayerPosition(pos: { x: number; z: number }): void;
  applyTimePeriod(info: TimePeriodInfo): void;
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

  const gameState = new InvestigationGameState();
  const voicesState = new VoicesAndChecksState();
  const dialogueEngine = new DialogueEngine();

  // Attempt loading existing browser save before mounting UI/scene
  const saved = loadGameState();
  if (saved) {
    gameState.hydrate(saved.game);
    voicesState.hydrate(saved.voices);
  } else {
    gameState.addNoteOnce('opening_start');
  }

  let hud: Phase1Hud | null = null;
  let dialogueBar: DialogueBar | null = null;
  let councilPanel: CouncilPanel | null = null;
  let notebookPanel: HayaNotebookPanel | null = null;
  let diceOverlay: DiceRollOverlay | null = null;
  let scene: SceneController;
  let rollingActive = false;

  const persist = (showConfirm = false): void => {
    const ok = saveGameState({
      version: 1,
      savedAt: Date.now(),
      game: gameState.serialize(),
      voices: voicesState.serialize(),
      playerPos: scene.getPlayerPosition(),
    });
    if (showConfirm) {
      hud?.showToast(ok ? 'تم حفظ تقدمك في المتصفح' : 'تعذّر الحفظ في المتصفح');
    }
  };

  const syncBlockedState = (): void => {
    const anyModal =
      Boolean(dialogueBar?.isVisible()) ||
      Boolean(councilPanel?.isVisible()) ||
      Boolean(notebookPanel?.isVisible()) ||
      rollingActive;
    scene.setInputBlocked(anyModal);
    hud?.setDialogueOpen(anyModal);
  };

  const syncAllDisplays = (): void => {
    hud?.setFinjanCount(voicesState.getFinjans());
    hud?.setVitals({
      timeLabel: gameState.getTimeLabel(),
      wajh: gameState.getWajh(),
      qirba: gameState.getQirba(),
      khatir: gameState.getKhatir(),
      cluesCount: gameState.getClues().length,
      notesCount: gameState.getNotes().length,
    });
    scene.applyTimePeriod(gameState.getPeriodInfo());
    dialogueBar?.refresh();
    if (notebookPanel?.isVisible()) notebookPanel.render();
  };

  const consumeTimeOnce = (flag: string, steps = 1, qirbaCost = 0): void => {
    if (!gameState.setFlagOnce(flag)) return;
    if (qirbaCost > 0) gameState.adjustQirba(-qirbaCost);
    const res = gameState.advancePeriod(steps);
    if (res.changed) {
      hud?.showToast(`حلّ وقت ${res.info.label}`);
    }
  };

  const openOpeningDialogue = (): void => {
    const snap = dialogueEngine.startOpening(voicesState.getAllLevels(), gameState.getWajh());
    dialogueBar?.show();
    dialogueBar?.render(snap);
    syncBlockedState();
  };

  const openKnot = (knotName: string): void => {
    const snap = dialogueEngine.startKnot(
      knotName,
      voicesState.getAllLevels(),
      gameState.getWajh()
    );
    dialogueBar?.show();
    dialogueBar?.render(snap);
    syncBlockedState();
  };

  const openCouncil = (): void => {
    councilPanel?.show();
    syncBlockedState();
  };

  const openNotebook = (): void => {
    notebookPanel?.show();
    syncBlockedState();
  };

  const callbacks: SceneCallbacks = {
    onHoverProp: (label) => hud?.setHoverLabel(label),
    onSelectProp: (propId) => {
      if (propId === 'sheikh_awwad_npc') {
        openOpeningDialogue();
      } else if (propId === 'overturned_saddle_clue') {
        const isNewClue = gameState.discoverClue('bloody_saddle');
        gameState.addNoteOnce('clue_bloody_saddle');
        const gotInsight = voicesState.grantClueInsightOnce('saddle_seen_insight', 1);
        if (isNewClue) {
          hud?.showToast('دليل جديد في دفتر هيا: شداد عليه دم قليل');
        } else if (gotInsight) {
          hud?.showToast('بصيرة جديدة من الشداد (+1 لمحاولات الرمل)');
        }
        syncAllDisplays();
        persist();
        openKnot('inspect_saddle');
      } else if (propId === 'cold_dallah_spot') {
        const isNew = gameState.discoverClue('cold_dallah_ash');
        gameState.addNoteOnce('clue_cold_dallah_ash');
        voicesState.grantClueInsightOnce('cold_dallah_insight', 1);
        consumeTimeOnce('time_cold_dallah', 1, 1);
        if (isNew) {
          hud?.showToast('دليل جديد: رماد دلة بارد وفنجالين');
        }
        syncAllDisplays();
        persist();
        openKnot('inspect_cold_dallah');
      } else if (propId === 'awsaj_1') {
        const isNew = gameState.discoverClue('red_sadu_thread');
        gameState.addNoteOnce('clue_red_sadu_thread');
        voicesState.grantClueInsightOnce('red_sadu_insight', 1);
        consumeTimeOnce('time_awsaj_thread', 1, 1);
        if (isNew) {
          hud?.showToast('دليل جديد: خيط سدو أحمر');
        }
        syncAllDisplays();
        persist();
        openKnot('inspect_awsaj_thread');
      } else if (propId === 'guest_tent_west') {
        const added = gameState.addNoteOnce('note_guest_tent');
        consumeTimeOnce('time_guest_tent', 1, 1);
        if (added) {
          hud?.showToast('دوّنت هيا ملاحظة عن بيت الضيف');
        }
        syncAllDisplays();
        persist();
        openKnot('inspect_guest_tent');
      } else if (propId === 'water_jars_west') {
        const refilled = gameState.refillQirba();
        if (refilled) {
          gameState.addNoteOnce('note_refill_water');
          gameState.adjustKhatir(1);
          hud?.showToast('ملأت القِربة من جرار بيت الشيخ (5/5)');
        } else {
          hud?.showToast('القِربة ممتلئة بالفعل (5/5)');
        }
        syncAllDisplays();
        persist();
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

  if (saved?.playerPos) {
    scene.setPlayerPosition(saved.playerPos);
  }

  const info = scene.getSceneInfo();
  hud = new Phase1Hud(hudContainer, {
    sceneName: info.name,
    sceneSubtitle: info.subtitle,
    onOpenDialogue: openOpeningDialogue,
    onOpenCouncil: openCouncil,
    onOpenNotebook: openNotebook,
    onToggleColliders: () => {
      const next = !scene.getShowColliders();
      scene.setShowColliders(next);
      return next;
    },
    onReset: () => {
      scene.resetViewAndPlayer();
      persist();
    },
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
      const v = VOICES[voiceId];
      if (res.becameExcessive) {
        gameState.addNoteOnce('note_voice_excess');
        gameState.adjustKhatir(-1);
        hud?.showToast(`تحذير: ${v.name} زاد عن حده (${v.excessFlaw})`);
      } else {
        hud?.showToast(`صببت فنجالًا لـ«${v.name}» · المستوى ${res.newLevel}`);
      }
      syncAllDisplays();
      persist();
    },
    onClose: () => {
      syncBlockedState();
    },
  });

  notebookPanel = new HayaNotebookPanel(hudContainer, gameState, {
    onSaveNow: () => persist(true),
    onNewGame: () => {
      clearSavedGame();
      gameState.reset();
      gameState.addNoteOnce('opening_start');
      voicesState.reset();
      scene.resetViewAndPlayer();
      notebookPanel?.hide();
      syncAllDisplays();
      openOpeningDialogue();
      hud?.showToast('بدأت رحلة جديدة من الفجر');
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

            if (done.check.id === 'gaze_sheikh') {
              if (done.succeeded) {
                gameState.addNoteOnce('note_gaze_success');
                gameState.adjustWajh(1);
                hud?.showToast('كسبت نظرة الشيخ · الوجه +1');
              } else {
                gameState.addNoteOnce('note_gaze_fail');
                gameState.adjustKhatir(-1);
              }
            } else if (done.check.id === 'saddle_rock_check') {
              if (done.succeeded) {
                gameState.discoverClue('bloody_saddle');
                gameState.addNoteOnce('note_saddle_rock_success');
                gameState.adjustWajh(1);
                const awarded = voicesState.awardFinjanOnce('saddle_rock_finjan', 1);
                if (awarded) {
                  hud?.showToast('كسبت فنجالًا إضافيًا لمجلس الراس!');
                }
              } else {
                gameState.addNoteOnce('note_saddle_rock_fail');
                gameState.adjustKhatir(-1);
              }
            }

            const targetKnot = done.succeeded ? done.check.successKnot : done.check.failKnot;
            const nextSnap = dialogueEngine.jumpToKnotKeepingHistory(
              targetKnot,
              voicesState.getAllLevels(),
              gameState.getWajh()
            );
            dialogueBar?.render(nextSnap);
            syncAllDisplays();
            syncBlockedState();
            persist();
          });
          return;
        }

        // Apply subtle Haya notes & Wajh/Khatir effects for key opening dialogue choices
        if (choice.text.includes('تركت القص')) {
          gameState.addNoteOnce('note_refused_first');
          if (gameState.setFlagOnce('eff_refused')) {
            gameState.adjustWajh(-1);
            gameState.adjustKhatir(-1);
          }
        } else if (choice.text.includes('ابعدوا الناس')) {
          gameState.addNoteOnce('note_cleared_area');
          if (gameState.setFlagOnce('eff_cleared')) {
            gameState.adjustWajh(1);
          }
        } else if (choice.text.includes('تقهوى معه')) {
          gameState.addNoteOnce('note_asked_coffee');
        }

        dialogueEngine.syncWajh(gameState.getWajh());
        dialogueBar?.render(dialogueEngine.choose(choice.index));
        syncAllDisplays();
        persist();
      },
      onOpenCouncil: openCouncil,
      onClose: () => {
        syncBlockedState();
        persist();
      },
      onRestart: () => {
        dialogueBar?.render(
          dialogueEngine.startOpening(voicesState.getAllLevels(), gameState.getWajh())
        );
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

  syncAllDisplays();
  if (saved) {
    hud.showToast(`تم استكمال حفظك · ${gameState.getTimeLabel()}`);
  } else {
    openOpeningDialogue();
  }

  // Keyboard shortcuts for desktop testing
  window.addEventListener('keydown', (e) => {
    if (e.key === 'c' || e.key === 'C' || e.key === 'ؤ') {
      const next = !scene.getShowColliders();
      scene.setShowColliders(next);
      hud?.setColliderToggleState(next);
    } else if (e.key === 'v' || e.key === 'V' || e.key === 'ر') {
      if (councilPanel?.isVisible()) councilPanel.hide();
      else openCouncil();
    } else if (e.key === 'j' || e.key === 'J' || e.key === 'ت') {
      if (notebookPanel?.isVisible()) notebookPanel.hide();
      else openNotebook();
    } else if (
      (e.key === ' ' || e.key === 'Enter') &&
      dialogueBar?.isVisible() &&
      !councilPanel?.isVisible() &&
      !notebookPanel?.isVisible() &&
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
