/* «Нове життя в Іспанії» — інтерактивна історія від прильоту (A1) до своєї людини в Севільї (C2).
   Кожна сцена — діалог: співрозмовник каже репліку, ви обираєте відповідь.
   g: ok — природно і правильно; meh — зрозуміло, але можна краще; wrong — так не скажуть (можна спробувати ще раз).
   why — пояснення, чому саме так (граматика, ввічливість, культура). r — відповідь співрозмовника (необов’язково).
   За кожну сцену — документ у «Папку» (паспортний штамп, ключі, контракт…).
   id сцен не змінюються: за ними зберігаються зірки. */
window.COURSE = window.COURSE || { topics: [], questions: {}, theory: {} };

COURSE.storyChapters = [
  { id: "a1", cefr: "A1", title: "Прибуття", sub: "Перші години в новій країні" },
  { id: "a2", cefr: "A2", title: "Облаштування", sub: "Документи, лікар, банк" },
  { id: "b1", cefr: "B1", title: "Робота і побут", sub: "Співбесіда і перша скарга" },
  { id: "b2", cefr: "B2", title: "Своя людина", sub: "Друзі, вечері, переговори" },
  { id: "c1", cefr: "C1", title: "Професіонал", sub: "Ділова іспанська" },
  { id: "c2", cefr: "C2", title: "Як іспанець", sub: "Ідіоми, гумор, приказки" }
];

