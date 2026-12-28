import './style.css';
import { HIJRA_SCENE } from './data/scenes/hijraScene';
import { TRAIL_SCENE } from './data/scenes/trailScene';
import { WELL_SCENE } from './data/scenes/wellScene';
import { TRACK_EVIDENCE } from './data/tracks';
import { DialogueEngine, type DialogueSnapshot } from './dialogue/dialogueEngine';
import { SheikhTentCanvas2DFallback } from './scene/canvas2dFallback';
import { SheikhTentScene, type SceneCallbacks } from './scene/sheikhTentScene';
import { WasmGameState, type TimePeriodInfo } from './systems/gameState';
import { clearSavedGame, loadGameState, saveGameState } from './systems/saveManager';
import type { ChapterId, SceneDef, TrackId } from './types/game';
import { DialogueBar } from './ui/dialogueBar';
import { EndingOverlay } from './ui/endingOverlay';
import { WasmHud } from './ui/phase1Hud';
import { TrackInspectModal } from './ui/trackInspectModal';
import { TrackerNotebookPanel } from './ui/trackerNotebookPanel';

interface SceneController {
  loadChapter(nextScene: SceneDef): void;
  setShowColliders(show: boolean): void;
  getShowColliders(): boolean;
  setInputBlocked(blocked: boolean): void;
  setLanternOn(on: boolean): void;
  getPlayerPosition(): { x: number; z: number };
  setPlayerPosition(pos: { x: number; z: number }): void;
  applyTimePeriod(info: TimePeriodInfo): void;
  resetViewAndPlayer(): void;
  adjustZoom(delta: number): void;
  getSceneInfo(): { name: string; subtitle: string };
}

const SCENES: Record<ChapterId, SceneDef> = {
  hijra: HIJRA_SCENE,
  trail: TRAIL_SCENE,
  well: WELL_SCENE,
};

function showFatalError(container: HTMLElement, err: unknown): void {
  const msg = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
  container.innerHTML = `
    <div style="position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;background:#1F2A44;color:#F1E9DA;font-family:'Tajawal',sans-serif;direction:rtl;text-align:center;">
      <div style="max-width:420px;background:#1E1A17;border:1px solid #9C3B2E;padding:18px 20px;border-radius:6px;">
        <h2 style="margin:0 0 8px;font-size:1.15rem;color:#D9B77C;">تعذّر تشغيل المشهد</h2>
        <code style="display:block;font-size:0.78rem;direction:ltr;word-break:break-word;background:#120F0C;padding:8px;border-radius:4px;color:#F1E9DA;">${msg}</code>
      </div>
    </div>
  `;
}

