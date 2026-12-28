import type { ClueId } from '../types/game';

export type NotebookCategory = 'reflection' | 'event' | 'clue';

export interface NotebookTemplate {
  id: string;
  title: string;
  category: NotebookCategory;
  hayaText: string;
  linkedClueId?: ClueId;
}

/**
 * تدوينات دفتر هيا الراوية (منفصلة عن الكود).
 * بدل قائمة مهام جامدة، تقرأ الأحداث والأدلة بصوت هيا وتعليقها على أفعال مِطلق.
 */
export const NOTEBOOK_TEMPLATES: Record<string, NotebookTemplate> = {
  opening_start: {
    id: 'opening_start',
    title: 'أول الوسم.. والشداد المقلوب',
    category: 'event',
    hayaText:
      'وصلت مع مِطلق عند بيت الشيخ والغيم يثقل فوق روسنا. الشيخ عوّاد يقول ضيفه اختفى ليلة ثالثته، والوجه كلّه على كفّ عفريت. مِطلق ساكت… لكن عينه ما غفلت عن الرمل.',
  },
  note_refused_first: {
    id: 'note_refused_first',
    title: 'يوم قال: تركت القص',
    category: 'reflection',
    hayaText:
      'ردّه على الشيخ كان قاسي ومرّ: «تركت القص من سنين». بس أنا أعرف مِطلق؛ لو ما كان شاك في نفسه قبل اثنعش سنة، ما خاف من نظرة الرمل هالكثر.',
  },
  note_cleared_area: {
    id: 'note_cleared_area',
    title: 'صون الأثر',
    category: 'event',
    hayaText:
      'طلب يبعدون الناس عن المكان قبل لا تدوس الأقدام الحكاية. عوّاد زلّ بلسانه وقال إن فهيد وقف عند الشداد قبل الفجر… كلمة وحدة، بس رنّت مثل دقّة نجر.',
  },
  note_asked_coffee: {
    id: 'note_asked_coffee',
    title: 'منو تقهوى مع الضيف؟',
    category: 'event',
    hayaText:
      'زين إنه سأل عن آخر دلة قبل لا يغوص في الرمل. الضيف تقهوى عند طرف الديرة قبل العشا… وفيه أحد ما حب يقول اسمه قدام الشيخ.',
  },
  note_gaze_success: {
    id: 'note_gaze_success',
    title: 'عين عوّاد',
    category: 'reflection',
    hayaText:
      'يا الله… يوم طوّل مِطلق النظرة في وجه الشيخ، انكسر شي بين الاثنين. عوّاد عرف ملامح الضيف وذكّره برجل راح من زمان. لا تقولها يا مِطلق لين تتأكد.',
  },
  note_gaze_fail: {
    id: 'note_gaze_fail',
    title: 'ظلال الغترة',
    category: 'reflection',
    hayaText:
      'دار عوّاد وجهه عن ضو الوجار وما بان شي. ما عليه يا مِطلق… لو ما انقرأ الوجه اليوم، ينقرأ بعد ما نجمع خيطين من الأرض.',
  },
  clue_bloody_saddle: {
    id: 'clue_bloody_saddle',
    title: 'شداد عليه دم قليل',
    category: 'clue',
    linkedClueId: 'bloody_saddle',
    hayaText:
      'الدم قليل على الشداد… هذي إصابة مو قتل، مثل ما توقعت. بس مين استعجل وقلب شداد ضيف في وجه الشيخ؟',
  },
  note_saddle_rock_success: {
    id: 'note_saddle_rock_success',
    title: 'خدش ناحية الشرق',
    category: 'clue',
    linkedClueId: 'bloody_saddle',
    hayaText:
      'ما ضاعت نظرتك يا مِطلق! الخشب مشطوف من صوب واحد والسحبة رايحة شرق. يعني سيف — الضيف — انضرب وهو يشدّ رحاله. السالفة تكبر.',
  },
  note_saddle_rock_fail: {
    id: 'note_saddle_rock_fail',
    title: 'ريحٌ غطّت الخدش',
    category: 'reflection',
    hayaText:
      'ذرّت الريح الرمل فوق أثر السحبة وراحت التفصيلة. عادي… اللي ما يعطيه الرمل، يفضحه كلام أهل الديرة.',
  },
  clue_cold_dallah_ash: {
    id: 'clue_cold_dallah_ash',
    title: 'رماد دلة بارد وفنجالين',
    category: 'clue',
    linkedClueId: 'cold_dallah_ash',
    hayaText:
      'رماد بارد وفنجالين عند طرف الديرة! يعني الضيف ما كان بروحه تلك الليلة. أحد جلس معه وتقهوى… يا ترى فنجال أمان ولا فنجال غدر؟',
  },
  clue_red_sadu_thread: {
    id: 'clue_red_sadu_thread',
    title: 'خيط سدو أحمر',
    category: 'clue',
    linkedClueId: 'red_sadu_thread',
    hayaText:
      'على شوك العوسج خيط سدو أحمر ما تنسجه إلا وضحا! ليش مرت من هنا قريب بيت الضيف؟ ما أبي أظلمها… بس القلب يقول فيه سر.',
  },
  note_guest_tent: {
    id: 'note_guest_tent',
    title: 'بيت الضيف الصامت',
    category: 'event',
    hayaText:
      'الخيمة مرتّبة بس فيها عجلة: فراش مثني على جنب، ومطرح دلة، ولا أثر لخرجه أو بوصلته النحاس. اللي طلع… طلع على فزع.',
  },
  note_refill_water: {
    id: 'note_refill_water',
    title: 'تزويد القِربة',
    category: 'event',
    hayaText:
      'ملى مِطلق قِربته من جرار بيت الشيخ. خطوة عاقلة — النفود ما ترحم واحدٍ يطلع عطشان.',
  },
  note_voice_excess: {
    id: 'note_voice_excess',
    title: 'صوتٌ علا على المجلس',
    category: 'reflection',
    hayaText:
      'لاحظت شرودة مِطلق اليوم… كأنه يسمع جدال داخله أعلى من صوت الوجار. الله يستر لا يغلبه صوت واحد ويعميه عن الباقي.',
  },
};
