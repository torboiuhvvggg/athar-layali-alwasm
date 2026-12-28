// مشهد الافتتاح — بيت الشيخ (المرحلة 3)
// منفصل بالكامل عن الكود البرمجي ليسهل تعديل الحوار واللهجة البدوية ومراجعتها.

VAR asked_coffee = false
VAR cleared_area = false
VAR refused_once = false

// متغيرات الأصوات (تُحدّث حيًّا من مجلس الراس قبل كل حوار)
VAR alqass_lvl = 2
VAR alferasa_lvl = 1
VAR alsalfa_lvl = 1
VAR alqaseed_lvl = 1
VAR almuruah_lvl = 1
VAR aldahaa_lvl = 1
VAR aljalad_lvl = 1
VAR alhajis_lvl = 2
VAR wajh = 0

-> opening_sheikh_tent

=== opening_sheikh_tent ===
# speaker: narrator
صوت النجر من بعيد. رمل بارد، وغيم واطي. الشيخ واقف عند شداد مقلوب.

# speaker: sheikh_awwad
«ضيفي يا مِطلق. نام في وجهي وصبحت ما لقيته.»

# speaker: alqass
# voice: true
شوف الرمل قبل لا تشوف وجهه. ثلاثة رجال مروا هنا، وواحد منهم رجع على خطاه.

{ alqass_lvl >= 4:
    # speaker: alqass
    # voice: true
    وحتى هذي الحصاة المنقلبة... لا تثق في الريح، كل شي هنا يصرخ باسم واحد!
}

# speaker: alhajis
# voice: true
آخر مرة شفت الأرض وتكلمت، مات رجّال.

{ alhajis_lvl >= 4:
    # speaker: alhajis
    # voice: true
    ارجع قبل لا تعيدها... السكوت أرحم من دم ثاني في رقبتك.
}

+ [«أنا تركت القص من سنين.»]
    ~ refused_once = true
    -> branch_refuse