function bootstrap(): void {
  const canvasContainer = document.getElementById('canvas-container');
  const hudContainer = document.getElementById('hud-layer');
  if (!canvasContainer || !hudContainer) return;

  const gameState = new WasmGameState();
  const dialogueEngine = new DialogueEngine();

  const saved = loadGameState();
  if (saved) {
    gameState.hydrate(saved.game);
  } else {
    gameState.addNoteOnce('opening_salem_claim');
  }

  let hud: WasmHud | null = null;
  let dialogueBar: DialogueBar | null = null;
  let notebookPanel: TrackerNotebookPanel | null = null;
  let trackModal: TrackInspectModal | null = null;
  let endingOverlay: EndingOverlay | null = null;
  let scene: SceneController;
  let lastSnapshot: DialogueSnapshot | null = null;

  const persist = (toast = false): void => {
    const ok = saveGameState({
      version: 1,
      savedAt: Date.now(),
      game: gameState.serialize(),
      playerPos: scene.getPlayerPosition(),
    });
    if (toast) hud?.showToast(ok ? 'تم الحفظ في المتصفح' : 'تعذّر الحفظ');
  };

  const syncBlockedState = (): void => {
    const blocked =
      Boolean(dialogueBar?.isVisible()) ||
      Boolean(notebookPanel?.isVisible()) ||
      Boolean(trackModal?.isVisible()) ||
      Boolean(endingOverlay?.isVisible());
    scene.setInputBlocked(blocked);
    hud?.setModalOpen(blocked);
  };

  const syncDisplays = (): void => {
    const period = gameState.getPeriodInfo();
    const curScene = SCENES[gameState.getChapter()];
    scene.applyTimePeriod(period);
    scene.setLanternOn(gameState.isLanternOn());
    hud?.update({
      chapter: gameState.getChapter(),
      chapterTitle: `${curScene.subtitle.split('·')[0].trim()} · ${curScene.name}`,
      periodLabel: period.label,
      visibility: gameState.getEffectiveVisibility(),
      tracksCount: gameState.getTracks().length,
      notesCount: gameState.getNotes().length,
      lanternOn: gameState.isLanternOn(),
      wellUnlocked: gameState.isWellUnlocked(),
    });
    if (notebookPanel?.isVisible()) notebookPanel.render();
  };

  const openKnot = (knotName: string): void => {
    const { snapshot, noteId } = dialogueEngine.startKnot(knotName, gameState.getStoryVars());
    if (noteId) gameState.addNoteOnce(noteId);
    lastSnapshot = snapshot;
    dialogueBar?.show();
    dialogueBar?.render(snapshot);
    syncDisplays();
    syncBlockedState();
  };

  const switchChapter = (chapter: ChapterId, showArrivalToast = true): void => {
    if (chapter === 'well' && !gameState.isWellUnlocked()) {
      hud?.showToast('افحص دليلين على الأقل في المسار عشان ينفتح القليب');
      return;
    }
    const prev = gameState.getChapter();
    gameState.setChapter(chapter);
    scene.loadChapter(SCENES[chapter]);

    if (chapter === 'trail' && prev === 'hijra') {
      gameState.advanceTimeIfFlagNew('entered_trail_asr', 8, 'asr');
      if (showArrivalToast) hud?.showToast('طلعت من الهجرة.. الريح بدت تغطي الرمل');
    } else if (chapter === 'well') {
      gameState.setPeriodById('fajr');
      gameState.setLanternOn(true);
      if (showArrivalToast) hud?.showToast('الفصل الثالث: القليب المهجور (الفجر)');
    } else if (chapter === 'hijra' && showArrivalToast) {
      hud?.showToast('رجعت إلى الهجرة');
    }
    syncDisplays();
    persist();
  };

  const inspectTrack = (trackId: TrackId, timeFlag: string, windCost: number): void => {
    const isNew = gameState.discoverTrack(trackId);
    // Advance dusk -> night cleanly as Matar tracks deeper across Chapter 2
    if (trackId === 'two_people_track') {
      gameState.advanceTimeIfFlagNew(timeFlag, windCost, 'asr');
    } else if (trackId === 'ramth_cloth') {
      gameState.advanceTimeIfFlagNew(timeFlag, windCost, 'maghrib');
    } else if (trackId === 'silver_ring') {
      gameState.advanceTimeIfFlagNew(timeFlag, windCost, 'layl');
      if (isNew) hud?.showToast('طيح الليل! ولّعنا الفانوس عشان يبيّن حفر الرمل');
    } else if (trackId === 'heavy_step_track') {
      gameState.advanceTimeIfFlagNew(timeFlag, windCost, 'layl');
    } else if (isNew) {
      gameState.erodeByWind(windCost);
    }

    const def = TRACK_EVIDENCE[trackId];
    const info = gameState.getPeriodInfo();
    trackModal?.show(
      def,
      gameState.getEffectiveVisibility(),
      info.recommendsLantern,
      gameState.isLanternOn()
    );
    syncDisplays();
    syncBlockedState();
    persist();
  };

  const callbacks: SceneCallbacks = {
    onHoverProp: (label) => hud?.setHoverLabel(label),
    onSelectProp: (propId) => {
      switch (propId) {
        case 'npc_salem':
          openKnot(gameState.hasFlag('met_salem') ? 'talk_salem_repeat' : 'opening_hijra');
          gameState.setFlagOnce('met_salem');
          break;
        case 'npc_sheikh_awwad':
          gameState.advanceTimeIfFlagNew('time_sheikh', 4);
          openKnot('talk_sheikh');
          break;
        case 'npc_mahra':
          gameState.setFlagOnce('talked_mahra');
          gameState.advanceTimeIfFlagNew('time_mahra', 5);
          openKnot('talk_mahra');
          break;
        case 'npc_eid':
          gameState.setFlagOnce('talked_eid');
          gameState.advanceTimeIfFlagNew('time_eid', 5);
          openKnot('talk_eid');
          break;
        case 'track_camp_start':
          inspectTrack('camp_tracks', 'time_camp_track', 4);
          break;
        case 'to_trail_sign':
          switchChapter('trail');
          break;
        case 'back_to_hijra':
          switchChapter('hijra');
          break;
        case 'track_two_people':
          inspectTrack('two_people_track', 'time_two_people', 8);
          break;
        case 'clue_ramth_cloth':
          inspectTrack('ramth_cloth', 'time_cloth', 8);
          break;
        case 'clue_silver_ring':
          inspectTrack('silver_ring', 'time_ring', 9);
          break;
        case 'track_heavy_step':
          inspectTrack('heavy_step_track', 'time_heavy', 8);
          break;
        case 'to_well_sign':
          if (gameState.isWellUnlocked()) switchChapter('well');
          else hud?.showToast('افحص دليلين على الأقل بالمسار عشان تعرف مكان القليب');
          break;
        case 'back_to_trail':
          switchChapter('trail');
          break;
        case 'abandoned_well_main':
        case 'well_disturbed_sand':
          inspectTrack('well_sand', 'time_well_sand', 4);
          break;
        case 'well_salem_npc':
          openKnot('confront_salem_well');
          break;
      }
    },
    onFirstMove: () => hud?.hideHint(),
    onPlayerStatus: (status) => hud?.updateStatus(status),
    onAdjustedTarget: (hitLabel) => {
      if (hitLabel) hud?.showAdjustedNotice(hitLabel);
    },
  };

  const initialScene = SCENES[gameState.getChapter()];
  try {
    scene = new SheikhTentScene(canvasContainer, callbacks, initialScene);
  } catch (webglErr) {
    console.warn('WebGL unavailable, falling back to Canvas 2D:', webglErr);
    canvasContainer.innerHTML = '';
    try {
      scene = new SheikhTentCanvas2DFallback(canvasContainer, callbacks, initialScene);
    } catch (fallbackErr) {
      showFatalError(hudContainer, fallbackErr);
      return;
    }
  }

  if (saved?.playerPos) scene.setPlayerPosition(saved.playerPos);

  const resetAll = (): void => {
    clearSavedGame();
    gameState.reset();
    gameState.addNoteOnce('opening_salem_claim');
    gameState.setFlagOnce('met_salem');
    scene.loadChapter(HIJRA_SCENE);
    endingOverlay?.hide();
    notebookPanel?.hide();
    trackModal?.hide();
    syncDisplays();
    openKnot('opening_hijra');
    hud?.showToast('بدأت قصة جديدة من الصبح');
  };

  hud = new WasmHud(hudContainer, {
    onSelectChapter: (ch) => switchChapter(ch),
    onOpenNotebook: () => {
      notebookPanel?.show();
      syncBlockedState();
    },
    onToggleLantern: () => {
      const on = gameState.toggleLantern();
      scene.setLanternOn(on);
      syncDisplays();
      persist();
      hud?.showToast(on ? 'ولّعت الفانوس — الإضاءة المايلة توضح حفر الرمل' : 'طفيت الفانوس');
    },
    onZoomIn: () => scene.adjustZoom(0.14),
    onZoomOut: () => scene.adjustZoom(-0.14),
  });

  trackModal = new TrackInspectModal(hudContainer, () => {
    syncBlockedState();
    if (gameState.getChapter() === 'trail' && gameState.getKeyCluesCount() === 2) {
      hud?.showToast('انكشف طريق القليب المهجور! اضغط على «القليب» أو اللافتة');
    }
  });

  notebookPanel = new TrackerNotebookPanel(hudContainer, gameState, {
    onSaveNow: () => persist(true),
    onNewGame: resetAll,
    onToggleColliders: () => {
      const next = !scene.getShowColliders();
      scene.setShowColliders(next);
      return next;
    },
    onClose: () => syncBlockedState(),
  });

  endingOverlay = new EndingOverlay(hudContainer, resetAll);

  dialogueBar = new DialogueBar(
    hudContainer,
    {
      onContinue: () => {
        const { snapshot, noteId } = dialogueEngine.advance();
        if (noteId) gameState.addNoteOnce(noteId);
        lastSnapshot = snapshot;
        dialogueBar?.render(snapshot);
        syncDisplays();
        persist();
      },
      onChoose: (choice) => {
        const { snapshot, noteId } = dialogueEngine.choose(choice);
        if (noteId) gameState.addNoteOnce(noteId);
        lastSnapshot = snapshot;
        dialogueBar?.render(snapshot);
        syncDisplays();
        persist();
      },
      onOpenNotebook: () => {
        notebookPanel?.show();
        syncBlockedState();
      },
      onClose: () => {
        if (lastSnapshot?.lastEnding) {
          gameState.setEnding(lastSnapshot.lastEnding);
          persist();
          endingOverlay?.show(
            lastSnapshot.lastEnding,
            gameState.getTracks().length,
            gameState.getPeriodInfo().label,
            gameState.getEffectiveVisibility()
          );
        }
        syncBlockedState();
        persist();
      },
    },
    () => syncBlockedState()
  );

  syncDisplays();
  if (saved?.game.ending) {
    endingOverlay.show(
      saved.game.ending,
      gameState.getTracks().length,
      gameState.getPeriodInfo().label,
      gameState.getEffectiveVisibility()
    );
    syncBlockedState();
  } else if (saved) {
    hud.showToast(`استكملت حفظك · ${gameState.getPeriodInfo().label}`);
  } else {
    gameState.setFlagOnce('met_salem');
    openKnot('opening_hijra');
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'l' || e.key === 'L' || e.key === 'م') {
      const on = gameState.toggleLantern();
      scene.setLanternOn(on);
      syncDisplays();
      persist();
    } else if (e.key === 'j' || e.key === 'J' || e.key === 'ت') {
      if (notebookPanel?.isVisible()) notebookPanel.hide();
      else {
        notebookPanel?.show();
        syncBlockedState();
      }
    } else if ((e.key === ' ' || e.key === 'Enter') && dialogueBar?.isVisible() && lastSnapshot?.canContinue) {
      e.preventDefault();
      const { snapshot, noteId } = dialogueEngine.advance();
      if (noteId) gameState.addNoteOnce(noteId);
      lastSnapshot = snapshot;
      dialogueBar.render(snapshot);
      syncDisplays();
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
