import { Story } from 'inkjs';
import { CHARACTERS } from '../data/characters';
import storyJson from '../data/dialogues/wasm_alraml.json';
import type { CharacterId, DialogueStyle, EndingId } from '../types/game';

export type SpeakerId = 'narrator' | CharacterId;

export interface DialogueLine {
  id: number;
  speakerId: SpeakerId;
  speakerName: string;
  speakerMeta: string;
  accentColor: string;
  text: string;
  noteToAdd?: string;
}

export interface DialogueChoice {
  index: number;
  text: string;
  style?: DialogueStyle;
  ending?: EndingId;
}

export interface DialogueSnapshot {
  currentLine: DialogueLine | null;
  choices: DialogueChoice[];
  canContinue: boolean;
  isEnded: boolean;
  history: DialogueLine[];
  lastEnding?: EndingId;
}

export interface StorySyncVars {
  has_camp_tracks: boolean;
  has_two_people: boolean;
  has_heavy_step: boolean;
  has_cloth: boolean;
  has_ring: boolean;
  has_well_sand: boolean;
  key_clues_count: number;
  wind_erased: boolean;
  talked_mahra: boolean;
  talked_eid: boolean;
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

function resolveSpeaker(rawId: string | undefined): {
  speakerId: SpeakerId;
  speakerName: string;
  speakerMeta: string;
  accentColor: string;
} {
  if (!rawId || rawId === 'narrator') {
    return {
      speakerId: 'narrator',
      speakerName: 'الراوي',
      speakerMeta: '',
      accentColor: '#D9B77C',
    };
  }
  if (rawId in CHARACTERS) {
    const c = CHARACTERS[rawId as CharacterId];
    return {
      speakerId: c.id,
      speakerName: c.name,
      speakerMeta: c.role,
      accentColor: c.accentColor,
    };
  }
  return {
    speakerId: 'narrator',
    speakerName: rawId,
    speakerMeta: '',
    accentColor: '#D9B77C',
  };
}

/**
 * محرك الحوار المعتمد على inkjs لقصة «وسم الرمل».
 */
export class DialogueEngine {
  private story: Story;
  private lineSeq = 0;
  private currentLine: DialogueLine | null = null;
  private history: DialogueLine[] = [];
  private pendingEnding: EndingId | undefined;

  constructor(private readonly json: Record<string, unknown> = storyJson) {
    this.story = new Story(this.json);
  }

  public syncVars(vars: StorySyncVars): void {
    const state = this.story.variablesState;
    for (const key of Object.keys(vars) as Array<keyof StorySyncVars>) {
      if (state[key] !== undefined) {
        state[key] = vars[key];
      }
    }
  }

  public startKnot(knotName: string, vars?: StorySyncVars): {
    snapshot: DialogueSnapshot;
    noteId?: string;
  } {
    this.story = new Story(this.json);
    if (vars) this.syncVars(vars);
    this.history = [];
    this.currentLine = null;
    this.lineSeq = 0;
    this.pendingEnding = undefined;
    this.story.ChoosePathString(knotName);
    return this.advance();
  }

  public advance(): { snapshot: DialogueSnapshot; noteId?: string } {
    let emittedNote: string | undefined;
    while (this.story.canContinue) {
      const text = (this.story.Continue() ?? '').trim();
      const tags = parseTags(this.story.currentTags);
      if (tags.note) emittedNote = tags.note;
      if (tags.ending === 'haq' || tags.ending === 'sitr' || tags.ending === 'lost') {
        this.pendingEnding = tags.ending;
      }
      if (text.length > 0) {
        const speaker = resolveSpeaker(tags.speaker);
        const line: DialogueLine = {
          id: ++this.lineSeq,
          ...speaker,
          text,
          noteToAdd: tags.note,
        };
        this.currentLine = line;
        this.history.push(line);
        break;
      }
    }
    return { snapshot: this.getSnapshot(), noteId: emittedNote };
  }

  public choose(choice: DialogueChoice): { snapshot: DialogueSnapshot; noteId?: string } {
    if (choice.ending) {
      this.pendingEnding = choice.ending;
    }
    this.story.ChooseChoiceIndex(choice.index);
    return this.advance();
  }

  public getSnapshot(): DialogueSnapshot {
    const canContinue = this.story.canContinue;
    const choices: DialogueChoice[] = canContinue
      ? []
      : this.story.currentChoices.map((c) => {
          const tags = parseTags(c.tags);
          return {
            index: c.index,
            text: c.text.trim(),
            style: tags.style as DialogueStyle | undefined,
            ending: tags.ending as EndingId | undefined,
          };
        });

    const isEnded = !canContinue && this.story.currentChoices.length === 0;
    return {
      currentLine: this.currentLine,
      choices,
      canContinue,
      isEnded,
      history: [...this.history],
      lastEnding: isEnded ? this.pendingEnding : undefined,
    };
  }
}
