/* Питання теми «Привітання і знайомство» (greetings).
   Id питань не змінюються і не використовуються повторно — нові питання лише додаються в кінець.
   why — рівно 4 пояснення в тому ж порядку, що й answers. */
window.COURSE = window.COURSE || { topics: [], questions: {}, theory: {} };

COURSE.questions["greetings"] = [
  {
    id: "greetings-001", topic: "greetings", type: "es-ua",
    question: "Що означає «¡Hola!»?",
    answers: ["Привіт", "Бувай", "Дякую", "Вибачте"],
    correct: 0,
    why: [
      "¡Hola! — універсальне привітання: «привіт», «добрий день». Доречне і з друзями, і з незнайомими.",
      "«Бувай» — це adiós або hasta luego.",
      "«Дякую» — це gracias.",
      "«Вибачте» — це perdón або disculpe."
    ],
    say: "¡Hola!",
    theory: "greetings#s1"
  },
  {
    id: "greetings-002", topic: "greetings", type: "ua-es",
    question: "Як сказати іспанською «Доброго ранку»?",
    answers: ["Buenos días", "Buenas tardes", "Buenas noches", "Hasta luego"],
    correct: 0,
    why: [
      "Buenos días — «доброго ранку», «добрий день»: так вітаються зранку і до обіду.",
      "Buenas tardes — «добрий день» після обіду.",
      "Buenas noches — «добрий вечір» або «на добраніч».",
      "Hasta luego — це прощання: «до зустрічі»."
    ],
    say: "Buenos días.",
    theory: "greetings#s1"
  },
  {
    id: "greetings-003", topic: "greetings", type: "situation",
    question: "16:00. Ви заходите в аптеку. Як привітатися?",
    answers: ["Buenas tardes", "Buenos días", "Buenas noches", "Hasta mañana"],
    correct: 0,
    why: [
      "Після обіду й до вечора вітаються buenas tardes.",
      "Buenos días кажуть до обіду, а о 16:00 уже пізно.",
      "Buenas noches — пізно ввечері й уночі.",
      "Hasta mañana — це прощання: «до завтра»."
    ],
    say: "Buenas tardes.",
    theory: "greetings#s1"
  },
  {
    id: "greetings-004", topic: "greetings", type: "es-ua",
    question: "Що означає «Buenas noches»?",
    answers: ["Добрий вечір", "Добрий день", "Доброго ранку", "До завтра"],
    correct: 0,
    why: [
      "Buenas noches — і привітання ввечері («добрий вечір»), і прощання перед сном («на добраніч»).",
      "«Добрий день» — buenos días або buenas tardes.",
      "«Доброго ранку» — buenos días.",
      "«До завтра» — hasta mañana."
    ],
    say: "Buenas noches.",
    theory: "greetings#s1"
  },
  {
    id: "greetings-005", topic: "greetings", type: "error",
    question: "Знайдіть вираз із помилкою.",
    answers: ["Buenos tardes", "Buenos días", "Buenas noches", "Muchas gracias"],
    correct: 0,
    why: [
      "Помилка: tarde — жіночого роду, тому buenas tardes.",
      "Тут усе правильно: día — чоловічого роду, тому buenos días.",
      "Тут усе правильно: noche — жіночого роду, тому buenas noches.",
      "Тут усе правильно: gracias — жіночого роду, тому muchas gracias."
    ],
    say: "Buenas tardes.",
    theory: "greetings#s1"
  },
  {
    id: "greetings-006", topic: "greetings", type: "situation",
    question: "Друг питає: «¿Qué tal?» Що відповісти?",
    hint: "¿Qué tal? — Як справи?",
    answers: ["Bien, gracias. ¿Y tú?", "Me llamo Pablo.", "Soy de Ucrania.", "De nada."],
    correct: 0,
    why: [
      "¿Qué tal? — «як справи?». Відповідаємо, як справи, і питаємо навзаєм: ¿y tú?",
      "Me llamo Pablo — «мене звати Пабло»: це відповідь на ¿cómo te llamas?",
      "Soy de Ucrania — «я з України»: це відповідь на ¿de dónde eres?",
      "De nada — «нема за що»: так відповідають на gracias."
    ],
    say: "Bien, gracias. ¿Y tú?",
    theory: "greetings#s2"
  },
  {
    id: "greetings-007", topic: "greetings", type: "ua-es",
    question: "Як сказати іспанською «Дякую»?",
    answers: ["Gracias", "Por favor", "De nada", "Perdón"],
    correct: 0,
    why: [
      "Gracias — «дякую». Muchas gracias — «щиро дякую».",
      "Por favor — «будь ласка» у проханні.",
      "De nada — «нема за що»: відповідь на «дякую».",
      "Perdón — «вибачте», «перепрошую»."
    ],
    say: "Gracias.",
    theory: "greetings#s7"
  },
  {
    id: "greetings-008", topic: "greetings", type: "situation",
    question: "Вам кажуть «Gracias». Як відповісти «Будь ласка»?",
    answers: ["De nada", "Por favor", "Gracias", "Lo siento"],
    correct: 0,
    why: [
      "У відповідь на gracias кажуть de nada — «нема за що».",
      "Por favor — «будь ласка» тільки в проханні: Un café, por favor. Відповідати так на «дякую» не можна.",
      "Gracias — це саме «дякую», а не відповідь на нього.",
      "Lo siento — «мені шкода», «вибачте»."
    ],
    say: "De nada.",
    theory: "greetings#s7"
  },
  {
    id: "greetings-009", topic: "greetings", type: "ua-es",
    question: "Як запитати іспанською «Як тебе звати?»",
    answers: ["¿Cómo te llamas?", "¿Cómo estás?", "¿De dónde eres?", "¿Qué tal?"],
    correct: 0,
    why: [
      "¿Cómo te llamas? — дослівно «як ти себе називаєш?»: так питають ім’я.",
      "¿Cómo estás? — «як ти?», «як справи?».",
      "¿De dónde eres? — «звідки ти?».",
      "¿Qué tal? — «як справи?»."
    ],
    say: "¿Cómo te llamas?",
    theory: "greetings#s3"
  },
  {
    id: "greetings-010", topic: "greetings", type: "gap",
    question: "—¿Cómo te llamas?\n—___ Ana.",
    hint: "— Як тебе звати? — Мене звати Ана.",
    answers: ["Me llamo", "Te llamas", "Se llama", "Llamo"],
    correct: 0,
    why: [
      "Me llamo — «мене звати» (дослівно «я себе називаю»).",
      "Te llamas — «тебе звати»: так кажуть про співрозмовника.",
      "Se llama — «його / її звати» або «Вас звати».",
      "Llamo без me — «я кличу», «я телефоную». Потрібно me llamo."
    ],
    say: "Me llamo Ana.",
    theory: "greetings#s3"
  },
  {
    id: "greetings-011", topic: "greetings", type: "form",
    question: "Вас із кимось знайомлять. Ви — жінка. Що скажете?",
    hint: "«Дуже приємно»",
    answers: ["Encantada", "Encantado", "Encantados", "Encantadas"],
    correct: 0,
    why: [
      "Жінка каже encantada: слово узгоджується з родом того, хто говорить.",
      "Encantado каже чоловік.",
      "Encantados — множина: так кажуть, наприклад, подружжя від імені обох.",
      "Encantadas — так кажуть кілька жінок разом."
    ],
    say: "Encantada.",
    theory: "greetings#s4"
  },
  {
    id: "greetings-012", topic: "greetings", type: "situation",
    question: "Вас знайомлять: «Este es Pablo». Що сказати Пабло?",
    hint: "Este es Pablo — Це Пабло.",
    answers: ["Mucho gusto", "De nada", "Lo siento", "Hasta luego"],
    correct: 0,
    why: [
      "Mucho gusto — «дуже приємно»: так кажуть при знайомстві і чоловіки, і жінки.",
      "De nada — «нема за що»: відповідь на gracias.",
      "Lo siento — «мені шкода».",
      "Hasta luego — це прощання, а вас тільки-но познайомили."
    ],
    say: "Mucho gusto.",
    theory: "greetings#s4"
  },
  {
    id: "greetings-013", topic: "greetings", type: "gap",
    question: "—Encantado.\n—___.",
    hint: "— Дуже приємно. — Навзаєм.",
    answers: ["Igualmente", "De nada", "Lo siento", "Por favor"],
    correct: 0,
    why: [
      "Igualmente — «навзаєм», «мені теж»: звична відповідь на encantado чи mucho gusto.",
      "De nada — відповідь на gracias, а не на encantado.",
      "Lo siento — «мені шкода».",
      "Por favor — «будь ласка» у проханні."
    ],
    say: "Encantado. Igualmente.",
    theory: "greetings#s4"
  },
  {
    id: "greetings-014", topic: "greetings", type: "ua-es",
    question: "Як запитати іспанською «Звідки ти?»",
    answers: ["¿De dónde eres?", "¿Dónde estás?", "¿Cómo eres?", "¿Cómo estás?"],
    correct: 0,
    why: [
      "¿De dónde eres? — «звідки ти (родом)?». Відповідь: Soy de Ucrania.",
      "¿Dónde estás? — «де ти (зараз)?»: про місце, а не про походження.",
      "¿Cómo eres? — «який ти?»: про характер чи зовнішність.",
      "¿Cómo estás? — «як ти?», «як справи?»."
    ],
    say: "¿De dónde eres?",
    theory: "greetings#s5"
  },
  {
    id: "greetings-015", topic: "greetings", type: "gap",
    question: "Soy ___ Ucrania.",
    hint: "Я з України.",
    answers: ["de", "en", "a", "con"],
    correct: 0,
    why: [
      "Походження: soy de + країна чи місто.",
      "En — «в, у» про місце: vivo en Ucrania — «я живу в Україні».",
      "A — «до, в» про напрямок: voy a Ucrania — «я їду в Україну».",
      "Con — «з» у значенні «разом із»: con Ana — «з Аною»."
    ],
    say: "Soy de Ucrania.",
    theory: "greetings#s5"
  },
  {
    id: "greetings-016", topic: "greetings", type: "form",
    question: "Олег з України. Як він скаже «Я українець»?",
    answers: ["Soy ucraniano.", "Soy ucraniana.", "Soy Ucrania.", "Soy ucranianos."],
    correct: 0,
    why: [
      "Чоловік каже ucraniano. Національність пишемо з малої літери.",
      "Ucraniana — так каже жінка: «я українка».",
      "Ucrania — назва країни. «Я з України» — soy de Ucrania.",
      "Ucranianos — множина, а «я» — одна людина. Порівняйте: somos ucranianos — «ми українці»."
    ],
    say: "Soy ucraniano.",
    theory: "greetings#s5"
  },
  {
    id: "greetings-017", topic: "greetings", type: "situation",
    question: "Ви звертаєтеся до незнайомої літньої пані. Як ввічливо запитати «Як Ви?»",
    answers: ["¿Cómo está usted?", "¿Cómo estás?", "¿Qué tal estás?", "¿Cómo estáis?"],
    correct: 0,
    why: [
      "До незнайомих старших людей звертаються на usted: ¿Cómo está usted?",
      "¿Cómo estás? — на «ти»: до незнайомої літньої людини це звучить надто фамільярно.",
      "¿Qué tal estás? — теж на «ти».",
      "¿Cómo estáis? — так звертаються до кількох людей на «ви» неформально."
    ],
    say: "¿Cómo está usted?",
    theory: "greetings#s6"
  },
  {
    id: "greetings-018", topic: "greetings", type: "gap",
    question: "¿Cómo se ___ usted?",
    hint: "Як Вас звати?",
    answers: ["llama", "llamas", "llamo", "llaman"],
    correct: 0,
    why: [
      "З usted дієслово стоїть у формі «він / вона»: se llama.",
      "Llamas — форма для tú: ¿Cómo te llamas?",
      "Llamo — форма для yo: me llamo.",
      "Llaman — множина: ¿Cómo se llaman ustedes? — так питають кількох людей."
    ],
    say: "¿Cómo se llama usted?",
    theory: "greetings#s3"
  },
  {
    id: "greetings-019", topic: "greetings", type: "es-ua",
    question: "Що означає «Hasta luego»?",
    answers: ["До зустрічі", "Добрий день", "До завтра", "Ласкаво просимо"],
    correct: 0,
    why: [
      "Hasta luego — «до зустрічі», «бувай». В Іспанії так прощаються дуже часто, навіть якщо не планують скоро бачитися.",
      "«Добрий день» — buenos días або buenas tardes.",
      "«До завтра» — hasta mañana.",
      "«Ласкаво просимо» — bienvenido."
    ],
    say: "Hasta luego.",
    theory: "greetings#s7"
  },
  {
    id: "greetings-020", topic: "greetings", type: "situation",
    question: "Ви йдете з роботи, а колегу побачите завтра. Що сказати?",
    answers: ["Hasta mañana", "Buenos días", "Mucho gusto", "Igualmente"],
    correct: 0,
    why: [
      "Hasta mañana — «до завтра»: ви побачитеся завтра.",
      "Buenos días — «доброго ранку»: так вітаються зранку, а вам треба попрощатися до завтра.",
      "Mucho gusto — «дуже приємно»: так кажуть при знайомстві.",
      "Igualmente — «навзаєм»: відповідь на encantado."
    ],
    say: "Hasta mañana.",
    theory: "greetings#s7"
  },
  {
    id: "greetings-021", topic: "greetings", type: "situation",
    question: "Ви ненароком штовхнули когось у метро. Що сказати?",
    answers: ["Perdón", "De nada", "Por favor", "Igualmente"],
    correct: 0,
    why: [
      "Perdón — «вибачте», «перепрошую»: коротке вибачення за незручність.",
      "De nada — «нема за що».",
      "Por favor — «будь ласка» у проханні.",
      "Igualmente — «навзаєм»."
    ],
    say: "¡Perdón!",
    theory: "greetings#s7"
  },
  {
    id: "greetings-022", topic: "greetings", type: "situation",
    question: "Ви хочете запитати дорогу в перехожого. З чого почати?",
    answers: ["Disculpe", "Lo siento", "De nada", "Encantado"],
    correct: 0,
    why: [
      "Disculpe — ввічливе «вибачте», щоб привернути увагу незнайомої людини (на «Ви»).",
      "Lo siento — «мені шкода»: так вибачаються або співчувають, а не звертаються до когось.",
      "De nada — «нема за що».",
      "Encantado — «дуже приємно»: так кажуть при знайомстві."
    ],
    say: "Disculpe.",
    theory: "greetings#s7"
  },
  {
    id: "greetings-023", topic: "greetings", type: "situation",
    question: "Ви знайомите друзів зі своєю сестрою Мартою. Що сказати?",
    answers: ["Esta es Marta.", "Este es Marta.", "Esto es Marta.", "Estos son Marta."],
    correct: 0,
    why: [
      "Представляючи жінку, кажуть esta es: Esta es Marta — «Це Марта».",
      "Este es — так представляють чоловіка: Este es Pablo.",
      "Esto — «це» про предмет чи ситуацію, а не про людину.",
      "Estos son — «це …» про кількох людей."
    ],
    say: "Esta es Marta.",
    theory: "greetings#s4"
  },
  {
    id: "greetings-024", topic: "greetings", type: "sentence",
    question: "Як правильно записати питання «Як ти?»",
    answers: ["¿Cómo estás?", "Cómo estás?", "¿Cómo estás¿", "¿Como estás?"],
    correct: 0,
    why: [
      "Іспанське питання відкривається перевернутим знаком ¿ і закривається звичайним ?.",
      "Бракує знака ¿ на початку: в іспанській він обов’язковий.",
      "У кінці питання ставлять звичайний знак ?, а не перевернутий.",
      "Питальне слово пишуть зі знаком наголосу: ¿Cómo…?"
    ],
    say: "¿Cómo estás?",
    theory: "greetings#s8"
  },
  {
    id: "greetings-025", topic: "greetings", type: "situation",
    question: "Ви хочете щось запитати в колеги, з яким ви на «ти». З чого почати?",
    answers: ["Perdona", "Perdone", "Lo siento", "De nada"],
    correct: 0,
    why: [
      "Perdona — «вибач»: так звертаються до того, з ким ви на «ти».",
      "Perdone — те саме, але на «Ви»: до колеги, з яким ви на «ти», це звучить надто офіційно.",
      "Lo siento — «мені шкода»: так не звертаються до когось.",
      "De nada — «нема за що»: відповідь на gracias."
    ],
    say: "Perdona.",
    theory: "greetings#s7"
  },
  {
    id: "greetings-026", topic: "greetings", type: "gap",
    question: "—¿Cómo estás?\n—Muy bien, ¿y ___?",
    hint: "— Як ти? — Дуже добре, а ти?",
    answers: ["tú", "te", "ti", "tuyo"],
    correct: 0,
    why: [
      "У зустрічному питанні після y ставимо tú: ¿y tú? — «а ти?».",
      "Te — «тебе», «тобі»: вживається тільки разом із дієсловом (te llamas), окремо — ні.",
      "Ti — форма після прийменників: para ti — «для тебе».",
      "Tuyo — «твій»: es tuyo — «це твоє»."
    ],
    say: "Muy bien, ¿y tú?",
    theory: "greetings#s2"
  },
  {
    id: "greetings-027", topic: "greetings", type: "situation",
    question: "Колега розповідає, що захворіла його мама. Що сказати?",
    answers: ["Lo siento.", "Perdón.", "De nada.", "Igualmente."],
    correct: 0,
    why: [
      "Lo siento — «мені шкода»: так співчувають.",
      "Perdón — «вибачте»: так просять вибачення за свою незручність, а не співчувають.",
      "De nada — «нема за що»: відповідь на gracias.",
      "Igualmente — «навзаєм»: відповідь на encantado."
    ],
    say: "Lo siento.",
    theory: "greetings#s7"
  },
  {
    id: "greetings-028", topic: "greetings", type: "error",
    question: "Знайдіть речення з помилкою.",
    answers: ["Me llamo es Ana.", "Se llama Ana.", "Mi nombre es Ana.", "Soy Ana."],
    correct: 0,
    why: [
      "Помилка: змішано дві конструкції. Треба або me llamo Ana, або mi nombre es Ana.",
      "Тут усе правильно: se llama Ana — «її звати Ана».",
      "Тут усе правильно: mi nombre es Ana — «моє ім’я Ана».",
      "Тут усе правильно: soy Ana — «я Ана»."
    ],
    say: "Me llamo Ana.",
    theory: "greetings#s3"
  },
  {
    id: "greetings-029", topic: "greetings", type: "gap",
    question: "Ви заходите в аудиторію і вітаєтеся з одногрупниками:\n«Hola, ¿qué tal ___?»",
    hint: "Привіт, як ви?",
    answers: ["estáis", "estás", "está", "estoy"],
    correct: 0,
    why: [
      "До кількох людей неформально в Іспанії звертаються на vosotros: ¿qué tal estáis?",
      "Estás — до однієї людини на «ти».",
      "Está — до однієї людини на «Ви» (usted) або про «нього / неї».",
      "Estoy — «я (почуваюся)»: так говорять про себе."
    ],
    say: "Hola, ¿qué tal estáis?",
    theory: "greetings#s6"
  },
  {
    id: "greetings-030", topic: "greetings", type: "situation",
    question: "Пан Гарсія питає вас: «¿Cómo está usted?» Як відповісти й запитати навзаєм?",
    answers: ["Bien, gracias. ¿Y usted?", "Bien, gracias. ¿Y tú?", "Bien, gracias. ¿Y él?", "Bien, gracias. ¿Y vosotros?"],
    correct: 0,
    why: [
      "Пан Гарсія говорить з вами на usted — відповідайте так само ввічливо: ¿y usted?",
      "¿Y tú? — на «ти», а розмова ввічлива, на usted.",
      "¿Y él? — «а він?»: так питають про третю людину, а не про співрозмовника.",
      "¿Y vosotros? — неформальне «а ви?» до кількох людей, а пан Гарсія один."
    ],
    say: "Bien, gracias. ¿Y usted?",
    theory: "greetings#s6"
  }
];
