/* Теорія до теми «Особові займенники і ser» (pronouns-ser).
   id розділів (s1, s2…) не змінюються: на них посилаються питання. */
window.COURSE = window.COURSE || { topics: [], questions: {}, theory: {} };

COURSE.theory["pronouns-ser"] = {
  topic: "pronouns-ser",
  title: "Особові займенники і ser",
  sections: [
    {
      id: "s1",
      title: "Особові займенники",
      blocks: [
        { type: "p", text: "Особові займенники в іспанській:" },
        { type: "table", head: ["Іспанською", "Українською"], rows: [
          ["yo", "я"],
          ["tú", "ти"],
          ["él", "він"],
          ["ella", "вона"],
          ["usted", "Ви (ввічливо, до однієї людини)"],
          ["nosotros, nosotras", "ми"],
          ["vosotros, vosotras", "ви (неформально)"],
          ["ellos, ellas", "вони"],
          ["ustedes", "ви (ввічливо, до кількох людей)"]
        ] },
        { type: "remember", text: "**Él** («він») пишеться з наголосом, а **el** без наголосу — це артикль: el libro. Так само **tú** («ти») і **tu** («твій»)." },
        { type: "examples", items: [
          { es: "Yo soy Olena.", ua: "Я Олена." },
          { es: "Él es Pablo y ella es Marta.", ua: "Він Пабло, а вона Марта." }
        ] }
      ]
    },
    {
      id: "s2",
      title: "Tú і usted, vosotros і ustedes",
      blocks: [
        { type: "p", text: "**Tú** — «ти» до однієї людини. **Usted** — ввічливе «Ви» до однієї людини: до старших, незнайомих, в офіційних ситуаціях." },
        { type: "p", text: "Коли людей кілька, в Іспанії кажуть **vosotros** (до самих жінок — **vosotras**). Це неформальне «ви» для друзів, родини, колег. Ввічливе «ви» до кількох людей — **ustedes**. На Канарах і в західній Андалусії замість vosotros кажуть ustedes." },
        { type: "remember", text: "**Usted** і **ustedes** поєднуються з формами «він» і «вони»: usted **es**, ustedes **son**." },
        { type: "examples", items: [
          { es: "¿Es usted el señor García?", ua: "Ви пан Гарсія?" },
          { es: "Vosotros sois mis amigos.", ua: "Ви мої друзі." },
          { es: "Ustedes son muy amables.", ua: "Ви дуже люб’язні." }
        ] }
      ]
    },
    {
      id: "s3",
      title: "Дієслово ser («бути»)",
      blocks: [
        { type: "p", text: "Ser — одне з найважливіших дієслів. Воно неправильне, тож його форми треба просто запам’ятати:" },
        { type: "table", head: ["Хто", "Ser", "Переклад"], rows: [
          ["yo", "soy", "я є"],
          ["tú", "eres", "ти є"],
          ["él, ella, usted", "es", "він / вона є, Ви є"],
          ["nosotros, nosotras", "somos", "ми є"],
          ["vosotros, vosotras", "sois", "ви є"],
          ["ellos, ellas, ustedes", "son", "вони є, ви є"]
        ] },
        { type: "examples", items: [
          { es: "Soy estudiante.", ua: "Я студент." },
          { es: "¿Eres de Madrid?", ua: "Ти з Мадрида?" },
          { es: "Somos amigos.", ua: "Ми друзі." },
          { es: "Ellos son españoles.", ua: "Вони іспанці." }
        ] }
      ]
    },
    {
      id: "s4",
      title: "Займенник можна пропустити",
      blocks: [
        { type: "p", text: "Закінчення дієслова вже показує, хто діє, тому займенник зазвичай не кажуть: **Soy Olena** звучить природніше, ніж Yo soy Olena." },
        { type: "p", text: "Займенник потрібен, коли треба підкреслити чи протиставити: **Yo** soy de Ucrania y **él** es de España. А ще тоді, коли без нього незрозуміло, про кого мова: **es** може означати «він є», «вона є» і «Ви є»." },
        { type: "examples", items: [
          { es: "Somos de Ucrania.", ua: "Ми з України." },
          { es: "Él es médico y ella es profesora.", ua: "Він лікар, а вона вчителька." }
        ] }
      ]
    },
    {
      id: "s5",
      title: "Коли вживаємо ser",
      blocks: [
        { type: "p", text: "Ser повідомляє, **хто** це або **що** це і **який** він за своєю суттю:" },
        { type: "table", head: ["Що повідомляємо", "Приклад"], rows: [
          ["ім’я, хто це", "Soy Olena. Es mi amiga María."],
          ["професія", "Él es profesor."],
          ["походження, національність", "Soy de Ucrania. Soy ucraniana."],
          ["що це таке, який він", "Madrid es una ciudad grande."]
        ] },
        { type: "remember", text: "В українській «є» часто пропускають: «Він учитель». В іспанській дієслово обов’язкове: **Él es profesor**. А представляючись (наприклад, по телефону), «Це Олена» кажуть **Soy Olena**, а не Es Olena." },
        { type: "p", text: "З професією артикль зазвичай не ставлять: **Soy estudiante**, **Ella es profesora**." },
        { type: "p", text: "Для стану і місця є інше дієслово — **estar**: Estoy bien — «я почуваюся добре», Madrid está en España — «Мадрид розташований в Іспанії». Докладно — в темі «Estar; ser чи estar»." }
      ]
    },
    {
      id: "s6",
      title: "Заперечення і питання",
      blocks: [
        { type: "p", text: "**No** ставимо перед дієсловом: **No soy** español. Відповідь «ні» плюс заперечення — два no: No, **no** soy español." },
        { type: "p", text: "Питання можна поставити самою інтонацією (¿Eres estudiante?) або переставивши підмет після дієслова: **¿Es usted médico?**" },
        { type: "examples", items: [
          { es: "No somos estudiantes.", ua: "Ми не студенти." },
          { es: "¿Es usted médico?", ua: "Ви лікар?" },
          { es: "—¿Eres española? —No, soy ucraniana.", ua: "— Ти іспанка? — Ні, я українка." }
        ] }
      ]
    },
    {
      id: "s7",
      title: "«Ми», «ви», «вони»: рід у множині",
      blocks: [
        { type: "p", text: "У множині іспанська розрізняє рід: **nosotros / nosotras**, **vosotros / vosotras**, **ellos / ellas**. Форми на **-as** — лише для груп із самих жінок." },
        { type: "p", text: "Якщо в групі є хоча б один чоловік, уживаємо чоловічий рід: Ana y Pablo → **ellos**." },
        { type: "remember", text: "«Я і хтось» — це «ми»: Ana y yo **somos**. «Ти і хтось» — це «ви»: Marta y tú **sois**." },
        { type: "examples", items: [
          { es: "Ana y Pablo son amigos.", ua: "Ана і Пабло — друзі." },
          { es: "Ellas son mis amigas.", ua: "Вони мої подруги." },
          { es: "Ana y yo somos hermanas.", ua: "Ми з Аною сестри." }
        ] }
      ]
    },
    {
      id: "s8",
      title: "Типові помилки",
      blocks: [
        { type: "mistakes", items: [
          { wrong: "Él profesor.", right: "Él es profesor.", note: "дієслово ser обов’язкове" },
          { wrong: "Usted eres muy amable.", right: "Usted es muy amable.", note: "usted — з формою «він / вона»" },
          { wrong: "Nosotros sois amigos.", right: "Nosotros somos amigos.", note: "sois — форма для vosotros" },
          { wrong: "El es de Sevilla.", right: "Él es de Sevilla.", note: "займенник «він» — з наголосом" },
          { wrong: "Ellas (про Ану і Пабло)", right: "Ellos", note: "змішана група — чоловічий рід" },
          { wrong: "Estoy profesora.", right: "Soy profesora.", note: "професію називають через ser" },
          { wrong: "Soy un estudiante.", right: "Soy estudiante.", note: "з професією артикль зазвичай не ставлять" }
        ] }
      ]
    }
  ]
};
