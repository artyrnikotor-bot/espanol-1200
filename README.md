# Español · Тести

Веб-додаток для вивчення іспанської (Іспанія) з нуля у форматі тестів, як для ПДР. Інтерфейс і пояснення українською.
Навчання працює без реєстрації. Прогрес зберігається локально; додатково можна увійти через Google і зберігати резервну копію на Диску.

## Структура

```
src/index.html        каркас сторінки з маркерами /*INJECT:CSS*/, /*INJECT:JS*/, %ICON_SVG%, %ICON_PNG%
src/styles.css        стилі (світла й темна тема, мобільні екрани 320–430 px)
src/icon.svg, icon-180.png   іконки (вкладка і головний екран телефона)
src/app/*.js          модулі: util, icons, version, storage, tts, quiz-engine, ui, router, screens, quiz-view, backup, app
data/topics.js        40 тем курсу (id, order, level, target, title, description)
data/questions/<id>.js  питання теми
data/theory/<id>.js     урок теми
tools/build.js        збирає все в один файл dist/index.html
tools/validate.js     перевіряє дані курсу
tools/smoke.js        тест у браузері (Playwright, 390×844)
tools/test-storage.js тест збереження і коду прогресу
PLAN.md               стан, рішення, план тем, id артефакту
```

## Команди (Node 18+, без сторонніх пакетів; для smoke — Playwright)

```
node tools/validate.js      # перевірити дані
node tools/build.js         # зібрати dist/index.html
node tools/test-storage.js  # тест збереження
node tools/smoke.js         # тест у браузері (знімки — у $SHOTS)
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

Налаштування → «Google-вхід і хмарний прогрес» відкриває вхід, збереження та
відновлення копії. Гостьовий прогрес не переноситься в акаунт без підтвердження.
Копія на Диску створюється вручну і зберігається в закритій папці застосунку.
З іншого браузера увійдіть у той же акаунт і натисніть відновлення. Попередній
прогрес з артефакту Claude можна перенести кодом бекапу, бо це інший сайт.
