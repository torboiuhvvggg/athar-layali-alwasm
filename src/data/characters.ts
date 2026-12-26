import type { CharacterDef } from '../types/game';

/**
 * بيانات الشخصيات الأساسية في «أثر: ليالي الوسم»
 * منفصلة عن منطق اللعبة لتسهيل التعديل والترجمة وربط المجسمات لاحقًا.
 */
export const CHARACTERS: Record<CharacterDef['id'], CharacterDef> = {
  mutlaq: {
    id: 'mutlaq',
    name: 'مِطلق',
    role: 'قصّاص أثر في الخمسين',
    desire: 'يسترد مكانته',
    secret: 'شكه القديم',
  },
  haya: {
    id: 'haya',
    name: 'هيا الراوية',
    role: 'رفيقتك، تحفظ الأنساب والسوالف',
    desire: 'الحقيقة مثل ما صارت',
    secret: 'إنها لاحظت تردد مِطلق ذاك اليوم',
  },
  sheikh_awwad: {
    id: 'sheikh_awwad',
    name: 'الشيخ عوّاد',
    role: 'صاحب الوجه',
    desire: 'يحمي القبيلة',
    secret: 'إنه عرف ملامح الضيف',
  },
  fuhaid: {
    id: 'fuhaid',
    name: 'فهيد',
    role: 'ولد أخو الشيخ',
    desire: 'المشيخة وفلوس الشركة',
    secret: 'السرقة والاعتداء',
  },
  wadha: {
    id: 'wadha',
    name: 'وضحا',
    role: 'المداوية',
    desire: 'سلامة سيف',
    secret: 'مكانه وقرابتها له',
  },
  jaber: {
    id: 'jaber',
    name: 'جابر',
    role: 'تاجر القافلة',
    desire: 'يشتري البوصلة والخريطة',
    secret: 'دين كبير لفهيد',
  },
  saif: {
    id: 'saif',
    name: 'سيف',
    role: 'الضيف المفقود',
    desire: 'براءة أبوه',
    secret: 'اسمه الحقيقي',
  },
};
