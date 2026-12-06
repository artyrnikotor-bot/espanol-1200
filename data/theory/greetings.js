/* Теорія до теми «Привітання і знайомство» (greetings).
   id розділів (s1, s2…) не змінюються: на них посилаються питання. */
window.COURSE = window.COURSE || { topics: [], questions: {}, theory: {} };

COURSE.theory["greetings"] = {
  topic: "greetings",
  title: "Привітання і знайомство",
  sections: [
    {
      id: "s1",
      title: "Вітаємося протягом дня",
      blocks: [
        { type: "p", text: "Найпростіше привітання — **¡Hola!** («привіт», «добрий день»). Воно доречне завжди: з друзями, у магазині, з незнайомими людьми. Крім нього, є привітання за порою доби:" },
        { type: "table", head: ["Вираз", "Коли", "Переклад"], rows: [
          ["Buenos días", "зранку і до обіду", "доброго ранку, добрий день"],
          ["Buenas tardes", "після обіду і приблизно до 20–21 години", "добрий день, добрий вечір"],
          ["Buenas noches", "пізно ввечері та вночі", "добрий вечір, на добраніч"]
        ] },
        { type: "remember", text: "В Іспанії обідають о 14–15:00, а вечеряють близько 21:00, тому **buenos días** кажуть до обіду, а **buenas tardes** — аж до вечері. **Buenas noches** — це і «добрий вечір» при зустрічі, і «на добраніч» при прощанні." },
        { type: "p", text: "Зверніть увагу: **buenos** días, але **buenas** tardes і **buenas** noches. Día — чоловічого роду, а tarde і noche — жіночого." },
        { type: "examples", items: [
          { es: "¡Hola! ¿Qué tal?", ua: "Привіт! Як справи?" },
          { es: "Buenos días, señora.", ua: "Доброго ранку, пані." },
          { es: "Buenas tardes a todos.", ua: "Добрий день усім." },
          { es: "Buenas noches, hasta mañana.", ua: "На добраніч, до завтра." }
        ] },
        { type: "p", text: "У розмові часто кажуть коротко **¡Buenas!** — так можна привітатися будь-коли." }
      ]
    },
    {
      id: "s2",
      title: "Як справи?",
      blocks: [
        { type: "p", text: "Після привітання зазвичай питають, як справи: **¿Qué tal?** («як справи?», «як ти?») або **¿Cómo estás?** («як ти?»). Ввічливо, на «Ви»: **¿Cómo está usted?**" },
        { type: "table", head: ["Відповідь", "Переклад"], rows: [
          ["Muy bien.", "Дуже добре."],
          ["Bien, gracias.", "Добре, дякую."],
          ["Regular.", "Так собі."],
          ["Mal.", "Погано."]
        ] },
        { type: "p", text: "Щоб запитати навзаєм, додайте **¿Y tú?** («А ти?») або ввічливо **¿Y usted?** («А Ви?»)." },
        { type: "examples", items: [
          { es: "—¿Qué tal? —Bien, gracias. ¿Y tú?", ua: "— Як справи? — Добре, дякую. А ти?" },
          { es: "—¿Cómo está usted? —Muy bien, gracias. ¿Y usted?", ua: "— Як Ви? — Дуже добре, дякую. А Ви?" }
        ] }
      ]
    },
    {
      id: "s3",
      title: "Як тебе звати?",
      blocks: [
        { type: "p", text: "Ім’я питають так: **¿Cómo te llamas?** — дослівно «як ти себе називаєш?». Відповідають **Me llamo…** («мене звати…») або коротко **Soy…** («я …»)." },
        { type: "table", head: ["Іспанською", "Переклад"], rows: [
          ["¿Cómo te llamas?", "Як тебе звати?"],
          ["Me llamo Olena.", "Мене звати Олена."],
          ["Soy Olena.", "Я Олена."],
          ["Mi nombre es Olena.", "Моє ім’я Олена."],
          ["¿Cómo se llama usted?", "Як Вас звати?"],
          ["Se llama Pablo.", "Його звати Пабло."]
        ] },
        { type: "remember", text: "**Me llamo** уже означає «мене звати», тож **es** до нього не додають: Me llamo Ana." },
        { type: "examples", items: [
          { es: "—¿Cómo te llamas? —Me llamo Ana.", ua: "— Як тебе звати? — Мене звати Ана." },
          { es: "—¿Cómo se llama usted? —Me llamo Pedro García.", ua: "— Як Вас звати? — Мене звати Педро Гарсія." }
        ] }
      ]
    },
    {
      id: "s4",
      title: "Приємно познайомитися",
      blocks: [
        { type: "p", text: "Коли вас із кимось знайомлять, чоловік каже **Encantado**, жінка — **Encantada** («дуже приємно»). Нейтральний варіант для всіх — **Mucho gusto**. Відповідь — **Igualmente** («навзаєм»)." },
        { type: "remember", text: "**Encantado / encantada** узгоджуємо з тим, **хто говорить**, а не з тим, з ким знайомимося." },
        { type: "p", text: "Щоб когось представити, кажуть **Este es…** про чоловіка і **Esta es…** про жінку: «Це …»." },
        { type: "examples", items: [
          { es: "Este es Pablo, mi amigo.", ua: "Це Пабло, мій друг." },
          { es: "Esta es Marta.", ua: "Це Марта." },
          { es: "—Encantada. —Igualmente.", ua: "— Дуже приємно. — Навзаєм." }
        ] }
      ]
    },
    {
      id: "s5",
      title: "Звідки ти?",
      blocks: [
        { type: "p", text: "Про походження питають **¿De dónde eres?** («Звідки ти?»), ввічливо — **¿De dónde es usted?** Відповідь: **Soy de** + країна чи місто." },
        { type: "table", head: ["Країна", "Він", "Вона"], rows: [
          ["Ucrania", "ucraniano", "ucraniana"],
          ["España", "español", "española"],
          ["Polonia", "polaco", "polaca"],
          ["Alemania", "alemán", "alemana"]
        ] },
        { type: "examples", items: [
          { es: "Soy de Ucrania. Soy ucraniana.", ua: "Я з України. Я українка." },
          { es: "Pablo es de Sevilla.", ua: "Пабло із Севільї." }
        ] },
        { type: "remember", text: "Українське «з» у фразі «я з України» — це **de**: soy de Ucrania. Не плутайте з **con** («разом із»): con Ana — «з Аною»." },
        { type: "p", text: "Національності в іспанській пишуть з малої літери: ucraniano, español. Країни й міста — з великої: Ucrania, Madrid." }
      ]
    },
    {
      id: "s6",
      title: "Tú, usted, vosotros",
      blocks: [
        { type: "p", text: "В іспанській є кілька способів сказати «ти» і «ви»:" },
        { type: "table", head: ["Кому", "Як", "Приклад"], rows: [
          ["одній людині, неформально", "tú", "¿Cómo estás?"],
          ["одній людині, ввічливо", "usted", "¿Cómo está usted?"],
          ["кільком, неформально", "vosotros, vosotras", "¿Cómo estáis?"],
          ["кільком, ввічливо", "ustedes", "¿Cómo están ustedes?"]
        ] },
        { type: "p", text: "В Іспанії на «ти» говорять дуже часто: з друзями, колегами, ровесниками, дітьми. **Usted** уживають із літніми людьми, з незнайомими старшими людьми, в офіційних ситуаціях. На Канарах і в західній Андалусії замість vosotros кажуть ustedes." },
        { type: "remember", text: "З **usted** дієслово стоїть у тій самій формі, що й з «він / вона»: ¿Cómo **está** usted? ¿De dónde **es** usted?" }
      ]
    },
    {
      id: "s7",
      title: "Прощання і ввічливі слова",
      blocks: [
        { type: "table", head: ["Іспанською", "Переклад"], rows: [
          ["Adiós.", "До побачення, бувай."],
          ["Hasta luego.", "До зустрічі, бувай."],
          ["Hasta mañana.", "До завтра."],
          ["Hasta pronto.", "До швидкої зустрічі."],
          ["Gracias. / Muchas gracias.", "Дякую. / Щиро дякую."],
          ["De nada.", "Нема за що."],
          ["Por favor.", "Будь ласка (у проханні)."],
          ["Perdón.", "Вибачте, перепрошую."],
          ["Perdone. / Disculpe.", "Вибачте (щоб звернутися на «Ви»)."],
          ["Perdona. / Disculpa.", "Вибач (щоб звернутися на «ти»)."],
          ["Lo siento.", "Мені шкода, вибачте."]
        ] },
        { type: "p", text: "**Hasta luego** — найпоширеніше прощання в Іспанії. Його кажуть навіть продавцеві в магазині, якого, можливо, більше ніколи не побачать." },
        { type: "remember", text: "Українське «будь ласка» має два значення. У проханні — **por favor**: Un café, por favor. У відповідь на «дякую» — **de nada**." },
        { type: "p", text: "Щоб привернути увагу незнайомої людини, кажуть **Perdone** або **Disculpe** (на «Ви»), **Perdona** або **Disculpa** (на «ти»). **Lo siento** — це «мені шкода»: так вибачаються або співчувають, але не звертаються до когось." }
      ]
    },
    {
      id: "s8",
      title: "Пишемо правильно і типові помилки",
      blocks: [
        { type: "p", text: "Питальні та окличні речення в іспанській мають знак і на початку — перевернутий: **¿…?** і **¡…!**" },
        { type: "examples", items: [
          { es: "¿Cómo estás?", ua: "Як ти?" },
          { es: "¡Hola!", ua: "Привіт!" },
          { es: "¡Muchas gracias!", ua: "Щиро дякую!" }
        ] },
        { type: "remember", text: "Питальні слова пишуть із наголосом: ¿**Qué** tal?, ¿**Cómo** estás?, ¿De **dónde** eres?" },
        { type: "mistakes", items: [
          { wrong: "Buenos tardes.", right: "Buenas tardes.", note: "tarde — жіночого роду" },
          { wrong: "Me llamo es Ana.", right: "Me llamo Ana.", note: "me llamo вже означає «мене звати»" },
          { wrong: "— Gracias. — Por favor.", right: "— Gracias. — De nada.", note: "у відповідь на «дякую» кажуть de nada" },
          { wrong: "Encantado (каже жінка)", right: "Encantada", note: "узгоджуємо з тим, хто говорить" },
          { wrong: "Soy con Ucrania.", right: "Soy de Ucrania.", note: "походження — de" },
          { wrong: "Cómo estás?", right: "¿Cómo estás?", note: "знак ¿ на початку обов’язковий" },
          { wrong: "Lo siento, ¿dónde está el metro?", right: "Perdone, ¿dónde está el metro?", note: "до незнайомця звертаються perdone або disculpe" }
        ] }
      ]
    }
  ]
};
