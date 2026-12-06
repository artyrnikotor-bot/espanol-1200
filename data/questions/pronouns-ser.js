/* Питання теми «Особові займенники і ser» (pronouns-ser).
   Id питань не змінюються і не використовуються повторно — нові питання лише додаються в кінець.
   why — рівно 4 пояснення в тому ж порядку, що й answers. */
window.COURSE = window.COURSE || { topics: [], questions: {}, theory: {} };

COURSE.questions["pronouns-ser"] = [
  {
    id: "pronouns-ser-001", topic: "pronouns-ser", type: "ua-es",
    question: "Як сказати іспанською «я»?",
    answers: ["yo", "tú", "él", "ella"],
    correct: 0,
    why: [
      "Yo — «я». Пишеться з малої літери, якщо не стоїть на початку речення.",
      "Tú — «ти».",
      "Él — «він».",
      "Ella — «вона»."
    ],
    say: "Yo.",
    theory: "pronouns-ser#s1"
  },
  {
    id: "pronouns-ser-002", topic: "pronouns-ser", type: "es-ua",
    question: "Що означає «nosotros»?",
    answers: ["ми", "ви", "вони", "ти"],
    correct: 0,
    why: [
      "Nosotros — «ми». Якщо в групі самі жінки — nosotras.",
      "«Ви» — vosotros (неформально) або ustedes (ввічливо).",
      "«Вони» — ellos або ellas.",
      "«Ти» — tú."
    ],
    say: "Nosotros.",
    theory: "pronouns-ser#s1"
  },
  {
    id: "pronouns-ser-003", topic: "pronouns-ser", type: "gap",
    question: "Yo ___ Olena.",
    hint: "Я Олена.",
    answers: ["soy", "eres", "es", "somos"],
    correct: 0,
    why: [
      "Yo soy — «я є». Форма ser для «я» — soy.",
      "Eres — форма для tú: tú eres — «ти є».",
      "Es — форма для él, ella, usted.",
      "Somos — форма для nosotros: «ми є»."
    ],
    say: "Yo soy Olena.",
    theory: "pronouns-ser#s3"
  },
  {
    id: "pronouns-ser-004", topic: "pronouns-ser", type: "gap",
    question: "Tú ___ mi amigo.",
    hint: "Ти мій друг.",
    answers: ["eres", "es", "soy", "sois"],
    correct: 0,
    why: [
      "Tú eres — «ти є».",
      "Es — форма для él, ella, usted, а не для tú.",
      "Soy — форма для yo.",
      "Sois — форма для vosotros: «ви є»."
    ],
    say: "Tú eres mi amigo.",
    theory: "pronouns-ser#s3"
  },
  {
    id: "pronouns-ser-005", topic: "pronouns-ser", type: "ua-es",
    question: "Як сказати іспанською «вона»?",
    answers: ["ella", "él", "ellas", "usted"],
    correct: 0,
    why: [
      "Ella — «вона».",
      "Él — «він».",
      "Ellas — «вони» про групу жінок.",
      "Usted — ввічливе «Ви» до однієї людини."
    ],
    say: "Ella.",
    theory: "pronouns-ser#s1"
  },
  {
    id: "pronouns-ser-006", topic: "pronouns-ser", type: "gap",
    question: "Él ___ profesor.",
    hint: "Він учитель.",
    answers: ["es", "está", "eres", "son"],
    correct: 0,
    why: [
      "Професію називають через ser: él es profesor. Артикль перед професією не потрібен.",
      "Estar — про стан і місце, а професію називають через ser.",
      "Eres — форма для tú.",
      "Son — форма для ellos, ellas, ustedes."
    ],
    say: "Él es profesor.",
    theory: "pronouns-ser#s5"
  },
  {
    id: "pronouns-ser-007", topic: "pronouns-ser", type: "form",
    question: "Яка форма ser для nosotros («ми»)?",
    answers: ["somos", "sois", "son", "soy"],
    correct: 0,
    why: [
      "Nosotros somos — «ми є».",
      "Sois — для vosotros («ви»).",
      "Son — для ellos, ellas, ustedes.",
      "Soy — для yo."
    ],
    say: "Nosotros somos.",
    theory: "pronouns-ser#s3"
  },
  {
    id: "pronouns-ser-008", topic: "pronouns-ser", type: "es-ua",
    question: "Що означає «Ellos son españoles»?",
    answers: ["Вони іспанці.", "Ми іспанці.", "Ви іспанці.", "Він іспанець."],
    correct: 0,
    why: [
      "Ellos — «вони», son — «є»: «Вони іспанці».",
      "«Ми іспанці» — nosotros somos españoles.",
      "«Ви іспанці» — vosotros sois españoles.",
      "«Він іспанець» — él es español."
    ],
    say: "Ellos son españoles.",
    theory: "pronouns-ser#s3"
  },
  {
    id: "pronouns-ser-009", topic: "pronouns-ser", type: "gap",
    question: "Vosotros ___ estudiantes.",
    hint: "Ви студенти.",
    answers: ["sois", "son", "somos", "eres"],
    correct: 0,
    why: [
      "Vosotros sois — «ви є» (неформально, до кількох людей).",
      "Son — для ellos, ellas, ustedes. З vosotros — sois.",
      "Somos — для nosotros («ми»).",
      "Eres — для tú («ти»)."
    ],
    say: "Vosotros sois estudiantes.",
    theory: "pronouns-ser#s3"
  },
  {
    id: "pronouns-ser-010", topic: "pronouns-ser", type: "gap",
    question: "Ustedes ___ muy amables.",
    hint: "Ви дуже люб’язні (ввічливо, до кількох людей).",
    answers: ["son", "sois", "somos", "es"],
    correct: 0,
    why: [
      "Ustedes — ввічливе «ви» до кількох людей. Дієслово — у формі «вони»: son.",
      "Sois — форма для vosotros. З ustedes — son.",
      "Somos — для nosotros («ми»).",
      "Es — для однієї людини: usted es."
    ],
    say: "Ustedes son muy amables.",
    theory: "pronouns-ser#s2"
  },
  {
    id: "pronouns-ser-011", topic: "pronouns-ser", type: "situation",
    question: "Ви звертаєтеся до кількох друзів. Як сказати «ви»?",
    hint: "Неформально, в Іспанії",
    answers: ["vosotros", "usted", "ellos", "nosotros"],
    correct: 0,
    why: [
      "До кількох людей неформально в Іспанії кажуть vosotros (до самих жінок — vosotras).",
      "Usted — ввічливе «Ви» до однієї людини.",
      "Ellos — «вони»: так говорять про людей, а не до них.",
      "Nosotros — «ми»."
    ],
    say: "Vosotros.",
    theory: "pronouns-ser#s2"
  },
  {
    id: "pronouns-ser-012", topic: "pronouns-ser", type: "situation",
    question: "У банку ви говорите з двома літніми сеньйорами. Як ввічливо сказати «ви»?",
    answers: ["ustedes", "vosotros", "usted", "ellos"],
    correct: 0,
    why: [
      "Ввічливо до кількох людей — ustedes.",
      "Vosotros — неформальне «ви»: з літніми незнайомими людьми краще ustedes.",
      "Usted — ввічливе «Ви», але до однієї людини.",
      "Ellos — «вони»: так говорять про людей, а не до них."
    ],
    say: "Ustedes.",
    theory: "pronouns-ser#s2"
  },
  {
    id: "pronouns-ser-013", topic: "pronouns-ser", type: "ua-es",
    question: "Як сказати іспанською «Я студентка»?",
    answers: ["Soy estudiante.", "Yo estudiante.", "Estoy estudiante.", "Es estudiante."],
    correct: 0,
    why: [
      "Ser + заняття без артикля. Estudiante — однаково для чоловіків і жінок.",
      "В українській «є» пропускають, а в іспанській дієслово обов’язкове.",
      "Ким ви є — це ser, а не estar.",
      "Es — «він / вона є» або «Ви є»; про себе — soy."
    ],
    say: "Soy estudiante.",
    theory: "pronouns-ser#s5"
  },
  {
    id: "pronouns-ser-014", topic: "pronouns-ser", type: "gap",
    question: "Ana y yo ___ amigas.",
    hint: "Ана і я — подруги.",
    answers: ["somos", "son", "sois", "es"],
    correct: 0,
    why: [
      "Ana y yo — це «ми» (nosotras), тому somos.",
      "Son — для «вони». Але якщо в групі є «я», це вже «ми».",
      "Sois — для vosotros («ви»).",
      "Es — для однієї людини."
    ],
    say: "Ana y yo somos amigas.",
    theory: "pronouns-ser#s7"
  },
  {
    id: "pronouns-ser-015", topic: "pronouns-ser", type: "situation",
    question: "Ви розповідаєте про Ану і Пабло. Як сказати про них «вони»?",
    answers: ["ellos", "ellas", "ustedes", "nosotros"],
    correct: 0,
    why: [
      "Змішана група (чоловік і жінка) — ellos: у множині переважає чоловічий рід.",
      "Ellas — лише про групу з самих жінок.",
      "Ustedes — ввічливе «ви» до кількох людей, а не «вони».",
      "Nosotros — «ми»."
    ],
    say: "Ellos.",
    theory: "pronouns-ser#s7"
  },
  {
    id: "pronouns-ser-016", topic: "pronouns-ser", type: "es-ua",
    question: "Що означає «¿Eres de Madrid?»",
    answers: ["Ти з Мадрида?", "Він із Мадрида?", "Ви з Мадрида?", "Я з Мадрида?"],
    correct: 0,
    why: [
      "Eres — форма для tú: «Ти з Мадрида?» Займенник tú можна не казати.",
      "«Він із Мадрида?» — ¿Es de Madrid? або ¿Él es de Madrid?",
      "«Ви з Мадрида?» — ¿Es usted de Madrid? або, до кількох людей, ¿Sois de Madrid?",
      "«Я з Мадрида?» — ¿Soy de Madrid? (форма для yo)."
    ],
    say: "¿Eres de Madrid?",
    theory: "pronouns-ser#s3"
  },
  {
    id: "pronouns-ser-017", topic: "pronouns-ser", type: "situation",
    question: "Вас питають: «¿Eres de Barcelona?» Як відповісти «Ні, я не з Барселони»?",
    answers: ["No, no soy de Barcelona.", "No, soy de Barcelona.", "No, soy no de Barcelona.", "No, yo no de Barcelona."],
    correct: 0,
    why: [
      "Перше no — «ні», друге — «не» перед дієсловом.",
      "Бракує другого no: вийшло «Ні, я з Барселони».",
      "No ставимо перед дієсловом, а не після нього.",
      "Без дієслова не можна: no soy de…"
    ],
    say: "No, no soy de Barcelona.",
    theory: "pronouns-ser#s6"
  },
  {
    id: "pronouns-ser-018", topic: "pronouns-ser", type: "error",
    question: "Знайдіть речення з помилкою.",
    answers: ["El es de Sevilla.", "Tú eres de Sevilla.", "Ella es de Sevilla.", "Es de Sevilla."],
    correct: 0,
    why: [
      "Помилка: «він» — це él з наголосом. El без наголосу — артикль: el libro.",
      "Тут усе правильно: tú («ти») — зі знаком наголосу.",
      "Тут усе правильно: ella es de Sevilla — «вона із Севільї».",
      "Тут усе правильно: займенник можна пропустити."
    ],
    say: "Él es de Sevilla.",
    theory: "pronouns-ser#s1"
  },
  {
    id: "pronouns-ser-019", topic: "pronouns-ser", type: "ua-es",
    question: "Як сказати іспанською «Ми не студенти»?",
    answers: ["No somos estudiantes.", "Somos no estudiantes.", "No estamos estudiantes.", "Nosotros no son estudiantes."],
    correct: 0,
    why: [
      "No ставимо перед дієсловом: no somos estudiantes.",
      "No стоїть перед дієсловом, а не після нього.",
      "Про те, ким ми є, говорять через ser, а не estar.",
      "З nosotros — форма somos, а не son."
    ],
    say: "No somos estudiantes.",
    theory: "pronouns-ser#s6"
  },
  {
    id: "pronouns-ser-020", topic: "pronouns-ser", type: "sentence",
    question: "Як ввічливо запитати «Ви лікар?»",
    answers: ["¿Es usted médico?", "¿Eres usted médico?", "¿Está usted médico?", "¿Usted médico?"],
    correct: 0,
    why: [
      "З usted — форма es. У питанні підмет часто ставлять після дієслова: ¿Es usted médico?",
      "Eres — форма для tú, з usted не поєднується.",
      "Професію називають через ser, а не estar.",
      "Без дієслова не можна: в іспанській «є» обов’язкове."
    ],
    say: "¿Es usted médico?",
    theory: "pronouns-ser#s6"
  },
  {
    id: "pronouns-ser-021", topic: "pronouns-ser", type: "situation",
    question: "Вас питають: «¿Eres española?» Ви українка. Що відповісти?",
    hint: "¿Eres española? — Ти іспанка?",
    answers: ["No, soy ucraniana.", "No, eres ucraniana.", "No, es ucraniana.", "No, estoy ucraniana."],
    correct: 0,
    why: [
      "Про себе — soy: «Ні, я українка».",
      "Eres — «ти є»: вийде «ні, ти українка».",
      "Es — «він / вона є» або «Ви є».",
      "Національність — це ser, а не estar."
    ],
    say: "No, soy ucraniana.",
    theory: "pronouns-ser#s5"
  },
  {
    id: "pronouns-ser-022", topic: "pronouns-ser", type: "gap",
    question: "Marta y tú ___ hermanas.",
    hint: "Марта і ти — сестри.",
    answers: ["sois", "somos", "es", "eres"],
    correct: 0,
    why: [
      "Marta y tú — це «ви» (vosotras), тому sois.",
      "Somos — «ми»: так було б, якби йшлося про «Марта і я».",
      "Es — форма для однієї людини.",
      "Eres — форма для tú, а тут дві людини."
    ],
    say: "Marta y tú sois hermanas.",
    theory: "pronouns-ser#s7"
  },
  {
    id: "pronouns-ser-023", topic: "pronouns-ser", type: "gap",
    question: "Madrid ___ una ciudad grande.",
    hint: "Мадрид — велике місто.",
    answers: ["es", "está", "son", "hay"],
    correct: 0,
    why: [
      "Що це таке і яке воно — ser: Madrid es una ciudad grande.",
      "Estar — про місце чи стан: Madrid está en España — «Мадрид розташований в Іспанії».",
      "Son — множина, а Madrid — одне місто.",
      "Hay — «є, існує»: hay un parque — «є парк». З підметом Madrid так не кажуть."
    ],
    say: "Madrid es una ciudad grande.",
    theory: "pronouns-ser#s5"
  },
  {
    id: "pronouns-ser-024", topic: "pronouns-ser", type: "situation",
    question: "Ви телефонуєте подрузі й представляєтеся: «Це Олена». Як сказати?",
    answers: ["Soy Olena.", "Estoy Olena.", "Es Olena.", "Eres Olena."],
    correct: 0,
    why: [
      "Представляючись, кажуть soy + ім’я: Soy Olena — дослівно «я є Олена».",
      "Estar з іменем не вживають.",
      "Es Olena — «це Олена»: так скаже про вас хтось інший.",
      "Eres Olena — «ти Олена»."
    ],
    say: "Hola, soy Olena.",
    theory: "pronouns-ser#s5"
  },
  {
    id: "pronouns-ser-025", topic: "pronouns-ser", type: "es-ua",
    question: "Що означає «¿Son ustedes españoles?»",
    answers: ["Ви іспанці?", "Вони іспанці?", "Ми іспанці?", "Ти іспанець?"],
    correct: 0,
    why: [
      "Ustedes — ввічливе «ви» до кількох людей; дієслово — як із «вони»: son.",
      "«Вони іспанці?» — ¿Son ellos españoles?",
      "«Ми іспанці?» — ¿Somos españoles?",
      "«Ти іспанець?» — ¿Eres español?"
    ],
    say: "¿Son ustedes españoles?",
    theory: "pronouns-ser#s2"
  },
  {
    id: "pronouns-ser-026", topic: "pronouns-ser", type: "ua-es",
    question: "Як сказати іспанською «Це моя подруга Марія»?",
    answers: ["Es mi amiga María.", "Está mi amiga María.", "Son mi amiga María.", "Soy mi amiga María."],
    correct: 0,
    why: [
      "Про іншу людину «це …» — es: Es mi amiga María. Про себе — soy.",
      "Está mi amiga María — «(тут) є моя подруга Марія»: про місце, а не про те, хто це.",
      "Son — форма множини, а подруга одна.",
      "Soy — «я є»: вийде «я моя подруга Марія»."
    ],
    say: "Es mi amiga María.",
    theory: "pronouns-ser#s5"
  },
  {
    id: "pronouns-ser-027", topic: "pronouns-ser", type: "gap",
    question: "—¿Sois hermanos?\n—No, ___ amigos.",
    hint: "— Ви брати? — Ні, ми друзі.",
    answers: ["somos", "sois", "son", "estamos"],
    correct: 0,
    why: [
      "Відповідаємо про себе: «ми є» — somos.",
      "Sois — «ви є»: так ставлять питання, а відповідаємо про себе.",
      "Son — «вони є».",
      "Хто ми одне одному (друзі, брати) — це ser, а не estar."
    ],
    say: "No, somos amigos.",
    theory: "pronouns-ser#s3"
  },
  {
    id: "pronouns-ser-028", topic: "pronouns-ser", type: "error",
    question: "Знайдіть речення з помилкою.",
    answers: ["Nosotros sois amigos.", "Vosotros sois amigos.", "Ellos son amigos.", "Nosotras somos amigas."],
    correct: 0,
    why: [
      "Помилка: з nosotros — somos. Sois — форма для vosotros.",
      "Тут усе правильно: vosotros sois.",
      "Тут усе правильно: ellos son.",
      "Тут усе правильно: nosotras somos amigas."
    ],
    say: "Nosotros somos amigos.",
    theory: "pronouns-ser#s3"
  },
  {
    id: "pronouns-ser-029", topic: "pronouns-ser", type: "sentence",
    question: "Як сказати «Він лікар, а вона вчителька»?",
    answers: ["Él es médico y ella es profesora.", "Es médico y es profesora.", "Él es médico y ella eres profesora.", "Él está médico y ella está profesora."],
    correct: 0,
    why: [
      "Коли треба показати, хто є хто, займенники él і ella потрібні.",
      "Без займенників незрозуміло, про кого йдеться: схоже, що одна людина — і лікар, і вчитель.",
      "Eres — форма для tú. З ella — es.",
      "Професію називають через ser, а не estar."
    ],
    say: "Él es médico y ella es profesora.",
    theory: "pronouns-ser#s4"
  },
  {
    id: "pronouns-ser-030", topic: "pronouns-ser", type: "situation",
    question: "На вечірці ви показуєте на групу дівчат: «Вони мої подруги». Як сказати?",
    answers: ["Ellas son mis amigas.", "Ellos son mis amigas.", "Ellas sois mis amigas.", "Ellas están mis amigas."],
    correct: 0,
    why: [
      "Група з самих дівчат — ellas, і дієслово son.",
      "Ellos — про чоловічу або змішану групу, а тут самі дівчата.",
      "Sois — форма для vosotros, а з ellas — son.",
      "Хто вони вам — це ser, а не estar."
    ],
    say: "Ellas son mis amigas.",
    theory: "pronouns-ser#s7"
  }
];
