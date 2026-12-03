# Google Drive для Español 1200

У розділі «Хмарний прогрес» натисніть **Continue with Google**, виберіть акаунт і дозвольте збереження даних курсу. Увійдіть у той самий акаунт на іншому пристрої, щоб продовжити навчання. На спільному пристрої кнопка «Вийти з акаунта» повертає до гостьового профілю.

Відповіді, сесії та зміни закладок спочатку зберігаються на пристрої. Синхронізація працює, коли сайт відкритий, є інтернет і дозвіл Google активний. Після перезавантаження сторінка може попросити поновити доступ до Drive. Опісля сайт підвантажить прогрес і відправить зміни, внесені офлайн. Для спільних сесій він об'єднує історію за ідентифікаторами завдань. Якщо на двох пристроях дали різні відповіді на те саме запитання тієї самої сесії, у спільній історії лишається раніша відповідь.

Хмарна копія містить історію відповідей, сесії, закладки та тему оформлення. Вона зберігається у приватних даних застосунку `appDataFolder` відповідного акаунта. Токен Google зберігається в пам’яті відкритої сторінки. Сайт запитує `openid`, `email` і `drive.appdata`. [Про сховище даних застосунку](https://developers.google.com/workspace/drive/api/guides/appdata)

## Одноразове налаштування власником

1. У проєкті Google Cloud увімкніть **Google Drive API**. [Сторінка Google Drive API](https://console.cloud.google.com/apis/library/drive.googleapis.com)
2. У **Google Auth Platform** налаштуйте назву **Español 1200** та контактні дані. У **Audience** додайте свій Google-акаунт до тестових користувачів, якщо проєкт має статус **Testing**. У **Data Access** додайте `openid`, `email` та `https://www.googleapis.com/auth/drive.appdata`. [Google Auth Platform](https://console.cloud.google.com/auth/overview)
3. У **Clients** створіть клієнт типу **Web application**. У **Authorized JavaScript origins** додайте `https://artyrnikotor-bot.github.io`. Адреса має містити схему й домен. Вхід через спливне вікно Google використовує цей origin. [Створити клієнта](https://console.cloud.google.com/auth/clients/create)
4. У репозиторії створіть змінну **VITE_GOOGLE_CLIENT_ID** у **Settings → Secrets and variables → Actions → Variables** та вставте публічний ідентифікатор клієнта з Google. Його значення закінчується на `.apps.googleusercontent.com`. [Змінні GitHub Actions](https://github.com/artyrnikotor-bot/espanol-1200/settings/variables/actions)
5. Увімкніть джерело **GitHub Actions** на вкладці **Pages**. Після публікації відкрийте сайт у Safari й увійдіть через Google. Виконайте одне завдання та переконайтеся, що в розділі «Хмарний прогрес» є повідомлення про успішну синхронізацію. [Адреса сайту](https://artyrnikotor-bot.github.io/espanol-1200/)
