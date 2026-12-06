# Español · Тести

Веб-додаток для вивчення іспанської (Іспанія) з нуля у форматі тестів, як для ПДР. Інтерфейс і пояснення українською.
Навчання працює без реєстрації. Прогрес зберігається локально; додатково можна увійти через Google і зберігати резервну копію на Диску.

## Структура

```
src/index.html        каркас сторінки з маркерами /*INJECT:CSS*/, /*INJECT:JS*/, %ICON_SVG%, %ICON_PNG%
src/styles.css        стилі (світла й темна тема, мобільні екрани 320–430 px)
src/icon.svg, icon-180.png   іконки (вкладка і головний екран телефона)
src/sw.js             service worker: сторінка завжди з мережі (без HTTP-кешу), кеш — лише офлайн
src/app/*.js          модулі: util, icons, version, storage, tts, quiz-engine, ui, router, screens, quiz-view, backup,
                      drive-sync (автокопія на Google Drive), google (вхід і профіль), app
data/topics.js        40 тем курсу (id, order, level, target, title, description)
data/questions/<id>.js  питання теми
data/theory/<id>.js     урок теми
tools/build.js        збирає все в один файл dist/index.html (+ version.json, sw.js; BUILD_OUT — інша тека)
tools/validate.js     перевіряє дані курсу
tools/smoke.js        тест у браузері (Playwright, 390×844)
tools/test-storage.js тест збереження і коду прогресу
tools/test-sync.js    тест автокопії на Google Drive (два «пристрої», імітація Drive)
tools/smoke-google.js тест Google-входу в браузері (емуляція iPhone, імітація Google, без справжніх запитів)
PLAN.md               стан, рішення, план тем, id артефакту
```

## Команди (Node 18+, без сторонніх пакетів; для smoke — Playwright)

```
node tools/validate.js      # перевірити дані
node tools/build.js         # зібрати dist/index.html
node tools/test-storage.js  # тест збереження
node tools/test-sync.js     # тест синхронізації з Google Drive
node tools/smoke.js         # тест у браузері (знімки — у $SHOTS)
node tools/smoke-google.js  # Google-вхід, автокопія, офлайн, оновлення сайту (Playwright)
```

`dist/index.html` працює і як артефакт claude.ai, і відкритий просто як файл.

## Формат даних

Питання:

```js
COURSE.questions["greetings"] = [{
  id: "greetings-001", topic: "greetings",
  type: "es-ua",            // gap | ua-es | es-ua | form | sentence | situation | error | sound
  question: "Що означає «¡Hola!»?",   // \n — новий рядок, ___ — пропуск
  hint: "…",                // необов’язково
  answers: ["Привіт", "Бувай", "Дякую", "Вибачте"],
  correct: 0,               // у файлах завжди 0, у додатку варіанти перемішуються
  why: ["…", "…", "…", "…"],// пояснення до кожного варіанта в тому ж порядку
  say: "¡Hola!",            // що читає озвучка
  theory: "greetings#s1"    // розділ уроку
}];
```

Урок: `COURSE.theory["<id>"] = { topic, title, sections: [{ id: "s1", title, blocks: [...] }] }`.
Блоки: `{type:"p", text}`, `{type:"table", head, rows}`, `{type:"examples", items:[{es, ua}]}`,
`{type:"remember", text}`, `{type:"mistakes", items:[{wrong, right, note}]}`. Розмітка лише `**жирний**`.

Правила: id питань ніколи не змінюються й не використовуються повторно; рівно одна правильна відповідь;
≥3 типи питань у темі; від простого до складного.

## Як додати тему

1. Створити `data/theory/<id>.js` і `data/questions/<id>.js` (id теми — з `data/topics.js`).
2. `node tools/validate.js && node tools/build.js && node tools/smoke.js`.
3. Підняти `APP_VERSION` у `src/app/version.js`, оновити `PLAN.md`.
4. Опублікувати `dist/index.html` як `index.html` у **той самий** артефакт (slug — у `PLAN.md`) разом з оновленими вихідними файлами.

## Сайт і Google-вхід

GitHub Pages публікує `dist/` через GitHub Actions. У Google Cloud цього проєкту
потрібні Google Drive API, вебклієнт OAuth і дозволений JavaScript origin
`https://artyrnikotor-bot.github.io` (без шляху); redirect URI не потрібен.
У режимі Testing додайте акаунт до тестових користувачів.

Публічний Client ID задається через змінну GitHub Actions `GOOGLE_CLIENT_ID`
або у `src/google-client-id.txt`. Секрет OAuth не використовується. Збірка без
ідентифікатора працює в гостьовому режимі.

Перед першими вправами показується окремий екран «Увійти через Google» (можна
продовжити без входу; вибір запам’ятовується). Профіль запам’ятовується на пристрої
(`espanol-tests-account-v1`), тож після перезавантаження чи оновлення сайту він
не зникає. Токен доступу (лише `drive.appdata`, ~1 год) живе в пам’яті та
`sessionStorage` вкладки; коли він закінчується, сайт просить натиснути
«Продовжити копіювання».

Гостьовий прогрес (`espanol-tests-progress-v1`) ніколи не видаляється. Після входу
сайт один раз пропонує перенести його до профілю (копіюванням, лише за згодою);
пізніше це можна зробити в Налаштуваннях → Google-профіль.

Кожна відповідь одразу записується в localStorage. Для Google-профілю копія в
прихованій папці застосунку на Drive оновлюється автоматично (через ~4 с після змін,
при поверненні на сайт і коли з’являється інтернет). Перед кожним записом копію з
Диска завантажуємо й об’єднуємо: для кожного питання перемагає новіша відповідь,
тому стара копія не затирає новіший прогрес. На іншому пристрої достатньо увійти —
прогрес підтягнеться сам. Без інтернету чи без доступу до Google відповіді лишаються
на пристрої, а банер на головному екрані пояснює, що робити.

Попередній прогрес з артефакту Claude можна перенести кодом бекапу, бо це інший сайт.