COURSE.story = [
  // ================= A1 · Прибуття =================
  {
    id: "a1-passport", chapter: "a1", title: "Паспортний контроль", place: "Аеропорт Мадрид-Барахас", emoji: "🛂",
    npc: { name: "Agente", emoji: "👮" },
    goal: "Пройти паспортний контроль",
    doc: { es: "Sello de entrada", ua: "Штамп про в’їзд", color: "#1D62F0", icon: "🛂" },
    intro: "Ви щойно прилетіли до Мадрида. Попереду — паспортний контроль. Прикордонник дивиться на вас із-за скла.",
    steps: [
      { npc: "Buenos días. Su pasaporte, por favor.", ua: "Добрий день. Ваш паспорт, будь ласка.",
        options: [
          { es: "Buenos días. Aquí tiene.", ua: "Добрий день. Ось, будь ласка.", g: "ok", why: "Aquí tiene — ввічливе «ось, прошу», коли щось подаєте. І привітатися у відповідь — обов’язково." },
          { es: "Toma.", ua: "На, тримай.", g: "meh", why: "Toma — звертання на «ти», так кажуть другові. З прикордонником — на «Ви»: Aquí tiene." },
          { es: "Gracias, igualmente.", ua: "Дякую, навзаєм.", g: "wrong", why: "Igualmente — «навзаєм», відповідь на побажання. А тут у вас просять паспорт." }
        ] },
      { npc: "¿De dónde viene?", ua: "Звідки Ви прилетіли?",
        options: [
          { es: "Vengo de Varsovia.", ua: "Я прилетів(-ла) з Варшави.", g: "ok", why: "Venir de — «прибувати звідкись»: vengo de Varsovia. Агент питає про рейс, а не про громадянство." },
          { es: "Soy de Ucrania.", ua: "Я з України.", g: "meh", why: "Граматично правильно, але це відповідь на «¿De dónde es?» — звідки Ви родом. А питали, звідки ви прилетіли: Vengo de…", r: "Ya, ¿pero de dónde viene el vuelo? — Ага, а рейс звідки?" },
          { es: "Voy a Varsovia.", ua: "Я їду до Варшави.", g: "wrong", why: "Voy a — «я їду до», протилежний напрямок. Звідки прилетіли — vengo de…" }
        ] },
      { npc: "¿Cuál es el motivo de su viaje?", ua: "Яка мета Вашої поїздки?",
        options: [
          { es: "Vengo a vivir y a trabajar aquí.", ua: "Я приїхав(-ла) жити й працювати тут.", g: "ok", why: "Venir a + інфінітив — «приїхати, щоб…». Чітка відповідь на питання про мету." },
          { es: "Trabajo.", ua: "Працюю.", g: "meh", why: "Зрозуміло, але уривчасто. Повне речення звучить упевненіше й ввічливіше: Vengo a trabajar." },
          { es: "Muy bien, gracias.", ua: "Дуже добре, дякую.", g: "wrong", why: "Це відповідь на «¿Qué tal?» (як справи), а не на питання про мету поїздки." }
        ] },
      { npc: "¿Y cuánto tiempo va a quedarse en España?", ua: "І скільки часу Ви пробудете в Іспанії?",
        options: [
          { es: "Un año, como mínimo.", ua: "Щонайменше рік.", g: "ok", why: "Como mínimo — «щонайменше». Коротка відповідь тут цілком природна." },
          { es: "Mucho tiempo.", ua: "Довго.", g: "meh", why: "Занадто розмито — агентові потрібен термін. Скажіть конкретно: Un año, como mínimo." },
          { es: "Tengo un año.", ua: "Мені один рік.", g: "wrong", why: "Tengo un año — «мені один рік» (вік) 🙂 Тривалість: un año або voy a quedarme un año." }
        ] },
      { npc: "Muy bien. Bienvenido a España.", ua: "Добре. Ласкаво просимо до Іспанії.",
        options: [
          { es: "¡Muchas gracias! Que tenga un buen día.", ua: "Щиро дякую! Гарного Вам дня.", g: "ok", why: "Que tenga un buen día — ввічливе побажання на «Ви» (tenga — subjuntivo від tener). Чудове завершення розмови." },
          { es: "Vale.", ua: "Окей.", g: "meh", why: "Vale — розмовне «гаразд». Не помилка, але на кордоні краще подякувати: ¡Muchas gracias!" },
          { es: "De nada.", ua: "Нема за що.", g: "wrong", why: "De nada — відповідь на «дякую». Вам ніхто не дякував — вас вітають." }
        ] }
    ],
    outro: "Штамп поставлено — ви офіційно в Іспанії. ¡Bienvenido!",
    phrases: [["Aquí tiene.", "Ось, прошу (подаючи щось)."], ["Vengo de Varsovia.", "Я прилетів(-ла) з Варшави."], ["Vengo a trabajar.", "Я приїхав(-ла) працювати."], ["Como mínimo.", "Щонайменше."], ["Que tenga un buen día.", "Гарного Вам дня."]]
  },
  {
    id: "a1-cafe", chapter: "a1", title: "Перша кава", place: "Бар на Гран-Віа, Мадрид", emoji: "☕",
    npc: { name: "Camarero", emoji: "🧑‍🍳" },
    goal: "Замовити сніданок і заплатити",
    doc: { es: "Ticket del café", ua: "Чек із першої кави", color: "#8B5A2B", icon: "☕" },
    intro: "Ранок на Гран-Віа. Ви заходите в маленький бар — час для першого іспанського сніданку.",
    steps: [
      { npc: "¡Buenos días! ¿Qué te pongo?", ua: "Доброго ранку! Що тобі подати?",
        options: [
          { es: "Un café con leche, por favor.", ua: "Каву з молоком, будь ласка.", g: "ok", why: "Класичне замовлення. В іспанському барі кажуть просто un café con leche, por favor." },
          { es: "Quiero un café.", ua: "Я хочу каву.", g: "meh", why: "Зрозуміло, але «quiero» без por favor звучить різкувато. Краще: Un café con leche, por favor або ¿Me pones un café?" },
          { es: "Me pongo un café.", ua: "Я вдягаю каву.", g: "wrong", why: "Ponerse — «вдягати на себе» 🙂 «¿Qué te pongo?» означає «що тобі подати». Відповідаємо просто: Un café, por favor." }
        ] },
      { npc: "¿Algo para comer?", ua: "Щось поїсти?",
        options: [
          { es: "Sí, una tostada con tomate.", ua: "Так, тост із томатом.", g: "ok", why: "Tostada con tomate — типовий іспанський сніданок: підсмажений хліб із тертим помідором і оливковою олією." },
          { es: "Sí, un tomate.", ua: "Так, помідор.", g: "meh", why: "Ви замовили просто помідор 🙂 Мабуть, хотіли тост із томатом: una tostada con tomate.", r: "¿Un tomate… solo? ¿O una tostada con tomate? — Просто помідор? Чи тост із томатом?" },
          { es: "Sí, soy hambre.", ua: "Так, я — голод.", g: "wrong", why: "Голод в іспанській «мають»: tengo hambre. А замовити можна так: una tostada con tomate." }
        ] },
      { npc: "¿Para tomar aquí o para llevar?", ua: "Тут чи з собою?",
        options: [
          { es: "Para tomar aquí.", ua: "Тут.", g: "ok", why: "Para tomar aquí — «щоб випити й поїсти тут». Para llevar — «з собою»." },
          { es: "Aquí, por favor.", ua: "Тут, будь ласка.", g: "ok", why: "Коротко й природно — так відповідають більшість іспанців." },
          { es: "Para llevarme a mí.", ua: "Щоб забрати мене.", g: "wrong", why: "Вийшло «щоб забрати мене» 🙂 З собою — просто para llevar." }
        ] },
      { npc: "Son tres euros con cincuenta.", ua: "З тебе три євро п’ятдесят.",
        options: [
          { es: "¿Puedo pagar con tarjeta?", ua: "Можна заплатити карткою?", g: "ok", why: "Pagar con tarjeta — «платити карткою». Poder + інфінітив — найпростіший спосіб попросити дозволу.", r: "Claro, acerca la tarjeta. — Звісно, прикладай картку." },
          { es: "¿Tarjeta?", ua: "Картка?", g: "meh", why: "Зрозуміють, але це одне слово-питання. Повніше й ввічливіше: ¿Puedo pagar con tarjeta?", r: "Sí, sí, con tarjeta sin problema. — Так, карткою без проблем." },
          { es: "¿Puedo pagar en tarjeta?", ua: "—", g: "wrong", why: "Прийменник не той: con tarjeta (карткою), en efectivo (готівкою)." }
        ] },
      { npc: "¡Aquí tienes! ¡Que aproveche!", ua: "Ось, тримай! Смачного!",
        options: [
          { es: "¡Gracias! Muy amable.", ua: "Дякую! Дуже люб’язно.", g: "ok", why: "Muy amable — «дуже люб’язно з вашого боку». Природна подяка." },
          { es: "¡Igualmente!", ua: "Навзаєм!", g: "meh", why: "Igualmente — коли вам щось бажають, а ви бажаєте того ж. Але офіціант не снідає з вами 🙂 Краще: ¡Gracias!" },
          { es: "De nada.", ua: "Нема за що.", g: "wrong", why: "De nada — відповідь на подяку, а вам побажали смачного. Скажіть ¡Gracias!" }
        ] }
    ],
    outro: "Ваша перша кава в Іспанії. Café con leche і tostada — смак нового життя.",
    phrases: [["¿Qué te pongo?", "Що тобі подати? (питає офіціант)"], ["Un café con leche, por favor.", "Каву з молоком, будь ласка."], ["Para tomar aquí / para llevar.", "Тут / з собою."], ["¿Puedo pagar con tarjeta?", "Можна оплатити карткою?"], ["¡Que aproveche!", "Смачного!"]]
  },
  {
    id: "a1-piso", chapter: "a1", title: "Нові сусіди", place: "Квартира в Лавапʼєсі, Мадрид", emoji: "🏠",
    npc: { name: "Lucía", emoji: "👩" },
    goal: "Познайомитися й отримати ключі",
    doc: { es: "Llaves del piso", ua: "Ключі від квартири", color: "#FF5E3A", icon: "🔑" },
    intro: "Ви знайшли кімнату в спільній квартирі в районі Лавапʼєс. Двері відчиняє ваша нова сусідка.",
    steps: [
      { npc: "¡Hola! ¿Eres tú quien viene a vivir aquí? Yo soy Lucía.", ua: "Привіт! Це ти будеш тут жити? Я — Лусія.",
        options: [
          { es: "¡Hola, Lucía! Mucho gusto.", ua: "Привіт, Лусіє! Дуже приємно.", g: "ok", why: "Mucho gusto — «дуже приємно», підходить усім. Encantado кажуть чоловіки, encantada — жінки." },
          { es: "Buenos días. Mucho gusto, señora.", ua: "Добрий день. Дуже приємно, пані.", g: "meh", why: "Señora звучить надто офіційно для молодої сусідки: серед молоді в Іспанії одразу переходять на «ти».", r: "¿Señora? ¡Jaja, que tengo veintiséis años! Llámame Lucía. — Пані? Ха-ха, мені двадцять шість! Клич мене Лусія." },
          { es: "Hola. Soy encantado.", ua: "—", g: "wrong", why: "Encantado/encantada вживають без ser: просто «¡Encantado!». А найпростіше — Mucho gusto." }
        ] },
      { npc: "¿Y de dónde eres?", ua: "А звідки ти?",
        options: [
          { es: "Soy de Ucrania, de Járkov.", ua: "Я з України, з Харкова.", g: "ok", why: "Ser de — походження. Іспанською Харків — Járkov, Київ — Kiev або Kyiv, Львів — Leópolis або Lviv.", r: "¡Qué guay! Tengo una amiga de Kiev. — Як класно! У мене є подруга з Києва." },
          { es: "Ucrania.", ua: "Україна.", g: "meh", why: "Відповідь одним словом зрозуміла, але повне речення звучить дружніше: Soy de Ucrania." },
          { es: "Estoy de Ucrania.", ua: "—", g: "wrong", why: "Походження — тільки ser: soy de Ucrania. Estar — для стану й розташування." }
        ] },
      { npc: "¿Qué te parece el barrio?", ua: "Як тобі район?",
        options: [
          { es: "¡Me encanta! Es muy bonito.", ua: "Дуже подобається! Він дуже гарний.", g: "ok", why: "Me encanta — «мені дуже подобається». Es bonito — ser, бо це постійна риса району." },
          { es: "Está bonito.", ua: "Він (зараз) гарний.", g: "meh", why: "Estar bonito — «гарно виглядає зараз» (наприклад, прикрашений до свята). Про район загалом — ser: es muy bonito." },
          { es: "Soy muy bonito.", ua: "Я дуже гарний.", g: "wrong", why: "Soy — «я є». Ви похвалили себе, а не район 🙂 Про район — es bonito." }
        ] },
      { npc: "¿Y qué te gusta hacer en tu tiempo libre?", ua: "А що ти любиш робити у вільний час?",
        options: [
          { es: "Me gusta cocinar y pasear.", ua: "Я люблю готувати й гуляти.", g: "ok", why: "Me gusta + інфінітив: me gusta cocinar. Gusta — в однині, бо подобається дія.", r: "¡Pues este sábado cocinamos juntos! — То в суботу готуємо разом!" },
          { es: "Me gustan cocinar y pasear.", ua: "—", g: "meh", why: "Зрозуміло, але перед інфінітивами gustar лишається в однині: me gusta cocinar y pasear." },
          { es: "Me gusto cocinar.", ua: "—", g: "wrong", why: "Me gusto — «я сам собі подобаюся» 🙂 Правильно: me gusta cocinar." }
        ] },
      { npc: "¡Genial! Toma, estas son tus llaves. ¡Bienvenido a casa!", ua: "Чудово! Тримай, це твої ключі. Ласкаво просимо додому!",
        options: [
          { es: "¡Muchas gracias, Lucía! ¿Tomamos algo luego?", ua: "Щиро дякую, Лусіє! Вип’ємо чогось пізніше?", g: "ok", why: "Tomar algo — «випити чогось» (кави, пива). Подякувати, назвати на ім’я й запросити — найкращий старт дружби." },
          { es: "Gracias.", ua: "Дякую.", g: "meh", why: "Звучить сухувато. Додайте ім’я або щось тепле: ¡Muchas gracias, Lucía!" },
          { es: "¡Gracias por las llaves de tú!", ua: "—", g: "wrong", why: "Після прийменника — ti, а «твої ключі» — tus llaves. Просто: ¡Muchas gracias!" }
        ] }
    ],
    outro: "Ключі у вас! У Лавапʼєсі пахне кавою і спеціями — це тепер ваш район.",
    phrases: [["Mucho gusto.", "Дуже приємно (знайомитися)."], ["Soy de Ucrania.", "Я з України."], ["¡Me encanta!", "Мені дуже подобається!"], ["Me gusta cocinar.", "Я люблю готувати."], ["¿Tomamos algo?", "Вип’ємо чогось?"]]
  },

  // ================= A2 · Облаштування =================
  {
    id: "a2-padron", chapter: "a2", title: "Прописка", place: "Ayuntamiento de Madrid", emoji: "🏛️",
    npc: { name: "Funcionaria", emoji: "👩‍💼" },
    goal: "Отримати довідку про реєстрацію (padrón)",
    doc: { es: "Volante de empadronamiento", ua: "Довідка про реєстрацію", color: "#7B4BC4", icon: "🏛️" },
    intro: "Щоб відкрити рахунок і записатися до лікаря, потрібен «падрон» — реєстрація за адресою. Ви в мерії.",
    steps: [
      { npc: "Buenos días. ¿Tiene cita previa?", ua: "Добрий день. Ви записані заздалегідь?",
        options: [
          { es: "Sí, tengo cita a las diez.", ua: "Так, я записаний(-а) на десяту.", g: "ok", why: "Cita previa — попередній запис: без нього в іспанських установах майже нікуди. A las diez — «о десятій»." },
          { es: "Sí, tengo una cita con usted.", ua: "Так, у мене з Вами побачення.", g: "meh", why: "Cita — і «запис», і «побачення» 🙂 Фраза звучить двозначно. Скажіть: tengo cita a las diez.", r: "¿Conmigo? Jaja… Será con el padrón. — Зі мною? Ха-ха… Мабуть, із падроном." },
          { es: "Sí, tengo cita hace las diez.", ua: "—", g: "wrong", why: "Hace — «тому» (hace dos días — два дні тому). Час події — a las diez." }
        ] },
      { npc: "Muy bien. ¿Me deja su pasaporte y el contrato de alquiler?", ua: "Добре. Дасте мені Ваш паспорт і договір оренди?",
        options: [
          { es: "Claro, aquí los tiene.", ua: "Звісно, ось вони.", g: "ok", why: "Aquí los tiene — «ось вони»: los, бо pasaporte і contrato чоловічого роду. Дуже природно." },
          { es: "Sí, le dejo.", ua: "Так, я Вас залишаю.", g: "meh", why: "Без того, що саме ви даєте, «le dejo» звучить як «я Вас покидаю». Скажіть: Aquí los tiene або se los dejo." },
          { es: "No, me deja usted.", ua: "Ні, це Ви мені дасте.", g: "wrong", why: "«¿Me deja…?» — ввічливе «дасте мені?». Тут треба подати документи: aquí los tiene." }
        ] },
      { npc: "¿Cuántas personas viven en la vivienda?", ua: "Скільки людей мешкає в житлі?",
        options: [
          { es: "Somos tres.", ua: "Нас троє.", g: "ok", why: "Somos tres — «нас троє». Іспанці рахують себе разом із ser: en mi familia somos cuatro." },
          { es: "Hay tres personas.", ua: "Є три людини.", g: "meh", why: "Граматично правильно, але звучить як перелік предметів. Про себе й співмешканців природніше: somos tres." },
          { es: "Tenemos tres.", ua: "Ми маємо трьох.", g: "wrong", why: "«У нас є троє» — дітей? котів? 🙂 Кількість мешканців: somos tres." }
        ] },
      { npc: "Perfecto. Firme aquí, por favor.", ua: "Чудово. Підпишіть тут, будь ласка.",
        options: [
          { es: "¿Aquí abajo?", ua: "Отут, унизу?", g: "ok", why: "Уточнити, де саме підписати, — завжди добра ідея. Abajo — «унизу».", r: "Sí, ahí mismo, donde pone «firma». — Так, саме там, де написано «підпис»." },
          { es: "Firmo.", ua: "Підписую.", g: "meh", why: "Зрозуміло, але сухо. Можна уточнити: ¿Aquí abajo? або ¿Dónde firmo?" },
          { es: "¿Firmar mí aquí?", ua: "—", g: "wrong", why: "Так іспанською не кажуть. Уточнення звучить так: ¿Dónde firmo? або ¿Aquí abajo?" }
        ] },
      { npc: "Ya está. Aquí tiene su volante de empadronamiento.", ua: "Готово. Ось Ваша довідка про реєстрацію.",
        options: [
          { es: "¡Perfecto! Muchas gracias por su ayuda.", ua: "Чудово! Щиро дякую за Вашу допомогу.", g: "ok", why: "Por su ayuda — «за Вашу допомогу»: su, бо звертаєтеся на «Ви»." },
          { es: "¡Gracias por tu ayuda!", ua: "Дякую за твою допомогу!", g: "meh", why: "Tu — на «ти». З держслужбовцем краще на «Ви»: gracias por su ayuda." },
          { es: "De nada.", ua: "Нема за що.", g: "wrong", why: "De nada відповідають на «дякую». Тут дякувати маєте ви 🙂" }
        ] }
    ],
    outro: "Volante de empadronamiento у вас! Тепер можна відкривати рахунок і оформлювати медичну картку.",
    phrases: [["Tengo cita a las diez.", "Я записаний(-а) на десяту."], ["Aquí los tiene.", "Ось вони (подаючи документи)."], ["Somos tres.", "Нас троє."], ["¿Dónde firmo?", "Де підписати?"], ["Gracias por su ayuda.", "Дякую за Вашу допомогу."]]
  },
  {
    id: "a2-medico", chapter: "a2", title: "У сімейної лікарки", place: "Centro de salud, Мадрид", emoji: "🩺",
    npc: { name: "Doctora Ruiz", emoji: "👩‍⚕️" },
    goal: "Пояснити симптоми й зрозуміти призначення",
    doc: { es: "Tarjeta sanitaria", ua: "Медична картка", color: "#1FA85A", icon: "🩺" },
    intro: "Кілька днів болить горло. Ви записалися до сімейної лікарки в центрі здоров’я.",
    steps: [
      { npc: "Buenas tardes. ¿Qué le pasa?", ua: "Добрий день. Що з Вами?",
        options: [
          { es: "Me duele la garganta.", ua: "У мене болить горло.", g: "ok", why: "Doler працює як gustar: me duele + однина (la garganta), me duelen + множина (los oídos)." },
          { es: "Tengo dolor en garganta.", ua: "—", g: "meh", why: "Зрозуміло, але правильно — tengo dolor de garganta. А найприродніше: me duele la garganta." },
          { es: "Yo duelo la garganta.", ua: "—", g: "wrong", why: "Doler не вживають як «я болю». Правильно: me duele la garganta — «мені болить горло»." }
        ] },
      { npc: "¿Desde cuándo?", ua: "Відколи?",
        options: [
          { es: "Desde hace dos días.", ua: "Уже два дні.", g: "ok", why: "Desde hace + період — «ось уже …»: desde hace dos días — «вже два дні (і досі)»." },
          { es: "Dos días.", ua: "Два дні.", g: "meh", why: "Лікарка зрозуміє, але повна відповідь точніша: desde hace dos días." },
          { es: "Hasta mañana.", ua: "До завтра.", g: "wrong", why: "Hasta mañana — «до завтра» (прощання). Про тривалість — desde hace dos días." }
        ] },
      { npc: "¿Tiene alergia a algún medicamento?", ua: "У Вас є алергія на якісь ліки?",
        options: [
          { es: "No, que yo sepa.", ua: "Ні, наскільки я знаю.", g: "ok", why: "Que yo sepa — «наскільки я знаю» (sepa — subjuntivo від saber). Корисна фраза, коли ви не впевнені на 100%." },
          { es: "No, nada.", ua: "Ні, нічого.", g: "ok", why: "Коротко і ясно. Подвійне заперечення no… nada в іспанській — норма." },
          { es: "Sí, tengo alergia de los médicos.", ua: "Так, у мене алергія на лікарів.", g: "wrong", why: "По-перше, алергія — tener alergia a (не de). По-друге, «на лікарів» — лікарка не оцінить 😄" }
        ] },
      { npc: "Le voy a recetar un antibiótico. Tómelo cada ocho horas.", ua: "Я випишу Вам антибіотик. Приймайте його кожні вісім годин.",
        options: [
          { es: "¿Antes o después de comer?", ua: "До чи після їжі?", g: "ok", why: "Чудове уточнення! Antes de / después de + інфінітив: antes de comer — до їжі." },
          { es: "Vale.", ua: "Гаразд.", g: "meh", why: "Можна, але з ліками краще уточнити: ¿Antes o después de comer?", r: "Después de comer, ¿eh? — Після їжі, гаразд?" },
          { es: "Vale, una pastilla cada ocho días.", ua: "Гаразд, одна пігулка кожні вісім днів.", g: "wrong", why: "Небезпечна помилка: cada ocho horas — кожні 8 годин, а не днів. Horas ≠ días." }
        ] },
      { npc: "Después de comer. Y beba mucha agua. ¡Que se mejore!", ua: "Після їжі. І пийте багато води. Одужуйте!",
        options: [
          { es: "¡Gracias, doctora! Hasta luego.", ua: "Дякую, лікарко! До побачення.", g: "ok", why: "Звертання doctora — ввічливо й природно. На «¡Que se mejore!» відповідаємо подякою." },
          { es: "¡Igualmente!", ua: "Навзаєм!", g: "meh", why: "Igualmente — «навзаєм». Але лікарка ж не хворіє 🙂 Просто подякуйте: ¡Gracias, doctora!" },
          { es: "¡Que me mejore!", ua: "—", g: "wrong", why: "Ви повторили побажання «про себе» — так не кажуть. Відповідь — ¡Gracias!" }
        ] }
    ],
    outro: "Tarjeta sanitaria і рецепт у вас. ¡Que se mejore! — і все буде добре.",
    phrases: [["Me duele la garganta.", "У мене болить горло."], ["Desde hace dos días.", "Уже два дні."], ["Que yo sepa.", "Наскільки я знаю."], ["¿Antes o después de comer?", "До чи після їжі?"], ["¡Que se mejore!", "Одужуйте!"]]
  },
  {
    id: "a2-banco", chapter: "a2", title: "Рахунок у банку", place: "Відділення банку, Мадрид", emoji: "🏦",
    npc: { name: "Sr. Gómez", emoji: "👨‍💼" },
    goal: "Відкрити поточний рахунок",
    doc: { es: "Tarjeta de débito", ua: "Дебетова картка", color: "#1C1C1E", icon: "💳" },
    intro: "З падроном на руках ви йдете в банк: потрібен іспанський рахунок для зарплати й оренди.",
    steps: [
      { npc: "Buenos días, ¿en qué puedo ayudarle?", ua: "Добрий день, чим можу допомогти?",
        options: [
          { es: "Quería abrir una cuenta.", ua: "Я хотів(-ла) би відкрити рахунок.", g: "ok", why: "Quería (imperfecto) — ввічливе «я хотів би». Звучить м’якше, ніж quiero." },
          { es: "Quiero abrir una cuenta.", ua: "Я хочу відкрити рахунок.", g: "meh", why: "Правильно, але quiero звучить прямолінійно. Ввічливіше: Quería abrir una cuenta." },
          { es: "La cuenta, por favor.", ua: "Рахунок, будь ласка.", g: "wrong", why: "Так просять рахунок у ресторані 🙂 У банку: Quería abrir una cuenta." }
        ] },
      { npc: "¿Es usted residente en España?", ua: "Ви резидент Іспанії?",
        options: [
          { es: "Sí, soy residente. Aquí tiene mi NIE.", ua: "Так, я резидент. Ось мій NIE.", g: "ok", why: "Soy residente — ser, бо це статус. NIE — ідентифікаційний номер іноземця в Іспанії." },
          { es: "Sí.", ua: "Так.", g: "meh", why: "Правильно, але банк однаково попросить документ. Додайте: Aquí tiene mi NIE.", r: "¿Me enseña su NIE, por favor? — Покажете Ваш NIE, будь ласка?" },
          { es: "Sí, estoy residente.", ua: "—", g: "wrong", why: "Статус — з ser: soy residente. Estar — для тимчасових станів і місця." }
        ] },
      { npc: "¿Qué tipo de cuenta busca?", ua: "Який тип рахунку Ви шукаєте?",
        options: [
          { es: "Una cuenta corriente, sin comisiones.", ua: "Поточний рахунок, без комісій.", g: "ok", why: "Cuenta corriente — поточний рахунок; sin comisiones — без комісій. Саме так говорять у банку." },
          { es: "Una cuenta normal.", ua: "Звичайний рахунок.", g: "meh", why: "Зрозуміють, але краще назвати тип: cuenta corriente (поточний) або cuenta de ahorro (ощадний)." },
          { es: "Una cuenta corrida.", ua: "—", g: "wrong", why: "Corrida — це «корида» або «пробіжка» 🙂 Поточний рахунок — cuenta corriente." }
        ] },
      { npc: "Le ofrecemos esta: sin comisiones si domicilia la nómina.", ua: "Пропонуємо цей: без комісій, якщо зарплата надходитиме сюди.",
        options: [
          { es: "Me parece bien.", ua: "Мене влаштовує.", g: "ok", why: "Me parece bien — «мені підходить, я згоден». Parecer, як і gustar, вживається з me." },
          { es: "Bien.", ua: "Добре.", g: "meh", why: "Можна, але повна фраза ввічливіша: Me parece bien." },
          { es: "Me parezco bien.", ua: "—", g: "wrong", why: "Parecerse — «бути схожим»: me parezco a mi padre. «Мене влаштовує» — me parece bien." }
        ] },
      { npc: "Perfecto. Le enviaremos la tarjeta a casa. ¡Que tenga un buen día!", ua: "Чудово. Надішлемо картку Вам додому. Гарного дня!",
        options: [
          { es: "Igualmente, muchas gracias.", ua: "І Вам, щиро дякую.", g: "ok", why: "Тепер igualmente — саме те: вам побажали гарного дня, і ви бажаєте того ж." },
          { es: "Gracias.", ua: "Дякую.", g: "meh", why: "Добре, але можна побажати навзаєм: Igualmente, muchas gracias." },
          { es: "De nada, igualmente usted.", ua: "—", g: "wrong", why: "De nada — відповідь на «дякую», а вам побажали гарного дня. Досить: Igualmente, gracias." }
        ] }
    ],
    outro: "Рахунок відкрито, картка вже в дорозі. Тепер зарплата приходитиме сюди.",
    phrases: [["Quería abrir una cuenta.", "Я хотів(-ла) би відкрити рахунок."], ["Soy residente.", "Я резидент."], ["Una cuenta corriente.", "Поточний рахунок."], ["Me parece bien.", "Мене влаштовує."], ["Igualmente.", "Навзаєм."]]
  },

  // ================= B1 · Робота і побут =================
  {
    id: "b1-entrevista", chapter: "b1", title: "Співбесіда", place: "Офіс стартапу, Мадрид", emoji: "💼",
    npc: { name: "Marta", emoji: "👩‍💻" },
    goal: "Справити враження і отримати роботу",
    doc: { es: "Contrato de trabajo", ua: "Трудовий контракт", color: "#007AFF", icon: "📄" },
    intro: "Вас запросили на співбесіду в мадридську компанію. Рекрутерка Марта усміхається й відкриває ваше резюме.",
    steps: [
      { npc: "Cuéntame un poco sobre tu experiencia.", ua: "Розкажи трохи про свій досвід.",
        options: [
          { es: "Llevo cinco años trabajando en marketing.", ua: "Я вже п’ять років працюю в маркетингу.", g: "ok", why: "Llevar + період + gerundio — «уже стільки часу роблю». Звучить досвідчено й природно." },
          { es: "Trabajo en marketing desde cinco años.", ua: "—", g: "meh", why: "Desde — з датою (desde 2019), а з періодом — desde hace: desde hace cinco años. Ще краще: llevo cinco años trabajando." },
          { es: "Estoy cinco años en marketing.", ua: "—", g: "wrong", why: "Estar так не вживають для тривалості. Скажіть: llevo cinco años trabajando en marketing." }
        ] },
      { npc: "¿Por qué te interesa este puesto?", ua: "Чому тебе цікавить ця посада?",
        options: [
          { es: "Porque me encantaría crecer en una empresa internacional.", ua: "Бо я б дуже хотів(-ла) розвиватися в міжнародній компанії.", g: "ok", why: "Me encantaría (condicional) — «я б дуже хотів». Crecer — «рости» професійно." },
          { es: "Porque necesito dinero.", ua: "Бо мені потрібні гроші.", g: "meh", why: "Чесно, але на співбесіді так не кажуть 🙂 Покажіть мотивацію: me encantaría crecer en…", r: "Bueno… como todos. ¿Y algo más? — Ну… як і всім. А ще щось?" },
          { es: "Porque estoy interesante.", ua: "Бо я цікавий(-а).", g: "wrong", why: "Interesante — «цікавий» (той, хто викликає інтерес). Про свою зацікавленість: estoy interesado/a або me interesa." }
        ] },
      { npc: "¿Cuál dirías que es tu mayor defecto?", ua: "Що, на твою думку, твій найбільший недолік?",
        options: [
          { es: "A veces soy demasiado perfeccionista.", ua: "Іноді я надто прагну досконалості.", g: "ok", why: "Класична дипломатична відповідь. Demasiado — «надто»; риса характеру — ser." },
          { es: "No tengo defectos.", ua: "У мене немає недоліків.", g: "meh", why: "Звучить самовпевнено — рекрутери таке не люблять. Назвіть «безпечний» недолік: a veces soy demasiado perfeccionista.", r: "¿Ninguno? Vaya… — Жодного? Ого…" },
          { es: "Estoy perfeccionista a veces.", ua: "—", g: "wrong", why: "Риса характеру — ser: soy perfeccionista. Estar — для тимчасового стану." }
        ] },
      { npc: "Si te contratamos, ¿cuándo podrías empezar?", ua: "Якщо ми тебе наймемо, коли ти зміг би почати?",
        options: [
          { es: "Podría empezar el lunes que viene.", ua: "Я міг(-ла) би почати наступного понеділка.", g: "ok", why: "Podría — condicional, відповідь у тій самій формі, що й питання. El lunes que viene — наступного понеділка." },
          { es: "Empezaré el lunes.", ua: "Я почну в понеділок.", g: "meh", why: "Futuro звучить так, ніби вас уже взяли 🙂 Обережніше — condicional: podría empezar el lunes." },
          { es: "Podría empezar el lunes pasado.", ua: "Я міг би почати минулого понеділка.", g: "wrong", why: "El lunes pasado — минулого понеділка. Майбутнє: el lunes que viene / el próximo lunes." }
        ] },
      { npc: "Muy bien. Te llamaremos esta semana.", ua: "Добре. Ми зателефонуємо тобі цього тижня.",
        options: [
          { es: "Perfecto. Muchas gracias por tu tiempo.", ua: "Чудово. Дуже дякую за твій час.", g: "ok", why: "Подяка за час — must have на співбесіді. Tu — бо розмова йшла на «ти»." },
          { es: "Vale, espero.", ua: "Гаразд, чекаю.", g: "meh", why: "Звучить сухувато. Краще подякувати: Muchas gracias por tu tiempo." },
          { es: "Te llamo yo esta semana.", ua: "Я тобі сам(а) подзвоню цього тижня.", g: "wrong", why: "Рекрутерка сказала, що подзвонить вона. Перебивати ініціативу не варто — просто подякуйте." }
        ] }
    ],
    outro: "За три дні дзвінок: «¡Enhorabuena, el puesto es tuyo!» Контракт підписано.",
    phrases: [["Llevo cinco años trabajando en…", "Я вже п’ять років працюю в…"], ["Me encantaría…", "Я б дуже хотів(-ла)…"], ["A veces soy demasiado perfeccionista.", "Іноді я надто прагну досконалості."], ["Podría empezar el lunes que viene.", "Я міг(-ла) би почати наступного понеділка."], ["Gracias por tu tiempo.", "Дякую за твій час."]]
  },
  {
    id: "b1-queja", chapter: "b1", title: "Скарга на рахунок за світло", place: "Телефонна підтримка", emoji: "⚡",
    npc: { name: "Carlos", emoji: "🎧" },
    goal: "Довести помилку в рахунку",
    doc: { es: "Factura corregida", ua: "Виправлений рахунок", color: "#E08600", icon: "⚡" },
    intro: "Прийшов рахунок за світло — удвічі більший, ніж зазвичай. Ви телефонуєте в службу підтримки.",
    steps: [
      { npc: "Atención al cliente, le atiende Carlos. ¿En qué puedo ayudarle?", ua: "Служба підтримки, Вас слухає Карлос. Чим можу допомогти?",
        options: [
          { es: "Hola, llamo porque hay un error en mi factura.", ua: "Добрий день, телефоную, бо в моєму рахунку помилка.", g: "ok", why: "Factura — рахунок за послуги (світло, інтернет). La cuenta — рахунок у кафе або банківський рахунок." },
          { es: "Mi factura está mal.", ua: "Мій рахунок неправильний.", g: "meh", why: "Зрозуміло, але різкувато. Краще пояснити: llamo porque hay un error en mi factura." },
          { es: "Hola, llamo para pagar más.", ua: "Добрий день, я телефоную, щоб заплатити більше.", g: "wrong", why: "Ви сказали, що хочете заплатити більше 🙂 Скарга: hay un error en mi factura." }
        ] },
      { npc: "Dígame su número de cliente, por favor.", ua: "Скажіть, будь ласка, Ваш номер клієнта.",
        options: [
          { es: "Un momento… Es el 4589-221.", ua: "Хвилинку… Це 4589-221.", g: "ok", why: "Un momento — «хвилинку». Номер називають з артиклем: es el 4589…" },
          { es: "No sé.", ua: "Не знаю.", g: "meh", why: "Номер є в самому рахунку, зазвичай угорі. Скажіть: Un momento, lo busco — «хвилинку, шукаю».", r: "Lo tiene arriba a la derecha en la factura. — Він угорі праворуч у рахунку." },
          { es: "Mi número es el 34 de la calle Mayor.", ua: "Мій номер — 34 на вулиці Майор.", g: "wrong", why: "Це номер будинку, а не номер клієнта 🙂" }
        ] },
      { npc: "Veo que este mes ha consumido el doble.", ua: "Бачу, що цього місяця Ви спожили вдвічі більше.",
        options: [
          { es: "Es imposible que haya gastado tanto.", ua: "Неможливо, щоб я витратив(-ла) стільки.", g: "ok", why: "Es imposible que + subjuntivo: haya gastado. Після оцінок (imposible, raro, normal que) — завжди subjuntivo." },
          { es: "Es imposible que he gastado tanto.", ua: "—", g: "meh", why: "Майже! Після «es imposible que» потрібен subjuntivo: haya gastado." },
          { es: "Sí, gasté el doble, perdone.", ua: "Так, я витратив(-ла) удвічі більше, вибачте.", g: "wrong", why: "Ви погодилися з помилкою в рахунку 🙂 Сперечайтеся ввічливо: Es imposible que haya gastado tanto." }
        ] },
      { npc: "Tiene razón, ha sido un error de lectura. Le enviaremos una factura corregida.", ua: "Ви маєте рацію, це помилка зчитування. Ми надішлемо Вам виправлений рахунок.",
        options: [
          { es: "Se lo agradezco mucho.", ua: "Я Вам дуже вдячний(-а).", g: "ok", why: "Se lo agradezco — «я Вам за це вдячний». Se — це le (Вам), що стоїть перед lo." },
          { es: "Pues devolvedme el dinero.", ua: "То поверніть мені гроші.", g: "meh", why: "Devolvedme — наказ до «ви» (кількох друзів). З оператором — на «Ви» і м’якше: ¿Me devolverán la diferencia?" },
          { es: "Le lo agradezco.", ua: "—", g: "wrong", why: "Двох займенників le lo не буває: le перетворюється на se → se lo agradezco." }
        ] },
      { npc: "¿Puedo ayudarle en algo más?", ua: "Можу ще чимось допомогти?",
        options: [
          { es: "No, eso es todo. Muchas gracias.", ua: "Ні, це все. Щиро дякую.", g: "ok", why: "Eso es todo — «це все». Стандартне завершення розмови." },
          { es: "No.", ua: "Ні.", g: "meh", why: "Коротко й сухо. Додайте: eso es todo, gracias." },
          { es: "Sí, todo es eso.", ua: "—", g: "wrong", why: "Порядок слів: eso es todo. А «Sí» означає, що вам потрібна ще допомога." }
        ] }
    ],
    outro: "За тиждень приходить виправлений рахунок — і повернення грошей. Ви перемогли бюрократію іспанською!",
    phrases: [["Hay un error en mi factura.", "У моєму рахунку помилка."], ["Un momento, lo busco.", "Хвилинку, шукаю."], ["Es imposible que…", "Неможливо, щоб… (+ subjuntivo)"], ["Se lo agradezco.", "Я Вам вдячний(-а)."], ["Eso es todo.", "Це все."]]
  },

  // ================= B2 · Своя людина =================
  {
    id: "b2-cena", chapter: "b2", title: "Вечеря з іспанцями", place: "Квартира Хаві, Маласанья", emoji: "🥘",
    npc: { name: "Javi", emoji: "🧔" },
    goal: "Стати своїм у компанії",
    doc: { es: "Invitación a la boda", ua: "Запрошення на весілля", color: "#E6335F", icon: "💌" },
    intro: "Колега Хаві запросив вас на вечерю до друзів. Пізно, гамірно, на столі — хамон і тортилья.",
    steps: [
      { npc: "¿Qué tal por Madrid? ¿Ya te has hecho a la vida de aquí?", ua: "Як тобі Мадрид? Уже звик(ла) до тутешнього життя?",
        options: [
          { es: "Sí, ya me he acostumbrado, aunque todavía ceno demasiado pronto.", ua: "Так, уже звик(ла), хоча досі вечеряю надто рано.", g: "ok", why: "Acostumbrarse — звикати. А жарт про ранню вечерю влучний: іспанці вечеряють о 21–22.", r: "¡Jaja! ¿A las siete? ¡Eso es merendar! — Ха-ха! О сьомій? Це ж полуденок!" },
          { es: "Sí, ya estoy hecho a la vida.", ua: "—", g: "meh", why: "Hacerse a — «звикати», але «estoy hecho a la vida» звучить незграбно. Природно: ya me he acostumbrado." },
          { es: "Sí, me he hecho una tortilla.", ua: "Так, я приготував(-ла) собі тортилью.", g: "wrong", why: "Hacerse una tortilla — «приготувати собі тортилью» 🙂 Хаві питав, чи ви звикли: ya me he acostumbrado." }
        ] },
      { npc: "Oye, el sábado vamos a la sierra. ¿Te apuntas?", ua: "Слухай, у суботу ми їдемо в гори. Ти з нами?",
        options: [
          { es: "¡Me apunto! Siempre que no haga mucho frío.", ua: "Я з вами! Якщо тільки не буде дуже холодно.", g: "ok", why: "Apuntarse — «долучатися». Siempre que (умова) + subjuntivo: siempre que no haga frío." },
          { es: "Me apunto, siempre que no hace frío.", ua: "—", g: "meh", why: "Майже! Siempre que у значенні умови вимагає subjuntivo: no haga frío." },
          { es: "Me apunto en la lista de la sierra.", ua: "Я запишуся в список гір.", g: "wrong", why: "Apuntarse en una lista — записатися в список. А «¿Te apuntas?» — «ти з нами?». Відповідь: ¡Me apunto!" }
        ] },
      { npc: "¡Por cierto! Lucía y yo nos casamos en junio.", ua: "До речі! Ми з Лусією одружуємося в червні.",
        options: [
          { es: "¡Enhorabuena! ¡Qué ilusión!", ua: "Вітаю! Як чудово!", g: "ok", why: "Enhorabuena — вітання з подією чи досягненням. ¡Qué ilusión! — «як радісно» (ilusión — радісне очікування, а не «ілюзія»)." },
          { es: "¡Felicidades! ¡Buena suerte!", ua: "Вітаю! Удачі!", g: "meh", why: "Привітати — добре, але «buena suerte» перед весіллям звучить так, ніби вона знадобиться 😄 Краще: ¡Enhorabuena! ¡Qué ilusión!", r: "¿Suerte? ¡Jaja, no me asustes! — Удачі? Ха-ха, не лякай мене!" },
          { es: "¡Qué pena!", ua: "Як шкода!", g: "wrong", why: "¡Qué pena! — «як шкода!». Хаві точно образиться 😅 Скажіть: ¡Enhorabuena!" }
        ] },
      { npc: "¿Qué te parece la tortilla? La he hecho yo.", ua: "Як тобі тортилья? Я сам приготував.",
        options: [
          { es: "¡Está buenísima! Me tienes que pasar la receta.", ua: "Неймовірно смачна! Мусиш дати мені рецепт.", g: "ok", why: "Про смак конкретної страви — estar: está buenísima. Попросити рецепт — найкращий комплімент кухарю." },
          { es: "Es muy rica.", ua: "Вона дуже багата.", g: "meh", why: "Es rica звучить як загальна характеристика (la tortilla es rica en proteínas — багата на білки). Про смак: está riquísima / está buenísima." },
          { es: "¡Estás buenísimo!", ua: "Ти дуже сексуальний!", g: "wrong", why: "Обережно! «Estás buenísimo» — «ти дуже привабливий» 😳 Хвалимо тортилью: ¡Está buenísima!" }
        ] },
      { npc: "Es tarde… ¿Te llevo a casa?", ua: "Уже пізно… Відвезти тебе додому?",
        options: [
          { es: "No hace falta, cojo el metro. ¡Gracias por todo!", ua: "Не треба, я поїду на метро. Дякую за все!", g: "ok", why: "No hace falta — «не треба». Coger el metro — «сісти на метро» (в Іспанії coger — нейтральне слово)." },
          { es: "No, gracias.", ua: "Ні, дякую.", g: "meh", why: "Правильно, але можна тепліше: No hace falta, ¡gracias por todo!" },
          { es: "Sí, llévame a tu casa.", ua: "Так, відвези мене до себе додому.", g: "wrong", why: "«Відвези мене до себе» 😅 Хаві пропонував відвезти вас додому: a mi casa." }
        ] }
    ],
    outro: "За тиждень у поштовій скриньці — запрошення на весілля Хаві й Лусії. Ви — своя людина!",
    phrases: [["Ya me he acostumbrado.", "Я вже звик(ла)."], ["¿Te apuntas? — ¡Me apunto!", "Ти з нами? — Я з вами!"], ["Siempre que no haga frío.", "Якщо тільки не буде холодно."], ["¡Enhorabuena! ¡Qué ilusión!", "Вітаю! Як чудово!"], ["No hace falta.", "Не треба."]]
  },
  {
    id: "b2-alquiler", chapter: "b2", title: "Переговори про оренду", place: "Квартира біля моря, Валенсія", emoji: "🌊",
    npc: { name: "Don Vicente", emoji: "👴" },
    goal: "Збити ціну й підписати договір",
    doc: { es: "Contrato de alquiler", ua: "Договір оренди", color: "#12907A", icon: "🏡" },
    intro: "Ви переїжджаєте до Валенсії. Квартира мрії біля моря — але ціна кусається. Час торгуватися.",
    steps: [
      { npc: "El piso cuesta novecientos euros al mes.", ua: "Квартира коштує дев’ятсот євро на місяць.",
        options: [
          { es: "Me encanta, pero se me sale del presupuesto.", ua: "Дуже подобається, але це виходить за межі мого бюджету.", g: "ok", why: "Salirse del presupuesto — «вийти за бюджет». «Se me sale» знімає провину з обох: просто так склалося." },
          { es: "Es muy caro.", ua: "Це дуже дорого.", g: "meh", why: "Чесно, але прямолінійно — власник може образитися. М’якше: se me sale del presupuesto.", r: "¿Caro? ¡Si está al lado del mar! — Дорого? Та ж біля моря!" },
          { es: "Me encanta, pero es demasiado barato.", ua: "Дуже подобається, але це занадто дешево.", g: "wrong", why: "Barato — «дешевий». Ви щойно сказали, що квартира занадто дешева 😄" }
        ] },
      { npc: "¿Cuánto podría pagar usted?", ua: "Скільки Ви могли б платити?",
        options: [
          { es: "Si me lo dejara en ochocientos cincuenta, firmaría hoy mismo.", ua: "Якби Ви віддали за 850, я підписав(-ла) б сьогодні ж.", g: "ok", why: "Si + imperfecto de subjuntivo (dejara) → condicional (firmaría). Dejar algo en… — «віддати за ціною»." },
          { es: "Si me lo deja en ochocientos cincuenta, firmo hoy mismo.", ua: "Якщо віддасте за 850, підпишу сьогодні ж.", g: "meh", why: "Граматично правильно (реальна умова), але звучить як ультиматум. Делікатніше — si me lo dejara…, firmaría." },
          { es: "Si me lo dejaría en ochocientos cincuenta, firmaría.", ua: "—", g: "wrong", why: "Після умовного si («якщо», «якби») condicional не ставлять: si me lo dejara (не dejaría). Можна лише після si у значенні «чи»: no sé si podría." }
        ] },
      { npc: "Hmm… Pero necesito saber si tiene un trabajo estable.", ua: "Хм… Але мені треба знати, чи маєте Ви стабільну роботу.",
        options: [
          { es: "Sí, tengo un contrato indefinido.", ua: "Так, у мене безстроковий контракт.", g: "ok", why: "Contrato indefinido — безстроковий контракт. Для власників квартир — найкращий аргумент." },
          { es: "Sí, trabajo mucho.", ua: "Так, я багато працюю.", g: "meh", why: "Власника цікавить не скільки ви працюєте, а наскільки стабільно: tengo un contrato indefinido." },
          { es: "Sí, tengo un trabajo fijándose.", ua: "—", g: "wrong", why: "Fijarse — «помічати». Постійна робота — un trabajo fijo або contrato indefinido." }
        ] },
      { npc: "Vale. Ochocientos setenta y no se hable más.", ua: "Гаразд. Вісімсот сімдесят — і більше ні слова.",
        options: [
          { es: "¡Trato hecho!", ua: "Домовилися!", g: "ok", why: "¡Trato hecho! — «по руках!». Ідеальна відповідь, коли згоди досягнуто." },
          { es: "Bueno, vale…", ua: "Ну, гаразд…", g: "meh", why: "Звучить без ентузіазму. Коли угода вигідна, кажуть: ¡Trato hecho!" },
          { es: "Pero yo no he hablado más.", ua: "Але я більше нічого не казав(-ла).", g: "wrong", why: "«Y no se hable más» — ідіома: «і більше ні слова», тобто він погодився знизити ціну! Відповідь: ¡Trato hecho!" }
        ] },
      { npc: "Le mandaré el contrato por correo.", ua: "Я надішлю Вам договір електронною поштою.",
        options: [
          { es: "En cuanto lo reciba, se lo devuelvo firmado.", ua: "Щойно отримаю, поверну Вам підписаним.", g: "ok", why: "En cuanto + subjuntivo (про майбутнє): en cuanto lo reciba. Se lo devuelvo — «поверну його Вам»." },
          { es: "En cuanto lo recibo, se lo devuelvo.", ua: "—", g: "meh", why: "Майже! Про майбутнє після en cuanto — subjuntivo: en cuanto lo reciba." },
          { es: "En cuanto lo recibiré, se lo devolveré.", ua: "—", g: "wrong", why: "Після en cuanto не буває futuro: en cuanto lo reciba." }
        ] }
    ],
    outro: "Ключі від квартири біля моря у вас. Валенсія, паелья по неділях — і жодного переплаченого євро.",
    phrases: [["Se me sale del presupuesto.", "Це виходить за межі мого бюджету."], ["Si me lo dejara en…, firmaría.", "Якби Ви віддали за…, я б підписав(-ла)."], ["Contrato indefinido.", "Безстроковий контракт."], ["¡Trato hecho!", "Домовилися!"], ["En cuanto lo reciba…", "Щойно отримаю…"]]
  },

  // ================= C1 · Професіонал =================
  {
    id: "c1-reunion", chapter: "c1", title: "Презентація на нараді", place: "Штаб-квартира, Барселона", emoji: "📊",
    npc: { name: "Núria", emoji: "👩‍💼" },
    goal: "Переконати керівництво",
    doc: { es: "Carta de ascenso", ua: "Лист про підвищення", color: "#5856D6", icon: "📈" },
    intro: "Ви презентуєте квартальні результати перед керівництвом у Барселоні. Директорка Нурія уважно слухає.",
    steps: [
      { npc: "Adelante, cuéntenos cómo ha ido el trimestre.", ua: "Прошу, розкажіть нам, як минув квартал.",
        options: [
          { es: "Si bien las ventas han bajado, hemos ganado cuota de mercado.", ua: "Хоча продажі знизилися, ми збільшили частку ринку.", g: "ok", why: "Si bien — книжне «хоча» (= aunque) для ділової мови. Сильний початок: визнати проблему й одразу показати плюс." },
          { es: "Las ventas han bajado, pero bueno, hemos ganado cuota.", ua: "Продажі впали, але ну, ми збільшили частку.", g: "meh", why: "Зміст правильний, але «pero bueno» звучить по-розмовному. На нараді: si bien… або aunque…" },
          { es: "Si bien que las ventas han bajado…", ua: "—", g: "wrong", why: "Si bien не потребує «que»: si bien las ventas han bajado." }
        ] },
      { npc: "¿Y a qué se debe la caída de ventas?", ua: "А чим зумовлене падіння продажів?",
        options: [
          { es: "Se debe sobre todo al aumento de precios, lo cual nos obliga a replantear la estrategia.", ua: "Передусім зростанням цін, що змушує нас переглянути стратегію.", g: "ok", why: "Deberse a — «бути зумовленим». Lo cual посилається на всю попередню думку. Replantear — переглянути." },
          { es: "Es por los precios, que han subido.", ua: "Це через ціни, які зросли.", g: "meh", why: "Розмовно. На нараді краще: se debe al aumento de precios." },
          { es: "Se debe al aumento de precios, lo cual nos obliga a replantar la estrategia.", ua: "—", g: "wrong", why: "Replantar — «пересаджувати рослини» 🌱 Потрібно replantear — переглянути." }
        ] },
      { npc: "¿Y qué propone?", ua: "І що Ви пропонуєте?",
        options: [
          { es: "Propongo que lancemos una línea más económica.", ua: "Пропоную запустити дешевшу лінійку.", g: "ok", why: "Proponer que + subjuntivo: propongo que lancemos (lanzar: z → c перед e)." },
          { es: "Propongo que lanzamos una línea más económica.", ua: "—", g: "meh", why: "Після proponer que — subjuntivo: lancemos." },
          { es: "Propongo lanzamos una línea más económica.", ua: "—", g: "wrong", why: "Або propongo lanzar…, або propongo que lancemos… Змішувати не можна." }
        ] },
      { npc: "Me parece interesante. ¿Podría tenerlo listo para el mes que viene?", ua: "Цікаво. Чи могли б Ви підготувати це до наступного місяця?",
        options: [
          { es: "Sí, siempre y cuando contemos con el apoyo del equipo de diseño.", ua: "Так, за умови, що матимемо підтримку команди дизайну.", g: "ok", why: "Siempre y cuando + subjuntivo — «за умови, що». Ввічливо ставить умову, не відмовляючи." },
          { es: "Sí, si el equipo de diseño me ayuda.", ua: "Так, якщо команда дизайну допоможе.", g: "meh", why: "Правильно, але простіше, ніж очікується на нараді. Формальніше: siempre y cuando contemos con…" },
          { es: "Sí, siempre y cuando contamos con el apoyo.", ua: "—", g: "wrong", why: "Siempre y cuando вимагає subjuntivo: contemos." }
        ] },
      { npc: "Excelente trabajo. Hablaremos de su ascenso.", ua: "Чудова робота. Поговоримо про Ваше підвищення.",
        options: [
          { es: "Muchas gracias. Ha sido un trabajo de todo el equipo.", ua: "Щиро дякую. Це робота всієї команди.", g: "ok", why: "Скромність і командний дух дуже цінують в іспанській діловій культурі." },
          { es: "¡Por fin! Ya era hora.", ua: "Нарешті! Давно пора.", g: "meh", why: "Звучить зухвало перед директоркою 😅 Краще подякувати й згадати команду." },
          { es: "Gracias. Ha estado un trabajo del equipo.", ua: "—", g: "wrong", why: "Оцінка, ідентифікація — ser: ha sido un trabajo. Estar тут не вживається." }
        ] }
    ],
    outro: "За місяць — лист про підвищення. Ви говорите іспанською на рівних із керівництвом.",
    phrases: [["Si bien…", "Хоча… (книжне)"], ["Se debe a…", "Це зумовлено…"], ["Propongo que + subjuntivo", "Пропоную, щоб…"], ["Siempre y cuando…", "За умови, що…"], ["Ha sido un trabajo de todo el equipo.", "Це робота всієї команди."]]
  },

  // ================= C2 · Як іспанець =================
  {
    id: "c2-tertulia", chapter: "c2", title: "Тертулія в барі", place: "Бар із фламенко, Севілья", emoji: "💃",
    npc: { name: "Paco", emoji: "🧑‍🎤" },
    goal: "Підтримати живу розмову з андалусійцем",
    doc: { es: "Carné de socio de la peña", ua: "Квиток члена клубу фламенко", color: "#B0185A", icon: "🎸" },
    intro: "Севілья, вечір, бар із фламенко. Ваш друг Пако — справжній андалусієць: говорить швидко, жартує і сипле приказками.",
    steps: [
      { npc: "¡Hombre! ¿Dónde te habías metido? ¡Hace siglos que no te veo!", ua: "О, привіт! Де ти пропадав(-ла)? Сто років тебе не бачив!",
        options: [
          { es: "¡Uf, ha sido un mes de locos! Pero aquí estoy.", ua: "Ух, був шалений місяць! Але я тут.", g: "ok", why: "Un mes de locos — «шалений місяць». Природна розмовна відповідь носія." },
          { es: "He estado muy ocupado este mes.", ua: "Цього місяця я був дуже зайнятий.", g: "meh", why: "Правильно, але звучить як лист з офісу. З Пако — розмовніше: ¡Ha sido un mes de locos!" },
          { es: "Me he metido en casa.", ua: "Я заліз у дім.", g: "wrong", why: "«¿Dónde te habías metido?» — ідіома «де ти пропадав». «Me he metido en casa» — «я заліз у дім» 😄" }
        ] },
      { npc: "Me han echado del curro, pero bueno… no hay mal que por bien no venga.", ua: "Мене вигнали з роботи, але… немає лиха без добра.",
        options: [
          { es: "¡Eso es! Seguro que encuentras algo mejor.", ua: "Саме так! Ти напевно знайдеш щось краще.", g: "ok", why: "Підхопили оптимізм Пако. Curro — розмовне «робота» в Іспанії; echar — «вигнати, звільнити»." },
          { es: "Lo siento mucho.", ua: "Мені дуже шкода.", g: "meh", why: "Ввічливо, але Пако вже налаштований оптимістично — краще підтримати: ¡Eso es! Seguro que encuentras algo mejor.", r: "¡Nada, nada! Que esto es una oportunidad. — Та ну! Це ж нагода." },
          { es: "Sí, no hay bien que por mal no venga.", ua: "Так, немає добра без лиха.", g: "wrong", why: "Ви перевернули приказку — вийшло «немає добра без лиха» 😅 Правильно: no hay mal que por bien no venga." }
        ] },
      { npc: "Oye, me ha dicho un pajarito que te vas a casar…", ua: "Слухай, сорока на хвості принесла, що ти одружуєшся…",
        options: [
          { es: "¡Qué va! Son habladurías.", ua: "Та де там! Це плітки.", g: "ok", why: "¡Qué va! — емоційне «та ні!». Habladurías — плітки. Me ha dicho un pajarito — «сорока на хвості принесла»." },
          { es: "No, no es verdad.", ua: "Ні, це неправда.", g: "meh", why: "Правильно, але нейтрально. Живіше: ¡Qué va! Son habladurías." },
          { es: "¿Qué pájaro? No tengo pájaros.", ua: "Яка пташка? У мене немає птахів.", g: "wrong", why: "Un pajarito тут — ідіома: «хтось мені нашептав». Ніяких птахів 🐦" }
        ] },
      { npc: "Bueno, ¿qué te pido?", ua: "Ну, що тобі замовити?",
        options: [
          { es: "Una caña y unas tapitas de lo que tengan.", ua: "Пиво й кілька тапас — що є.", g: "ok", why: "Caña — маленьке розливне пиво. Tapitas (зменшувальне) звучить по-андалуськи тепло. De lo que tengan — «з того, що є»." },
          { es: "Una cerveza grande, por favor.", ua: "Велике пиво, будь ласка.", g: "meh", why: "Можна, але в Андалусії п’ють cañas: маленьке пиво не встигає нагрітися на спеці. І не забудьте tapitas!" },
          { es: "Lo de nunca.", ua: "Те, що ніколи.", g: "wrong", why: "Вийшло «те, що ніколи» 😄 Мабуть, хотіли «lo de siempre» — як завжди." }
        ] },
      { npc: "Invito yo, que hoy estoy de buenas.", ua: "Я пригощаю, бо сьогодні в мене гарний настрій.",
        options: [
          { es: "¡Eres un sol! La próxima la pago yo.", ua: "Ти золото! Наступного разу плачу я.", g: "ok", why: "¡Eres un sol! — «ти сонечко, ти золото». La próxima la pago yo — так в Іспанії підтримують традицію пригощати по черзі." },
          { es: "Vale, gracias.", ua: "Гаразд, дякую.", g: "meh", why: "Нормально, але без андалуської теплоти. Додайте: ¡Eres un sol! La próxima la pago yo." },
          { es: "¡Estás de malas!", ua: "У тебе поганий настрій!", g: "wrong", why: "Estar de malas — «бути в поганому настрої». Пако якраз de buenas — у гарному 🙂" }
        ] }
    ],
    outro: "Пако вручає вам членський квиток своєї «peña» — клубу друзів фламенко. Тепер ви — як іспанець.",
    phrases: [["Ha sido un mes de locos.", "Був шалений місяць."], ["No hay mal que por bien no venga.", "Немає лиха без добра."], ["¡Qué va!", "Та де там!"], ["Una caña y unas tapitas.", "Пиво й тапас."], ["¡Eres un sol!", "Ти золото!"]]
  }
];
