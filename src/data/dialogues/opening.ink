// مشهد الافتتاح — بيت الشيخ (المرحلة 2)
// منفصل بالكامل عن الكود البرمجي ليسهل تعديل الحوار واللهجة البدوية ومراجعتها.

VAR asked_coffee = false
VAR cleared_area = false
VAR refused_once = false

-> opening_sheikh_tent

=== opening_sheikh_tent ===
# speaker: narrator
صوت النجر من بعيد. رمل بارد، وغيم واطي. الشيخ واقف عند شداد مقلوب.

# speaker: sheikh_awwad
«ضيفي يا مِطلق. نام في وجهي وصبحت ما لقيته.»

# speaker: alqass
# voice: true
شوف الرمل قبل لا تشوف وجهه. ثلاثة رجال مروا هنا، وواحد منهم رجع على خطاه.

# speaker: alhajis
# voice: true
آخر مرة شفت الأرض وتكلمت، مات رجّال.

+ [«أنا تركت القص من سنين.»]
    ~ refused_once = true
    -> branch_refuse

+ [«ابعدوا الناس عن المكان.» # tag:القصّ]
    ~ cleared_area = true
    -> branch_clear_area

+ [«قبل الأثر، منو آخر من تقهوى معه؟»]
    ~ asked_coffee = true
    -> branch_coffee

+ [تطالع الشيخ وتسكت # check:الفِراسة · أثر رمل · صعوبة 10]
    -> branch_silent_gaze

=== branch_refuse ===
# speaker: mutlaq
«أنا تركت القص من سنين يا عوّاد. لا تحملني دم غيري مرتين.»

# speaker: sheikh_awwad
«ما طلبت منك تحكم على أحد، يا مِطلق. طلبت عينك تشوف. الغيم متلبّد، وإن مطرت الليلة انمحى الأثر كله... وتسوّد وجه القبيلة قدام أصحاب الضيف.»

# speaker: alhajis
# voice: true
نفس النبرة. قبل اثنعش سنة قال لك: بس شوف الرمل.

+ [«خلني أشوف الشداد... وما وعدتك بشي.»]
    -> wrap_opening
+ [«قبل ما أخطي خطوة، منو آخر من تقهوى معه؟»]
    ~ asked_coffee = true
    -> branch_coffee

=== branch_clear_area ===
# speaker: mutlaq
«ابعدوا الناس عن المكان قبل لا يدفنون الحقيقة برجولهم.»

# speaker: sheikh_awwad
«أمرك يا مِطلق. ما قربه غيري من الفجر... بس فهيد وقف هناك شوي قبل لا يعلمني.»

# speaker: alqass
# voice: true
«وقف شوي»؟ عينك على طرف الرمل شرق الشداد. خطوة ثقيلة، وعصا... أو ناقة تعرج؟

+ [«تمام. أبدأ من عند الشداد الحين.»]
    -> wrap_opening
+ [«وقول لي: منو آخر من تقهوى معه البارحة؟»]
    ~ asked_coffee = true
    -> branch_coffee

=== branch_coffee ===
# speaker: mutlaq
«قبل الأثر، منو آخر من تقهوى معه؟»

# speaker: sheikh_awwad
«دلة الضيف كانت تدخن عند طرف الديرة قبل العشا. هيا الراوية شافت ضوهم، وراعي القافلة مرّ قريب من بيت الضيف... بس ما دخلوا علي.»

# speaker: alferasa
# voice: true
انتبه لسرعة رمشه لما ذكر بيت الضيف. يعرف أكثر مما قال.

+ [«أبروح أعاين الشداد أول، وبعدها نكلم هيا.»]
    -> wrap_opening
+ [«ابعدوا الناس عن الشداد لا يضيع الأثر.» # tag:القصّ]
    ~ cleared_area = true
    -> branch_clear_area

=== branch_silent_gaze ===
# speaker: narrator
تطيل النظر في وجه الشيخ عوّاد دون كلمة. النار تطقطق بينكما، والريح تهز طارف بيت الشعر.

# speaker: alferasa
# voice: true
(معاينة المرحلة 2: فحص الكعاب وأثر الرمل سيتفعّل في المرحلة 3.)

# speaker: sheikh_awwad
«سكوتك أثقل من كلامك يا مِطلق. قول اللي في بالك... قبل لا يسبقنا المطر.»

# speaker: alhajis
# voice: true
هو يعرف شيء عن الغريب... شوف كيف شدّ عصاه.

+ [«الشداد عليه دم... بس أنت تعرف أكثر من اللي قلته.»]
    -> wrap_opening
+ [«ابعدوا الناس عن المكان.» # tag:القصّ]
    ~ cleared_area = true
    -> branch_clear_area

=== wrap_opening ===
# speaker: sheikh_awwad
«الضيف في وجهي ثلاثة أيام وثلث... وما بقى كثير. امشِ في الساحة، وشوف الشداد بعينك.»

# speaker: narrator
يمكنك الآن التجوّل في بيت الشيخ والضغط على «الشداد المقلوب» أو «الشيخ عوّاد» لإعادة الحديث.
-> END

=== inspect_saddle ===
# speaker: narrator
شداد مقلوب على رمل بارد، وعليه لطخة دم داكنة صغيرة ما غطّت حتى طرف البطن.

# speaker: alqass
# voice: true
الدم قليل... هذي إصابة، مو قتل. بس الشداد انقلب على عجل، كأن أحد شدّه بقوة.

# speaker: alhajis
# voice: true
لا تسرع في الكلام... خل الباقي للمطر أو للحقيقة.
-> END