+ [«ابعدوا الناس عن المكان.» # tag:القصّ]
    ~ cleared_area = true
    -> branch_clear_area

+ [«قبل الأثر، منو آخر من تقهوى معه؟»]
    ~ asked_coffee = true
    -> branch_coffee

+ [تطالع الشيخ وتسكت # checkId:gaze_sheikh # voiceId:alferasa # checkType:sand # difficulty:10 # successKnot:check_gaze_success # failKnot:check_gaze_fail]
    -> check_gaze_fail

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

{ alsalfa_lvl >= 3:
    # speaker: alsalfa
    # voice: true
    وتذكر: من يوم سُرقَت الذلول، وهيا تحتفظ بكل شاردة في دفاتر الصدر.
}

+ [«أبروح أعاين الشداد أول، وبعدها نكلم هيا.»]
    -> wrap_opening
+ [«ابعدوا الناس عن الشداد لا يضيع الأثر.» # tag:القصّ]
    ~ cleared_area = true
    -> branch_clear_area

=== check_gaze_success ===
# speaker: narrator
تثبت عينك في عين الشيخ عوّاد. تطول لحظة الصمت حتى ما يبقى إلا طقطقة الجمر.

# speaker: alferasa
# voice: true
شوف كفّه على عصاه... مو خايف على القبيلة وبس. هو عرف ملامح الضيف، وساكت عشان ما يفتح باب قديم.

# speaker: sheikh_awwad
«لا تطالعني كذا يا مِطلق... الضيف ذكّرني برجل مات من سنين. الله يرحمنا جميع... بس إذا انمحى الأثر، ضاع حقنا وحقه.»

# speaker: almuruah
# voice: true
صراحة الشيخ توجع... لو عطيته وعدك اليوم، لا تلتفت وراك.
-> wrap_opening

=== check_gaze_fail ===
# speaker: narrator
تحاول تقرأ وجه الشيخ، لكنه يميل براسه عن ضو الوجار وتغطي ظلال الغترة ملامحه.

# speaker: alferasa
# voice: true
ما انكشف وجهه الحين... لكن هذا أثر رمل: قوِّ «الفِراسة» بفنجال أو افحص الشداد المقلوب ثم ارجع وطالعه.

# speaker: sheikh_awwad
«سكوتك ثقيل يا مِطلق. الشداد عندك... وإن عندك سؤال قوله قبل لا يسبقنا المطر.»

+ [«طيب... خلني أعاين الشداد بعيني.»]
    -> wrap_opening
+ [«منو آخر من تقهوى معه؟»]
    ~ asked_coffee = true
    -> branch_coffee

=== wrap_opening ===
# speaker: sheikh_awwad
{
    - wajh >= 1:
        «بيض الله وجهك يا مِطلق. الضيف في وجهي ثلاثة أيام وثلث... الساحة كلها لك.»
    - wajh <= -1:
        «خلّك صريح معي يا مِطلق... ما بقى وقت للصدّ. شوف الشداد بعينك.»
    - else:
        «الضيف في وجهي ثلاثة أيام وثلث... وما بقى كثير. امشِ في الساحة، وشوف الشداد بعينك.»
}

# speaker: narrator
يمكنك الآن التجوّل وتفقّد «الشداد المقلوب»، و«رماد دلة بارد»، و«شجيرة عوسج (خيط أحمر)»، و«بيت الضيف» لتسجيل الأدلة في «دفتر هيا».
-> END

=== inspect_saddle ===
# speaker: narrator
شداد مقلوب على رمل بارد، وعليه لطخة دم داكنة صغيرة ما غطّت حتى طرف البطن.

# speaker: alqass
# voice: true
الدم قليل... هذي إصابة، مو قتل. لكن سحبة الشداد على الرمل تحكي قصة ثانية.

{ alqaseed_lvl >= 3:
    # speaker: alqaseed
    # voice: true
    الشداد مقلوب مثل بيتٍ طاح عموده... ومين يقلب شداد ضيف إلا واحدٍ يبغى يسرق الستر؟
}

+ [افحص لطخة الدم وسحبة الشداد # checkId:saddle_rock_check # voiceId:alqass # checkType:rock # difficulty:11 # successKnot:saddle_rock_success # failKnot:saddle_rock_fail]
    -> saddle_rock_fail
+ [توقف وتأمل المراح من بعيد دون لمس الأثر]
    # speaker: narrator
    تركت الشداد مثل ما هو حتى يطمئن قلبك وتجهّز نفسك.
    -> END

=== saddle_rock_success ===
# speaker: narrator
تجثو على ركبتك وتحك الرمل بطرف أصابعك بهدوء.

# speaker: alqass
# voice: true
شوف! الخشب متشظي من صوب واحد، والدم على حافة السير فقط. سيف ما انقتل... انضرب وهو يحاول يشد رحاله، وجرّه أحد ناحية الشرق!

# speaker: aldahaa
# voice: true
معلومة تساوي وزنها ذهب. لا ترميها قدام الشيخ دفعة وحدة.

# speaker: narrator
كسبت بصيرة من الدليل (+1 لمحاولات الرمل القادمة) وفنجالًا إضافيًا لـ«مجلس الراس».
-> END

=== saddle_rock_fail ===
# speaker: narrator
قبل لا تميز طرف السحبة، تهب نسمة باردة وتذري الرمل الخفيف فوق الخدش.

# speaker: alhajis
# voice: true
ضاعت التفصيلة... هذا أثر صخر ما يعود. لكن الديرة فيها لسان يتكلم أكثر من الرمل.

# speaker: aljalad
# voice: true
لا توقف عشان غلطة وحدة. امشِ وخُذ الحقيقة من صدور الرجال — هيا الراوية والشيخ.

# speaker: narrator
الفشل فتح لك طريقًا آخر دون توقيف اللعبة: اسأل عن القهوة والناس حول بيت الضيف.
-> END

=== inspect_cold_dallah ===
# speaker: narrator
عند طرف الساحة، رماد دلة بردت من الليلة الماضية، وحولها فنجالين مقلوبين على عجل.

# speaker: alqass
# voice: true
الرماد طري، ما مرّت عليه ريح قوية. وفنجالين مو واحد... الضيف تقهوى مع أحد هنا قبل لا يختفي.

# speaker: alferasa
# voice: true
اللي يصبّ للغريب ثم يهرب ما كان قاصد العشا. فيه خوف... أو اتفاق.

# speaker: narrator
سُجّل الدليل في «دفتر هيا»: رماد دلة بارد وفنجالين.
-> END

=== inspect_awsaj_thread ===
# speaker: narrator
تلمح خيطًا أحمر رفيعًا عالقًا على شوك شجيرة العوسج، تلاعبه الريح الباردة.

# speaker: alqass
# voice: true
نسيج صوف غليظ... هذا خيط سدو أحمر مو من خيام الضيوف.

# speaker: alsalfa
# voice: true
نقش هاللون وفتلته معروفة في الديرة... ما تنسجه بهالطريقة إلا وضحا المداوية.

# speaker: narrator
سُجّل الدليل في «دفتر هيا»: خيط سدو أحمر.
-> END

=== inspect_guest_tent ===
# speaker: narrator
تزيح طرف بيت الضيف برفق. الفراش مطوي على عجلة، والمكان خالٍ إلا من رائحة هيل قديمة.

# speaker: alqass
# voice: true
خرج الضيف اختفى، وما في أثر لبوصلته النحاس. لكن ما في دم جوه الخيمة... الشجار صار برا.

# speaker: narrator
دوّنت هيا ملاحظة جديدة في دفترها.
-> END
