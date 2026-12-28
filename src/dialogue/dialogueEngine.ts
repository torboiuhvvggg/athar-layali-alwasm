import { Story } from 'inkjs';
import { CHARACTERS } from '../data/characters';
import openingStoryJson from '../data/dialogues/opening.json';
import { VOICES } from '../data/voices';
import type { CheckSpec, CheckType } from '../systems/voicesAndChecks';
import type { CharacterId, VoiceId } from '../types/game';

export type SpeakerId = 'narrator' | CharacterId | VoiceId;

export interface DialogueLine {
  id: number;
  speakerId: SpeakerId;
  speakerName: string;
  speakerMeta: string;
  isVoice: boolean;
  accentColor: string;
  text: string;
}

export interface DialogueChoice {
  index: number;
  text: string;
  tag?: string;
  checkSpec?: CheckSpec;
}

export interface DialogueSnapshot {
  currentLine: DialogueLine | null;
  choices: DialogueChoice[];
  canContinue: boolean;
  isEnded: boolean;
  history: DialogueLine[];
}

function parseTags(tags: string[] | null): Record<string, string> {
  const map: Record<string, string> = {};
  if (!tags) return map;
  for (const raw of tags) {
    const sep = raw.indexOf(':');
    if (sep === -1) continue;
    const key = raw.slice(0, sep).trim().toLowerCase();
    const val = raw.slice(sep + 1).trim();
    if (key) map[key] = val;
  }
  return map;
}

function parseCheckSpec(tags: Record<string, string>, label: string): CheckSpec | undefined {
  const id = tags.checkid;
  const voiceId = tags.voiceid as VoiceId | undefined;
  const checkType = tags.checktype as CheckType | undefined;
  const difficulty = Number(tags.difficulty);
  const successKnot = tags.successknot;
  const failKnot = tags.failknot;

  if (
    !id ||
    !voiceId ||
    !(voiceId in VOICES) ||
    (checkType !== 'sand' && checkType !== 'rock') ||
    !Number.isFinite(difficulty) ||
    !successKnot ||
    !failKnot
  ) {
    return undefined;
  }

  return {
    id,
    voiceId,
    checkType,
    difficulty,
    successKnot,
    failKnot,
    label,
  };
}

function resolveSpeaker(rawId: string | undefined, explicitVoice: boolean): {
  speakerId: SpeakerId;
  speakerName: string;
  speakerMeta: string;
  isVoice: boolean;
  accentColor: string;
} {
  if (!rawId || rawId === 'narrator') {
    return {
      speakerId: 'narrator',
      speakerName: 'الراوي',
      speakerMeta: '',
      isVoice: false,
      accentColor: '#D9B77C',
    };
  }

  if (rawId in VOICES) {
    const v = VOICES[rawId as VoiceId];
    return {
      speakerId: v.id,
      speakerName: v.name,
      speakerMeta: 'صوت من مجلس الراس',
      isVoice: true,
      accentColor: v.accentColor,
    };
  }

  if (rawId in CHARACTERS) {
    const c = CHARACTERS[rawId as CharacterId];
    return {
      speakerId: c.id,
      speakerName: c.name,
      speakerMeta: explicitVoice ? 'صوت داخلي' : c.role,
      isVoice: explicitVoice,
      accentColor: c.id === 'sheikh_awwad' ? '#D9B77C' : '#9C3B2E',
    };
  }

  return {
    speakerId: 'narrator',
    speakerName: rawId,
    speakerMeta: '',
    isVoice: explicitVoice,
    accentColor: '#D9B77C',
  };
}

/**
 * محرك الحوار المعتمد على inkjs لتشغيل ملفات القصة المترجمة (JSON)
 * ويدعم مزامنة مستويات الأصوات الثمانية وتوجيه نتائج أثر الرمل وأثر الصخر.
 */
export class DialogueEngine {
  private story: Story;
  private lineSeq = 0;
  private currentLine: DialogueLine | null = null;
  private history: DialogueLine[] = [];

  constructor(private readonly storyJson: Record<string, unknown> = openingStoryJson) {
    this.story = new Story(this.storyJson);
  }

  public syncVoiceLevels(levels: Record<VoiceId, number>): void {
    const vars = this.story.variablesState;
    for (const key of Object.keys(levels) as VoiceId[]) {
      const varName = `${key}_lvl`;
      if (vars[varName] !== undefined) {
        vars[varName] = levels[key];
      }
    }
  }

  public syncWajh(wajh: number): void {
    if (this.story.variablesState['wajh'] !== undefined) {
      this.story.variablesState['wajh'] = wajh;
    }
  }

  public startOpening(levels?: Record<VoiceId, number>, wajh?: number): DialogueSnapshot {
    this.story = new Story(this.storyJson);
    if (levels) this.syncVoiceLevels(levels);
    if (wajh !== undefined) this.syncWajh(wajh);
    this.history = [];
    this.currentLine = null;
    this.lineSeq = 0;
    return this.advance();
  }

  public startKnot(knotName: string, levels?: Record<VoiceId, number>, wajh?: number): DialogueSnapshot {
    this.story = new Story(this.storyJson);
    if (levels) this.syncVoiceLevels(levels);
    if (wajh !== undefined) this.syncWajh(wajh);
    this.history = [];
    this.currentLine = null;
    this.lineSeq = 0;
    this.story.ChoosePathString(knotName);
    return this.advance();
  }

  public jumpToKnotKeepingHistory(
    knotName: string,
    levels?: Record<VoiceId, number>,
    wajh?: number
  ): DialogueSnapshot {
    if (levels) this.syncVoiceLevels(levels);
    if (wajh !== undefined) this.syncWajh(wajh);
    this.story.ChoosePathString(knotName);
    return this.advance();
  }

  public advance(): DialogueSnapshot {
    while (this.story.canContinue) {
      const text = (this.story.Continue() ?? '').trim();
      const tags = parseTags(this.story.currentTags);
      if (text.length > 0) {
        const speaker = resolveSpeaker(tags.speaker, tags.voice === 'true');
        const line: DialogueLine = {
          id: ++this.lineSeq,
          ...speaker,
          text,
        };
        this.currentLine = line;
        this.history.push(line);
        break;
      }
    }
    return this.getSnapshot();
  }

  public choose(index: number): DialogueSnapshot {
    this.story.ChooseChoiceIndex(index);
    return this.advance();
  }

  public getSnapshot(): DialogueSnapshot {
    const canContinue = this.story.canContinue;
    const choices: DialogueChoice[] = canContinue
      ? []
      : this.story.currentChoices.map((c) => {
          const tags = parseTags(c.tags);
          const text = c.text.trim();
          return {
            index: c.index,
            text,
            tag: tags.tag,
            checkSpec: parseCheckSpec(tags, text),
          };
        });

    return {
      currentLine: this.currentLine,
      choices,
      canContinue,
      isEnded: !canContinue && this.story.currentChoices.length === 0,
      history: [...this.history],
    };
  }
}
