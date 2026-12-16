(() => {
  const words={
    'Заповніть це поле.':'Fill in this field.',
    'Вкажіть дійсну дату.':'Enter a valid date.',
    'Вкажіть місяць у форматі РРРР-ММ.':'Enter the month as YYYY-MM.',
    'Вкажіть платформу або кінотеатр (до 100 символів).':'Enter the platform or cinema (up to 100 characters).',
    'Вкажіть повне посилання HTTP або HTTPS до 2048 символів.':'Enter a full HTTP or HTTPS link of up to 2048 characters.',
    'Назва події має містити від 3 до 80 символів.':'The event name must contain 3 to 80 characters.',
    'Новий пароль має відрізнятися від поточного.':'Choose a password different from your current one.',
    'Оберіть регіон.':'Choose a region.',
    'Оберіть тайтл.':'Choose a title.',
    'Пароль не може складатися лише з пробілів.':'A password cannot contain only spaces.',
    'Підтримати CinemaRate':'Support CinemaRate',
    'Історія підтримки':'Support history',
    'Разовий внесок':'One-time contribution',
    'Допоможи нам розвивати каталог, календар прем’єр і кінощоденник.':'Help us improve the catalog, release calendar and movie diary.',
    'Вибери суму':'Choose an amount',
    'Сума у гривнях':'Amount in Ukrainian hryvnias',
    'Від 1 до 10 000 грн':'From 1 to 10,000 UAH',
    'Перейти до оплати':'Continue to payment',
    'Реквізити картки вводиш на сторінці monobank.':'Enter your card details on the monobank checkout page.',
    'Оплата тимчасово недоступна. Спробуй пізніше.':'Payments are temporarily unavailable. Please try again later.',
    'Введи суму від 1 до 10 000 грн, до двох цифр після коми.':'Enter an amount from 1 to 10,000 UAH with up to two decimal places.',
    'Створюємо рахунок…':'Creating invoice…',
    'Не вдалося створити рахунок. Спробуй ще раз.':'Could not create the invoice. Please try again.',
    'Забагато спроб. Спробуй за 15 хвилин.':'Too many attempts. Try again in 15 minutes.',
    'Перевіряємо оплату…':'Checking payment…',
    'Очікуємо на підтвердження банку':'Waiting for bank confirmation',
    'Оплату підтверджено':'Payment confirmed',
    'Дякуємо за підтримку!':'Thank you for your support!',
    'Оплату відхилено':'Payment declined',
    'Час на оплату минув':'Invoice expired',
    'Платіж повернено':'Payment reversed',
    'Не вдалося перевірити платіж. Перевір статус перед повторною оплатою.':'Could not verify the payment. Check the status before paying again.',
    'Рахунок недоступний. Перевір, чи ти у своєму акаунті.':'Invoice unavailable. Check that you are signed in to the right account.',
    'Перевірити статус':'Check status',
    'Повернутися до форми':'Back to the form',
    'На головну':'Back to home',
    'Тут з’являться твої останні внески.':'Your recent contributions will appear here.',
    'Оновлення сайту':'Site update','Зміна дати':'Release schedule','Новий трейлер':'New trailer','Реліз':'Release',
    'Оголошення з’явиться у сповіщеннях усіх зареєстрованих користувачів.':'The announcement will appear in the inbox of every registered user.',
    'Заголовок українською':'Ukrainian headline','Заголовок англійською':'English headline',
    'Текст українською':'Ukrainian message','Текст англійською':'English message','Опублікувати оновлення':'Publish update',
    'Заповніть заголовок і текст обома мовами.':'Enter the headline and message in both languages.',
    'Заповніть заголовок і текст обома мовами. Заголовок — до 100 символів, текст — до 600.':'Enter a headline up to 100 characters and a message up to 600 characters in both languages.',
    'Опублікувати це оновлення для всіх користувачів?':'Publish this update to all users?',
    'Публікуємо оновлення…':'Publishing update…','Не вдалося опублікувати оновлення.':'Could not publish the update.',
    'Це оголошення вже опубліковано з іншим текстом.':'This announcement was already published with different text.',
    'Ця дія доступна лише адміністратору.':'Only administrators can perform this action.',
    'Не вдалося завантажити сповіщення.':'Could not load notifications.',
    'Не вдалося позначити сповіщення прочитаними.':'Could not mark notifications as read.',
    'Тут з’являться релізи зі списку перегляду, нагадування й оновлення сайту.':'Watchlist releases, reminders, and site updates will appear here.',
    'Збережи тайтл до прем’єри, щоб отримати сповіщення у день релізу.':'Save a title before its premiere to get a notification on release day.',
    'Каталог':'Catalog','Головна':'Home','Фільми':'Movies','Серіали':'TV Shows','Аніме':'Anime','Прем’єри':'Releases','Новини':'News','Топ 250':'Top 250','Топ CinemaRate':'CinemaRate Top','Календар прем’єр':'Release calendar','Увійти':'Sign in','Вийти':'Sign out','Мій профіль':'My profile','Мій список перегляду':'My Watchlist','Мої оцінки':'My ratings','Мої відгуки':'My reviews','Налаштування акаунта':'Account settings','Керування':'Manage CinemaRate','Список перегляду':'Watchlist','СПИСОК ПЕРЕГЛЯДУ':'WATCHLIST',
    'Сповіщення':'Notifications','Прочитати всі':'Mark all as read','Поки немає сповіщень.':'No notifications yet.','Усі сповіщення →':'All notifications →','Відкрити список перегляду':'Open Watchlist','Не вдалося завантажити список перегляду':'Could not load Watchlist','Закрити повідомлення':'Close message',
    'ОСОБИСТИЙ ПРОСТІР':'MEMBER PROFILE','Мій кінощоденник':'My profile','Історії, які залишилися з тобою.':'Stories that stayed with you.','Редагувати профіль ↗':'Edit profile ↗','ОЦІНКИ':'RATINGS','оцінених тайтлів':'rated titles','тайтлів у списку':'titles in your list','ВІДГУКИ':'REVIEWS','написаних відгуків':'written reviews','СЕРЕДНЯ ОЦІНКА':'AVERAGE RATING','з 10 балів':'out of 10','ОНОВЛЕННЯ ДЛЯ ТЕБЕ':'UPDATES FOR YOU','Позначити всі прочитаними':'Mark all as read','Мої відгуки':'My reviews','Профіль та аватар':'Profile and avatar','Налаштування':'Settings','ТВОЯ КОЛЕКЦІЯ':'YOUR COLLECTION','Знайти наступний тайтл ↗':'Find another title ↗','Повторити завантаження':'Retry','Тут починається твій кінощоденник':'Your diary starts here','Знайди тайтл у каталозі та поділися враженнями на його сторінці.':'Find a title in the catalog and share your thoughts on its page.','Відкрити каталог →':'Browse catalog →',
    'НАЛАШТУВАННЯ АКАУНТА':'ACCOUNT SETTINGS','Редагувати профіль':'Edit profile','← Назад до профілю':'← Back to profile','ОСОБИСТА ІНФОРМАЦІЯ':'PERSONAL INFORMATION','Дані профілю':'Profile details','Нікнейм':'Username','Ім’я та прізвище':'Full name','Про мене':'About me','Не вказано':'Not provided','Змінити':'Edit','Редагувати дані':'Edit details','Зберегти зміни':'Save changes','Скасувати':'Cancel','Фото профілю':'Profile photo','JPG або PNG до 2 МБ. Видно іншим користувачам.':'JPG or PNG up to 2 MB. Visible to other users.','Завантажити зображення':'Upload image','Зберегти зображення':'Save image','Скасувати вибір':'Cancel selection','Видалити аватар':'Remove avatar','Попередній перегляд · ще не збережено':'Preview · not saved yet','Передавання аватара':'Uploading profile photo',
    'ПРО ТЕБЕ':'ABOUT YOU','Особисті дані':'Personal information','Редагуй нікнейм, ім’я та прізвище й розкажи про свої кіновподобання. Email використовується для входу.':'Edit your username and name, and share your movie interests. Your email is used to sign in.','Наприклад, cinephile':'For example, cinephile','Необов’язково, до 100 символів':'Optional, up to 100 characters','Наприклад, Данило Тараненко':'For example, Alex Taylor','Про мої кіновподобання':'About my movie interests','Необов’язково, до 300 символів':'Optional, up to 300 characters',
    'ЗРУЧНО САМЕ ТОБІ':'YOUR PREFERENCES','Налаштування перегляду':'Viewing preferences','Показувати оцінки':'Show ratings','Власна оцінка на сторінці тайтлу. Вимкни, якщо хочеш обирати без впливу попередніх вражень.':'Your rating on each title page. Turn this off if you prefer to choose without seeing your previous score.','Менше анімацій':'Reduce motion','Вимикає плавне прокручування, переходи й збільшення постерів.':'Turns off smooth scrolling, transitions, and poster zoom effects.','Зберегти налаштування':'Save settings','БЕЗПЕКА АКАУНТА':'ACCOUNT SECURITY','Пошта й пароль':'Email and password','Нова адреса електронної пошти':'New email address','Поточний пароль':'Current password','Новий пароль':'New password','Надіслати підтвердження пошти':'Send email confirmation','Змінити пароль':'Change password','Від 8 до 20 символів. Після зміни потрібно буде увійти знову.':'8 to 20 characters. You will need to sign in again after changing it.',
    'Фільм':'Movie','Серіал':'TV series','Аніме':'Anime','ТВІЙ НАСТУПНИЙ ТАЙТЛ':'YOUR NEXT TITLE','Про тайтл':'About this title','Оцінити й написати відгук':'Rate and review','ОЦІНКА СПІЛЬНОТИ':'COMMUNITY RATING','Поки що немає оцінок':'No ratings yet','ЗА МЕЖАМИ ОБКЛАДИНКИ':'THE STORY','Про що ця історія':'About this story','Оригінальна назва':'Original title','Формат':'Format','Рік':'Year','Жанр':'Genre','У головних ролях':'Starring','Актори озвучення':'Voice cast','ВІДЕО':'VIDEO','Трейлер':'Trailer','ОФІЦІЙНИЙ ТРЕЙЛЕР':'OFFICIAL TRAILER','Відео з’явиться тут':'Video will appear here','Трейлер для цього тайтлу поки не додано.':'A trailer has not been added for this title yet.','Посилання на YouTube або файл MP4/WebM':'YouTube link or MP4/WebM file','Зберегти трейлер':'Save trailer','Видалити':'Delete','ПРОДОВЖУЙ ВІДКРИВАТИ':'KEEP DISCOVERING','Рекомендації CinemaRate':'CinemaRate recommendations','Більше історій у схожому жанрі та форматі.':'More stories in a similar genre and format.','ОЦІНКИ ТА ВІДГУКИ ГЛЯДАЧІВ':'VIEWER RATINGS AND REVIEWS','Враження спільноти':'Community reviews','Будь першим, хто оцінить цей тайтл':'Be the first to rate this title','Твоя оцінка та відгук допоможуть іншим глядачам.':'Your rating and review can help other viewers.','Оцінювання відкриється після прем’єри':'Ratings open after release','Долучайся до розмови':'Join the conversation','Увійди або створи акаунт, щоб оцінити тайтл і залишити відгук.':'Sign in or create an account to rate this title and leave a review.','Створи акаунт':'Create an account','ТВОЯ ОЦІНКА':'YOUR RATING','Оціни тайтл':'Rate this title','Не оцінено':'Not rated','Твій відгук':'Your review','Необов’язково · 20–2000 символів, якщо додаєш текст':'Optional · 20–2,000 characters if you add text','Що тобі запам’яталося?':'What stood out to you?','Дата перегляду':'Date watched','Містить спойлери':'Contains spoilers','Опублікувати оцінку →':'Submit rating →','Скасувати редагування':'Cancel editing','Оцінку можна зберегти окремо або додати до неї відгук. Опубліковані відгуки бачать інші відвідувачі сторінки.':'You can save a rating on its own or add a review. Published reviews are visible to other visitors.',
    'ТВОЯ НАСТУПНА ІСТОРІЯ':'YOUR NEXT STORY','Збережені тайтли':'Saved titles','Знайти тайтли':'Find titles','Завантажуємо список перегляду…':'Loading your Watchlist…','Тут поки порожньо':'Nothing here yet','Натисни «+» на картці тайтла, щоб додати його до списку перегляду.':'Select “+” on a title card to add it to your Watchlist.','Перейти до каталогу →':'Browse the catalog →','ТВОЇ НАСТУПНІ ПЕРЕГЛЯДИ':'YOUR NEXT WATCHES',
    'ПАНЕЛЬ КЕРУВАННЯ':'CONTROL PANEL','Керування CinemaRate':'Manage CinemaRate','Недостатньо прав':'Access denied','Знаходь будь-який тайтл у каталозі, редагуй його картку та керуй датами релізів. Адміністратор також може керувати ролями.':'Find any title in the catalog, edit its details, and manage release dates. Admins can also manage roles.','Тайтли':'Titles','Додати тайтл':'Add a title','Оригінальна назва':'Original title','Українська назва':'Local title','Оберіть тип':'Choose a type','Оберіть регіон':'Choose a region','Рік':'Year','Опис':'Description','Додати до каталогу':'Add to catalog','Редагувати картку':'Edit title','Обкладинка тайтлу':'Title cover','Обрати або замінити зображення':'Choose or replace image','Рейтинг':'Rating','У спільноті з':'Member since','У CinemaRate з':'On CinemaRate since',
    'Вибір типу':'Choose a type','Усе':'All','Фільтри':'Filters','Пошук у CinemaRate':'Search CinemaRate','Шукати':'Search','Пошук':'Search','Сортування':'Sort','Спочатку новіші':'Newest first','Спочатку старіші':'Oldest first','Знайдено':'Found','Наступний тайтл':'Next title','Попередній тайтл':'Previous title','Відкрити сторінку тайтлу':'Open title page','Переглянути →':'View →','Календар':'Calendar','Увесь календар':'Full calendar','Прем’єра':'Premiere','Налаштування акаунта':'Account settings','Мова':'Language','Мова сайту':'Site language','Українська':'Українська','Англійська':'English',
    'Ви впевнені, що хочете вийти з акаунта?':'Are you sure you want to sign out?','Вийти з акаунта?':'Sign out?','Ні, залишитися':'Stay signed in','Так, вийти':'Sign out','АКАУНТ CINEMARATE':'CINEMARATE ACCOUNT','Закрити повідомлення':'Dismiss notification','Прибрати':'Remove','Додано':'Added','Нагадати про реліз':'Remind me','Не нагадувати':'Remove reminder','Спробувати ще раз':'Try again','Джерело ↗':'Source ↗','На цю дату релізів не знайдено.':'No releases found for this date.','Від 8 до 20 символів.':'8 to 20 characters.','Повтори новий пароль':'Repeat new password','Зберегти пароль':'Save password','Створи новий пароль':'Create a new password','Посилання діє 30 хвилин і може бути використане один раз.':'This link is valid for 30 minutes and can only be used once.','ПІДТВЕРДЖЕННЯ ПОШТИ':'EMAIL CONFIRMATION','Оновлюємо адресу':'Updating your address','Перевіряємо посилання…':'Checking the link…','ВІДНОВЛЕННЯ ДОСТУПУ':'ACCOUNT RECOVERY','CinemaRate — твоя думка має значення | CinemaRate':'CinemaRate — your opinion matters | CinemaRate','Мій профіль — CinemaRate':'My profile — CinemaRate','Календар прем’єр — CinemaRate':'Release calendar — CinemaRate','Новини кіно й аніме — CinemaRate':'Movies and anime news — CinemaRate','Топ тайтлів — CinemaRate':'Top titles — CinemaRate','Список перегляду — CinemaRate':'Watchlist — CinemaRate','Не вдалося вийти. Спробуйте ще раз.':'Could not sign out. Please try again.',
    'Фільм · Прем’єра у кіно':'Movie · Theatrical release','Серіал · Прем’єра серіалу':'TV series · Series premiere','Аніме · Прем’єра японського телеефіру':'Anime · Japanese TV premiere','Аніме · Прем’єра аніме · день не оголошено':'Anime · Anime premiere · date TBA','КІНО':'FILM','АНІМЕ':'ANIME','АНІМАЦІЯ':'ANIMATION','ПЛАНУЙ ПЕРЕГЛЯДИ':'PLAN YOUR WATCHING','ДЕНЬ ЩЕ НЕ ОГОЛОШЕНО':'DATE TO BE ANNOUNCED','ВИБРАНИЙ ДЕНЬ':'SELECTED DAY','У цьому місяці':'This month:','реліз':'release','релізи':'releases','релізів':'releases','Дата з офіційних анонсів':'Dates from official announcements','Усі регіони':'All regions','Світ':'Worldwide','Японія':'Japan','Україна':'Ukraine','Світовий реліз':'Worldwide release','Кінотеатри України':'Ukrainian cinemas','регіон не уточнено':'region not specified',
    'Створити акаунт':'Create account','Уже маєш акаунт?':'Already have an account?','Вже маєте акаунт?':'Already have an account?','Ще не з нами?':'New to CinemaRate?','З поверненням':'Welcome back','Створи свій акаунт':'Create your account','Скинь пароль':'Reset your password','ЛАСКАВО ПРОСИМО':'WELCOME BACK','ПРИЄДНУЙСЯ ДО СПІЛЬНОТИ':'JOIN THE COMMUNITY','Увійдіть, щоб оцінювати та зберігати улюблене кіно.':'Sign in to rate titles and save your favorites.','Ведіть свій кінощоденник та діліться враженнями.':'Keep a movie diary and share your thoughts.','Вкажи пошту акаунта — надішлемо посилання для створення нового пароля.':'Enter your account email and we will send a link to reset your password.','Надіслати посилання':'Send link','Забули пароль?':'Forgot password?','Щонайменше 8 символів':'At least 8 characters','Показати пароль':'Show password','Сховати пароль':'Hide password','Показати':'Show','Сховати':'Hide','Пароль: від 8 до 20 символів.':'Password: 8 to 20 characters.','Пароль має містити від 8 до 20 символів.':'Password must be 8 to 20 characters.','Пароль має містити від 8 до 128 символів.':'Password must be 8 to 128 characters.','Вкажіть коректну адресу електронної пошти.':'Enter a valid email address.','Створюємо акаунт…':'Creating account…','Надсилаємо…':'Sending…','Входимо…':'Signing in…','Повернутися до входу':'Back to sign in','Перейти до входу →':'Go to sign in →','Відкрийте сайт через http://localhost:3000, запустивши команду npm start.':'Open the site at http://localhost:3000 by running npm start.',
    'Трейлер':'Trailer','Опис':'Description','Фантастика':'Sci-Fi','Фентезі':'Fantasy','Пригоди':'Adventure','Драма':'Drama','Комедія':'Comedy','Бойовик':'Action','Трилер':'Thriller','Детектив':'Mystery','Анімація':'Animation','Романтика':'Romance','Жахи':'Horror','Історичний':'Historical','Екшн':'Action','Фантастика, Пригоди':'Sci-Fi, Adventure','Фентезі, Пригоди':'Fantasy, Adventure','Пригоди, Драма':'Adventure, Drama','Темне фентезі':'Dark fantasy'
  };
  Object.assign(words, {
    'Тайтл не знайдено':'Title not found','Перевір посилання або обери іншу історію в каталозі.':'Check the link or choose another title from the catalog.','Відкрити каталог →':'Open catalog →',
    'ЗА МЕЖАМИ ОБКЛАДИНКИ':'THE STORY','Оригінальна назва':'Original title','Рік виходу':'Release year','Рік початку':'Start year','Оцінити й написати відгук':'Rate and review',
    'ОФІЦІЙНИЙ ТРЕЙЛЕР':'OFFICIAL TRAILER','Оберіть фото у форматі PNG, JPG або WebP.':'Choose a PNG, JPG, or WebP image.','Розмір кожного фото має бути до 8 МБ.':'Each photo must be 8 MB or smaller.',
    'Кадри з фільму':'Stills','Фото з фільму поки не додано.':'No stills have been added yet.','Додати кадри (PNG, JPG або WebP, до 8 МБ кожен)':'Add stills (PNG, JPG, or WebP, up to 8 MB each)',
    'Фото додано до галереї.':'Photos added to the gallery.','Фото прибрано з галереї.':'Photo removed from the gallery.','Прибрати це фото з галереї тайтлу?':'Remove this photo from the title gallery?',
    'Видалити кадр':'Remove still','Відкрити кадр':'Open still','Завантажуємо фото':'Uploading photo','Завантажуємо фото 1 з':'Uploading photo 1 of',
    'Середня оцінка':'Average rating','ВИБІР CINEMARATE • ФІЛЬМ':'CINEMARATE PICK • MOVIE','ВИБІР CINEMARATE · ФІЛЬМ':'CINEMARATE PICK · MOVIE',
    'Дивитися далі':'Keep exploring','Переглянути →':'View →','Переглянути каталог':'Browse catalog','Календар релізів':'Release calendar',
    'Фільми':'Movies','Серіали':'TV shows','Формат':'Format','Жанр':'Genre','Опис':'Description','Актори / актори озвучення':'Cast / voice cast',
    'Перевір позначені поля.':'Check the highlighted fields.','Не вдалося завантажити оцінки та відгуки. Перевір з’єднання та спробуй ще раз.':'Could not load ratings and reviews. Check your connection and try again.',
    'Завантажуємо твої враження…':'Loading reviews…','Поділися враженнями':'Share your thoughts','Оцінки вже є — додай відгук':'Ratings are in — add a review','Оціни тайтл або поділися враженнями письмово.':'Rate the title or write a review.',
    'Залишити оцінку та відгук можна буде після прем’єри —':'Ratings and reviews open after the premiere —','У головних ролях':'Starring','Актори озвучення':'Voice cast',
    'Не вдалося відтворити трейлер.':'Could not play the trailer.','Відкрити відео на YouTube ↗':'Open video on YouTube ↗','Відеотрейлер тайтлу':'Title trailer',
    'Містить спойлери — показати':'Contains spoilers — show','Переглянуто':'Watched','сезон':'season','Редагувати свій відгук':'Edit my review','Зберегти зміни →':'Save changes →',
    'Не вдалося оновити трейлер.':'Could not update trailer.','Трейлер збережено.':'Trailer saved.','Трейлер видалено.':'Trailer removed.','Завантажуємо відео…':'Uploading video…','Відео завантажено й збережено.':'Video uploaded and saved.',
    'Не вдалося завантажити фото.':'Could not upload photo.','Немає зв’язку із сервером. Спробуйте ще раз.':'Could not connect to the server. Please try again.',
    'Статус':'Status','Новини':'News','Джерело':'Source','Прем’єра':'Premiere','Подія':'Event','Регіон':'Region','Календар':'Calendar','Список':'List','Сьогодні':'Today',
    'Місяць':'Month','Тиждень':'Week','День':'Day','Скасувати':'Cancel','Завантаження…':'Loading…','Не вдалося завантажити.':'Could not load this page.',
    'Нічого не знайдено':'No results found','Переглянути тайтл':'View title','Тайтли':'Titles','Пошук за назвою':'Search by title','Прибрати поточну обкладинку':'Remove current cover',
    'Обрати або замінити зображення':'Choose or replace image','Кадри':'Stills','Завантажити':'Upload','Без результатів':'No results','Невідомо':'Unknown','Сторінку не знайдено':'Page not found',
    'Пауза':'Pause','Відновити':'Resume','Поки його не додано до цього тайтлу.':'No trailer has been added to this title yet.','ФІЛЬМ':'MOVIE','СЕРІАЛ':'TV SERIES','АНІМЕ':'ANIME','ТАЙТЛ':'TITLE',
    'Рейтинг оновлюється разом із новими оцінками':'The ranking updates as new ratings come in','Показати сторінку':'Show title','Відкрити сторінку':'Open title',
    'До списку':'Add to Watchlist','У списку':'In Watchlist','Увійти в акаунт →':'Sign in →','Дякуємо! Оцінку й відгук опубліковано.':'Thanks! Your rating and review have been posted.',
    'Зберігаємо зміни…':'Saving changes…','Публікуємо…':'Publishing…','Зберігаємо оцінку та відгук…':'Saving your rating and review…','Спробуй ще раз.':'Try again.',
    'Не вдалося зв’язатися із сервером. Спробуй ще раз.':'Could not connect to the server. Please try again.','Перевір з’єднання та спробуй ще раз.':'Check your connection and try again.',
    'Оцінки після прем’єри ↓':'Ratings open after the premiere ↓','Не вдалося оновити трейлер.':'Could not update the trailer.','Трейлер збережено.':'Trailer saved.','Трейлер видалено.':'Trailer removed.',
    'Відео завантажено й збережено.':'Video uploaded and saved.','Обери відео MP4 або WebM.':'Choose an MP4 or WebM video.','Файл має бути до 100 МБ.':'The file must be 100 MB or smaller.',
    'Знайти фільм, серіал або аніме…':'Find a movie, TV show, or anime…','Пошук тайтлів':'Search titles','Знайдені тайтли':'Matching titles',
    'Додати подію календаря':'Add a calendar event','Зберегти подію':'Save event','Редагувати подію':'Edit event','Видалити цю подію з календаря?':'Remove this event from the calendar?',
    'Завантажуємо каталог…':'Loading catalog…','Завантажуємо панель керування…':'Loading management tools…','Підпис учасників':'Cast label','Джерело (HTTPS)':'Source (HTTPS)',
    'У головних ролях / Актори озвучення':'Starring / Voice cast','Ім’я, Ім’я, Ім’я':'Name, Name, Name','Прибрати:':'Remove:','Пошук:':'Search:',
    'Профіль та аватар':'Profile and avatar','Мій список перегляду':'My Watchlist','Мої оцінки':'My ratings','Мої відгуки':'My reviews',
    'ВИБІР CINEMARATE':'CINEMARATE PICK','＋ Watchlist':'＋ Watchlist','ПІДБІРКА CINEMARATE':'CINEMARATE COLLECTION','КАЛЕНДАР РЕЛІЗІВ':'RELEASE CALENDAR',
    'Що виходить у кіно, на стримінгах і в японському ефірі.':'What is coming to theaters, streaming, and Japanese TV.','Усі':'All','Пошук тайтла':'Search titles',
    'Що подивитися далі':'What to watch next','Тайтл змінюється автоматично. Перемикай добірку у зручному темпі.':'Titles change automatically. Browse the collection at your own pace.',
    'Увесь каталог':'Full catalog','ЗІ СВІТУ КІНО ТА АНІМЕ':'FROM THE WORLD OF FILM AND ANIME','Останні новини':'Latest news','Усі новини':'All news',
    'ВАРТО ПЕРЕГЛЯНУТИ':'WORTH WATCHING','Популярні історії':'Popular titles','Скинути все':'Clear all','Відомі фільми, серіали та аніме. Відкрий тайтл, дізнайся про історію та поділися враженнями.':'Movies, TV shows, and anime to explore. Open a title to learn about it and share your thoughts.',
    'Усі жанри':'All genres','Назва: А → Я':'Title: A → Z','Назва: Я → А':'Title: Z → A','Спробуй іншу назву або прибери зайві фільтри.':'Try another title or clear some filters.',
    'Каталог недоступний':'Catalog unavailable','Не вдалося завантажити дані. Перезавантаж сторінку та спробуй ще раз.':'Could not load the data. Reload the page and try again.','Перезавантажити':'Reload',
    'Увімкніть JavaScript, щоб переглядати й шукати тайтли.':'Enable JavaScript to browse and search titles.','ТВІЙ КІНОЩОДЕННИК':'YOUR MOVIE DIARY','Кожна історія':'Every story',
    'варта твоєї думки.':'deserves your opinion.','Зберігай переглянуте, став оцінки та знаходь людей, чий смак збігається з твоїм.':'Keep track of what you watch, rate titles, and find people who share your taste.',
    'Уже маєш акаунт? Увійти':'Already have an account? Sign in','«Повертаю собі магію кіно — один відгук за раз.»':'“Rediscovering the magic of movies, one review at a time.”',
    'Марія · Львів':'Maria · Lviv','відгуків від спільноти':'community reviews','середня оцінка користувачів':'average user rating','ЗНАЙДИ СВОЄ':'FIND YOUR NEXT FAVORITE',
    'Обери настрій':'Choose a mood','Комедії':'Comedies','Зберігай оцінки та відгуки у власному кінощоденнику.':'Save your ratings and reviews in your own movie diary.',
    'Твоя думка. Твоє кіно.':'Your opinion. Your cinema.','Email':'Email','Пароль':'Password','＋ До списку':'＋ Add to Watchlist','✓ У списку':'✓ In Watchlist',
    'ПОВНИЙ КАТАЛОГ':'FULL CATALOG','КАТАЛОГ':'CATALOG','Тип':'Type','PNG, JPG або WebP до 8 МБ · зображення буде підігнане під постер':'PNG, JPG, or WebP up to 8 MB · image will be fitted to a poster',
    'ПРЕМ’ЄРИ':'RELEASES','Тайтл':'Title','Точна дата':'Exact date','Або місяць':'Or month','Платформа / кінотеатр':'Platform / theater','Посилання на джерело':'Source link',
    'Додати подію':'Add event','Користувачі та ролі':'Users and roles','Керувати ролями може лише адміністратор.':'Only an administrator can manage roles.',
    'Повернутися до профілю →':'Return to profile →','Фільтр за типом тайтлу':'Filter by title type','Вигляд календаря':'Calendar view','Найближчий реліз':'Next release',
    'Експорт точних дат релізів цього місяця у файл календаря':'Export exact release dates for this month to a calendar file',
    'Натисни «Нагадати про реліз» на події з точною датою, щоб отримати сповіщення у профілі.':'Select “Remind me” on an event with an exact date to get a notification in your profile.',
    'ЗІ СВІТУ КІНО, СЕРІАЛІВ ТА АНІМЕ':'FROM THE WORLD OF FILM, TV, AND ANIME','Анонси, прем’єри та оновлення про історії, які ми дивимося.':'Announcements, premieres, and updates about the stories we watch.',
    'Відкрити календар прем’єр →':'Open release calendar →','ОСТАННЄ':'LATEST','Що нового':'What’s new','Завантажуємо профіль…':'Loading profile…','Не вдалося завантажити профіль. Перевірте з’єднання.':'Could not load profile. Check your connection.',
    'Увійди, щоб відкрити кінощоденник.':'Sign in to open your movie diary.','До входу →':'Sign in →','Зберігай тайтли, які хочеш подивитися, і повертайся до них у будь-який час.':'Save titles you want to watch and come back to them anytime.',
    'ОСОБИСТИЙ СПИСОК':'PERSONAL WATCHLIST','Завантажуємо Watchlist…':'Loading Watchlist…','Топ тайтлів':'Top titles','Watchlist':'Список перегляду',
    'ВИБІР СПІЛЬНОТИ':'COMMUNITY PICKS','Рейтинг формується за оцінками глядачів. До списку потрапляють тайтли, що вже вийшли та мають оцінки.':'Rankings are based on viewer ratings. Released titles with ratings appear here.',
    'РЕЙТИНГ ГЛЯДАЧІВ':'VIEWER RATINGS','Найвище оцінені':'Highest rated','Усі тайтли':'All titles','Завантажуємо рейтинг…':'Loading rankings…','Рейтинг поки формується':'Rankings are taking shape',
    'Щойно глядачі оцінять тайтли, вони з’являться тут.':'Titles will appear here as viewers rate them.','Обрати тайтл →':'Choose a title →','Не вдалося завантажити рейтинг':'Could not load rankings',
    'ТВОЄ КІНО. ТВОЇ ВРАЖЕННЯ.':'YOUR MOVIES. YOUR THOUGHTS.','Залиши свій відгук':'Write a review','Що залишилося з тобою після фінальних титрів? Додай оцінку та збережи враження у своєму кінощоденнику.':'What stayed with you after the credits? Rate the title and save your thoughts in your movie diary.',
    'Завантажуємо акаунт…':'Loading account…','Не вдалося перевірити акаунт.':'Could not verify your account.','Доступ заборонено':'Access denied','До власного профілю →':'Go to your profile →',
    'ЗБЕРЕЖЕНО':'SAVED','Твоя думка має значення.':'Your opinion matters.','Оцінка й відгук уже у твоєму профілі.':'Your rating and review are already in your profile.',
    'Переглянути відгук →':'View review →','Обрати інший тайтл':'Choose another title','Назва твору':'Title name','Обов’язково · 2–120 символів':'Required · 2–120 characters',
    'Тип контенту':'Content type','Ціле число від 1 до 10':'Whole number from 1 to 10','Сезон':'Season','Від 1 до 100':'From 1 to 100','Необов’язково · до сьогодні':'Optional · up to today',
    'Необов’язково · якщо додаєш текст, напиши 20–2000 символів':'Optional · if you add text, write 20–2,000 characters','Містить спойлери — сховати текст до відкриття':'Contains spoilers — hide text until opened',
    'Оцінка обов’язкова, текст відгуку — за бажанням. Якщо додаєш текст, напиши від 20 до 2000 символів.':'A rating is required; a written review is optional. If you add text, write 20–2,000 characters.',
    'Зберегти відгук →':'Save review →','Або завантаж відео з комп’ютера (MP4/WebM, до 100 МБ)':'Or upload a video from your computer (MP4/WebM, up to 100 MB)',
    'Завантажуємо оцінки та відгуки…':'Loading ratings and reviews…','Коли тайтл вийде, ти зможеш поставити оцінку та написати відгук.':'You can rate and review this title after it is released.',
    'Рейтинг формується за оцінками глядачів.':'Rankings are based on viewer ratings.','Роль не змінена.':'Role unchanged.','Зберігаємо…':'Saving…','Роль оновлено.':'Role updated.',
    'Панель продюсера: каталог і календар релізів.':'Producer panel: catalog and release calendar.','Не вдалося завантажити акаунти.':'Could not load accounts.',
    'За цим пошуком тайтлів не знайдено.':'No titles match this search.','Трейлер та сторінка ↗':'Trailer and page ↗','Оберіть PNG, JPG або WebP до 8 МБ.':'Choose a PNG, JPG, or WebP up to 8 MB.',
    'Обкладинку прибрано.':'Cover removed.','Картку тайтлу оновлено.':'Title updated.','Тайтл додано.':'Title added.','Вкажіть точну дату або місяць, але не обидва поля.':'Enter an exact date or a month, but not both.',
    'Подію оновлено.':'Event updated.','Подію додано.':'Event added.','Оберіть тайтл':'Choose a title','Опис українською':'Description in Ukrainian','Опис англійською':'Description in English','Подія англійською':'Event in English','Платформа англійською':'Platform in English',
    'Англійський опис: 20–1200 символів.':'English description: 20–1,200 characters.','Запит не виконано.':'Request failed.','Зберегти':'Save','ПІБ має містити не більше 100 символів.':'Full name must be 100 characters or fewer.',
    'Підтвердження пошти':'Email confirmation','Керування ролями':'Manage roles','Оберіть регіон':'Choose a region','Платформа / кінотеатр':'Platform / theater','Прем’єра у кіно':'Theatrical release',
    'Прем’єра серіалу':'Series premiere','Прем’єра японського телеефіру':'Japanese TV premiere','Прем’єра аніме · день не оголошено':'Anime premiere · date TBA','день не оголошено':'date TBA',
    'Не вдалося змінити нагадування.':'Could not update the reminder.','У цьому місяці немає релізів із точною датою для експорту.':'There are no exact release dates to export this month.',
    'Майбутніх релізів за поточними фільтрами не знайдено.':'No upcoming releases match the current filters.','Найближчий реліз має лише місяць без точної дати.':'The next release has a month but no exact date yet.',
    'Пропущено некоректну подію календаря релізів:':'Skipped an invalid release calendar event:','Прем’єра у кіно':'Theatrical release','Прем’єра серіалу':'Series premiere',
    'Прем’єра японського телеефіру':'Japanese TV premiere','Прем’єра аніме · день не оголошено':'Anime premiere · date TBA','Експортувати точні дати релізів цього місяця у файл календаря':'Export this month’s exact release dates to a calendar file',
    'Без релізів.':'No releases.','Файл календаря завантажено.':'Calendar file downloaded.','Назва має містити від 2 до 120 символів.':'Title must be 2–120 characters.',
    'Оберіть фільм, серіал або аніме.':'Choose a movie, TV show, or anime.','Оцінка — ціле число від 1 до 10.':'Rating must be a whole number from 1 to 10.',
    'Якщо додаєш текст, він має містити від 20 до 2000 символів.':'If you add text, it must be 20–2,000 characters.','Вкажіть справжню дату від 1900 року до сьогодні.':'Enter a valid date from 1900 through today.',
    'Некоректна позначка спойлерів.':'Invalid spoiler setting.','Вкажіть сезон: ціле число від 1 до 100.':'Enter a season number from 1 to 100.','Фільм не може мати сезон.':'A movie cannot have a season.',
    'Оберіть тайтл із каталогу CinemaRate. Відгуки доступні лише для тайтлів із каталогу.':'Choose a title from the CinemaRate catalog. Reviews are only available for listed titles.',
    'Залишити оцінку та відгук можна буде після прем’єри —':'You can rate and review this title after its premiere —','Оцінювання відкриється після виходу тайтлу. Додай точну дату прем’єри в календар.':'Ratings open after release. Add the exact premiere date to the calendar.',
    'Редагувати відгук':'Edit review','Перевірте позначені поля.':'Check the highlighted fields.','Зберігаємо твої враження…':'Saving your review…',
    'Сервер повернув некоректну відповідь. Дані залишилися у формі — спробуйте ще раз.':'The server returned an invalid response. Your entries are still in the form; try again.',
    'Сесія завершилася. Увійдіть знову в іншій вкладці та повторіть збереження — чернетка тут залишиться.':'Your session ended. Sign in again in another tab, then save again; your draft will remain here.',
    'Оцінку збережено у твоєму профілі.':'Your rating was saved to your profile.','Немає з’єднання із сервером. Введені дані залишилися — спробуйте ще раз.':'Could not connect to the server. Your entries are still here; try again.',
    'Не вдалося зберегти відгук. Спробуйте ще раз.':'Could not save the review. Please try again.','Скасувати незбережені зміни?':'Discard unsaved changes?','Очистити незбережений відгук?':'Clear the unsaved review?',
    'Не вдалося завантажити трейлер.':'Could not load the trailer.','Видалити трейлер цього тайтлу?':'Remove this title’s trailer?','Для одного тайтлу можна додати не більше 12 фото.':'You can add up to 12 photos to one title.',
    'Не вдалося прибрати фото.':'Could not remove the photo.','Не вдалося зберегти відгук.':'Could not save the review.','Немає з’єднання із сервером. Спробуй ще раз.':'Could not connect to the server. Try again.',
    'Опублікувати оцінку й відгук →':'Submit rating and review →','Не вдалося отримати оцінки.':'Could not load ratings.','Не вдалося оновити список перегляду.':'Could not update the Watchlist.',
    'Сервер недоступний. Відкрийте сайт через npm start.':'Server unavailable. Start the site with npm start.','Не вдалося виконати запит.':'Could not complete the request.',
    'Немає з’єднання із сервером. Спробуйте ще раз.':'Could not connect to the server. Please try again.','Не вдалося завантажити аватар. Спробуйте оновити сторінку або замінити файл.':'Could not load the profile photo. Reload the page or choose another file.',
    'Розкажіть про улюблені жанри та фільми у своєму профілі.':'Share your favorite genres and movies in your profile.','Завантажуємо сповіщення…':'Loading notifications…',
    'Позначити прочитаним':'Mark as read','Нікнейм має містити від 2 до 40 символів.':'Username must be 2–40 characters.','ПІБ має містити не більше 100 символів.':'Full name must be 100 characters or fewer.',
    'Опис має містити не більше 300 символів.':'Bio must be 300 characters or fewer.','Зберігаємо профіль…':'Saving profile…','Профіль успішно збережено.':'Profile saved.',
    'Зберігаємо налаштування…':'Saving settings…','Налаштування успішно збережено.':'Settings saved.','Вкажіть коректну нову адресу.':'Enter a valid new email address.',
    'Поточний пароль має містити від 8 до 128 символів.':'Current password must be 8–128 characters.','Надсилаємо підтвердження…':'Sending confirmation…',
    'Новий пароль має містити від 8 до 20 символів.':'New password must be 8–20 characters.','Змінюємо пароль…':'Changing password…','Завантажуємо відгуки…':'Loading reviews…',
    'Збережена оцінка без письмового відгуку.':'Rating saved without a written review.','Містить спойлери — показати відгук':'Contains spoilers — show review','Видаляємо…':'Deleting…',
    'Оберіть один PNG або JPG.':'Choose one PNG or JPG image.','Файл має бути непорожнім і не більшим за 2 МБ.':'The file must not be empty or larger than 2 MB.',
    'Перевіряємо зображення…':'Checking image…','Розмір зображення: 32–4096 пікселів по кожній стороні, до 16 млн пікселів.':'Image dimensions must be 32–4,096 pixels per side and no more than 16 million pixels total.',
    'Зображення готове. Натисніть «Зберегти аватар».':'Image is ready. Select “Save profile photo.”','Вибір скасовано. Збережений аватар не змінено.':'Selection cancelled. Your saved profile photo was not changed.',
    'Передаємо аватар…':'Uploading profile photo…','Файл передано. Перевіряємо та зберігаємо…':'File uploaded. Checking and saving…','Сервер повернув некоректну відповідь. Спробуйте ще раз.':'The server returned an invalid response. Please try again.',
    'Не вдалося завантажити аватар.':'Could not upload the profile photo.','Немає з’єднання. Попередній аватар збережено; повторіть спробу.':'Connection lost. Your previous profile photo is saved; try again.',
    'Сервер не відповів вчасно. Оновіть профіль для перевірки або повторіть спробу.':'The server did not respond in time. Reload your profile to check, or try again.',
    'Аватар успішно збережено.':'Profile photo saved.','Видалити аватар і повернути ініціал імені?':'Remove the profile photo and show your initial instead?',
    'Видаляємо аватар…':'Removing profile photo…','Аватар видалено.':'Profile photo removed.','Закрити меню':'Close menu','Відкрити меню':'Open menu',
    'Ім’я має містити від 2 до 40 символів.':'Name must be 2–40 characters.','Зачекайте, перевіряємо дані…':'Please wait while we check your details…',
    'Сервер авторизації недоступний. Відкрийте сайт через Node.js сервер.':'The sign-in server is unavailable. Open the site through the Node.js server.',
    'Не вдалося з’єднатися із сервером. Запустіть сайт командою npm start і відкрийте http://localhost:3000.':'Could not connect to the server. Start the site with npm start and open http://localhost:3000.',
    'Щось пішло не так. Спробуйте ще раз.':'Something went wrong. Please try again.','Роль користувача':'User role','Статус':'Status','Додати до каталогу':'Add to catalog',
    'Опис англійською':'English description','Опис українською':'Ukrainian description',
    'Тайтл додано до списку перегляду.':'Title added to your Watchlist.','Тайтл прибрано зі списку перегляду.':'Title removed from your Watchlist.','Меню акаунта':'Account menu',
    'Кінотеатри України':'Ukrainian cinemas','Netflix · регіон не уточнено':'Netflix · region not specified','Netflix · світовий реліз':'Netflix · worldwide release','TBS · Японія':'TBS · Japan','Японія':'Japan',
    'Біографічний':'Biography','Документальний':'Documentary',
    'Remove:':'Прибрати:','Search:':'Пошук:','Newest first':'Спочатку новіші','Oldest first':'Спочатку старіші','Title: A → Z':'Назва: А → Я','Title: Z → A':'Назва: Я → А',
    'Movies':'Фільми','TV shows':'Серіали','All':'Усе','My Watchlist':'Мій список перегляду','Theatrical release':'Прем’єра у кіно','Series premiere':'Прем’єра серіалу',
    'Japanese TV premiere':'Прем’єра японського телеефіру','Anime premiere · date TBA':'Прем’єра аніме · день не оголошено',
    'Дати виходу фільмів, серіалів та аніме в одному місці.':'Release dates for movies, TV shows, and anime in one place.',
    'Дати з офіційних анонсів':'Dates from official announcements','Експорт .ics':'Export .ics','Твоя оцінка':'Your rating',
    'Увійдіть, щоб переглянути сповіщення.':'Sign in to view notifications.','Реліз із точною датою не знайдено.':'No release with an exact date was found.',
    'Усі сповіщення позначено прочитаними.':'All notifications marked as read.','Метод не підтримується.':'This action is not supported.','Сповіщення не знайдено.':'Notification not found.',
    'Сповіщення прочитано.':'Notification marked as read.','Увійдіть або створіть акаунт, щоб користуватися Watchlist.':'Sign in or create an account to use the Watchlist.',
    'Некоректний запит.':'Invalid request.','Вкажіть тайтл для Watchlist.':'Choose a title for your Watchlist.','Тайтл не знайдено.':'Title not found.',
    'Тайтл додано до Watchlist.':'Title added to your Watchlist.','Тайтл видалено з Watchlist.':'Title removed from your Watchlist.',
    'Увійдіть, щоб працювати з відгуком.':'Sign in to manage this review.','Відгук не знайдено. Можливо, його видалено.':'Review not found. It may have been deleted.',
    'Доступ заборонено. Цей відгук належить іншому користувачу.':'Access denied. This review belongs to another user.','Відгук уже видалено.':'Review has already been deleted.',
    'Доступ заборонено.':'Access denied.','Відгук можна залишити лише для тайтлу з каталогу.':'Reviews can only be written for titles in the catalog.',
    'Оцінювання та відгуки відкриються після офіційного виходу тайтлу.':'Ratings and reviews open after a title is officially released.',
    'Зміни не збережено. Спробуйте ще раз.':'Changes were not saved. Please try again.','Відгук видалено.':'Review deleted.',
    'Увійдіть, щоб працювати з відгуками.':'Sign in to manage reviews.','Некоректний або завеликий запит.':'Invalid request or request is too large.',
    'Попередній відгук уже збережено. Перевірте профіль або почніть нову чернетку.':'Your previous review was saved. Check your profile or start a new draft.',
    'Не вдалося зберегти відгук. Дані у формі залишилися — спробуйте ще раз.':'Could not save the review. Your entries are still in the form; please try again.',
    'Глядач':'Viewer','Оригінальна назва: 2–120 символів.':'Original title: 2–120 characters.','Українська назва: 2–120 символів.':'Ukrainian title: 2–120 characters.',
    'Оберіть тип тайтлу.':'Choose a title type.','Перевірте рік.':'Check the year.','Жанр: 2–60 символів.':'Genre: 2–60 characters.',
    'Опис: 20–1200 символів.':'Description: 20–1,200 characters.','Джерело має бути посиланням HTTPS.':'The source must be an HTTPS link.',
    'Підпис учасників: до 80 символів.':'Cast label: up to 80 characters.','Додайте до 30 імен, кожне до 100 символів.':'Add up to 30 names, each up to 100 characters.',
    'Керувати каталогом можуть лише адміністратори та продюсери.':'Only administrators and producers can manage the catalog.',
    'Некоректна форма.':'The form contains invalid data.','Перевірте поля форми.':'Check the form fields.','Тайтл додано до каталогу.':'Title added to the catalog.',
    'Не вдалося прочитати обкладинку.':'Could not read the cover image.','Не вдалося зберегти обкладинку. Спробуйте ще раз.':'Could not save the cover image. Please try again.',
    'Обкладинку оновлено.':'Cover updated.','Не вдалося прочитати фото.':'Could not read the photo.','Не вдалося зберегти фото. Спробуйте ще раз.':'Could not save the photo. Please try again.',
    'Фото не знайдено в галереї цього тайтлу.':'Photo not found in this title’s gallery.','Перевірте тайтл, одну справжню дату або місяць, тип території, назву події та HTTP/HTTPS джерело.':'Check the title, one valid date or month, region, event name, and HTTP/HTTPS source.',
    'Перевірте тайтл, дату, регіон, назву події, платформу та HTTPS/HTTP джерело.':'Check the title, date, region, event name, platform, and HTTPS/HTTP source.',
    'Подію не знайдено.':'Event not found.','Подію видалено.':'Event deleted.','Некоректні дані':'Invalid data','Увійдіть в акаунт.':'Sign in to your account.',
    'Недостатньо прав для цієї дії.':'You do not have permission to do this.','Додавати трейлери можуть лише продюсери та адміністратори.':'Only producers and administrators can add trailers.',
    'Не вдалося видалити трейлер.':'Could not remove the trailer.','Завантажте відео у форматі MP4 або WebM.':'Upload an MP4 or WebM video.',
    'Файл порожній.':'The file is empty.','Вміст файлу не відповідає формату MP4 або WebM.':'The file content does not match MP4 or WebM format.',
    'Відео завантажено.':'Video uploaded.','Файл перевищує ліміт 100 МБ.':'The file exceeds the 100 MB limit.',
    'Вставте HTTPS-посилання на YouTube або пряме посилання на MP4/WebM.':'Enter a YouTube HTTPS link or a direct MP4/WebM link.',
    'Не вдалося зберегти трейлер.':'Could not save the trailer.','Керування ролями доступне лише адміністратору.':'Only an administrator can manage roles.',
    'Маршрут не знайдено.':'Page not found.','Можна призначити лише роль користувача або продюсера.':'Only user or producer roles can be assigned.',
    'Акаунт не знайдено.':'Account not found.','Роль адміністратора керується налаштуванням ADMIN_EMAIL.':'The administrator role is controlled by the ADMIN_EMAIL setting.',
    'Не вдалося оновити роль.':'Could not update the role.','Скидання пароля ще не налаштовано: адміністратору потрібно під’єднати пошту.':'Password reset is not configured yet. An administrator must connect email.',
    'Забагато запитів. Спробуйте пізніше.':'Too many requests. Please try again later.','Не вдалося надіслати лист. Перевірте налаштування пошти й спробуйте пізніше.':'Could not send the email. Check the email settings and try again later.',
    'Якщо акаунт із цією поштою існує, ми надіслали інструкцію для скидання пароля.':'If an account with this email exists, we sent password reset instructions.',
    'Посилання недійсне або вже застаріло. Запросіть нове.':'This link is invalid or expired. Request a new one.',
    'Акаунт не знайдено. Спробуйте ще раз.':'Account not found. Please try again.','Пароль змінено. Тепер увійдіть із новим паролем.':'Password changed. Sign in with your new password.',
    'Зміну пошти ще не налаштовано: адміністратору потрібно під’єднати пошту.':'Email changes are not configured yet. An administrator must connect email.',
    'Вкажіть коректну нову адресу електронної пошти.':'Enter a valid new email address.','Введіть поточний пароль (8–128 символів).':'Enter your current password (8–128 characters).',
    'Поточний пароль неправильний.':'Current password is incorrect.','Це вже адреса вашого акаунта.':'This is already your account email.','Ця адреса вже використовується.':'This email address is already in use.',
    'Надіслали лист із посиланням для підтвердження на нову адресу.':'We sent a confirmation link to the new address.',
    'Ця адреса вже використовується. Запросіть підтвердження іншої пошти.':'This address is already in use. Request confirmation for another email.',
    'Пошту підтверджено й оновлено. Увійдіть із новою адресою.':'Email confirmed and updated. Sign in with your new address.',
    'Забагато спроб. Спробуйте пізніше.':'Too many attempts. Please try again later.','Пароль змінено. Увійдіть із новим паролем.':'Password changed. Sign in with your new password.',
    'Увійдіть, щоб змінити аватар.':'Sign in to change your profile photo.','Сесія завершилася. Увійдіть знову.':'Your session ended. Please sign in again.',
    'Аватар збережено.':'Profile photo saved.','Не вдалося зберегти аватар. Спробуйте ще раз.':'Could not save the profile photo. Please try again.',
    'Ви вийшли з акаунта.':'You have signed out.','Увійдіть в акаунт, щоб редагувати профіль.':'Sign in to edit your profile.',
    'Сесію не знайдено. Увійдіть ще раз.':'Session not found. Please sign in again.','Профіль оновлено.':'Profile updated.','Не вдалося оновити профіль.':'Could not update the profile.',
    'Увійдіть, щоб зберегти налаштування.':'Sign in to save your settings.','Некоректні налаштування.':'Invalid settings.','Налаштування збережено.':'Settings saved.',
    'Не вдалося зберегти налаштування. Спробуйте ще раз.':'Could not save settings. Please try again.','Цей email уже зареєстрований. Спробуйте увійти.':'This email is already registered. Try signing in.',
    'Акаунт успішно створено.':'Account created.','Неправильний email або пароль.':'Incorrect email or password.','Не вдалося обробити запит.':'Could not process the request.',
    'Відео не знайдено.':'Video not found.','Обкладинку не знайдено.':'Cover not found.','Потрібен вхід.':'Sign in required.',
    'Доступ до чужого аватара заборонено.':'You cannot access another user’s profile photo.','Аватар відсутній або замінений.':'Profile photo is missing or has been replaced.',
    'Файл аватара недоступний.':'Profile photo file is unavailable.','Помилка сервера':'Server error','Сервер не зміг обробити запит. Спробуйте ще раз.':'The server could not process the request. Please try again.',
    'Пн':'Mon','Вт':'Tue','Ср':'Wed','Чт':'Thu','Пт':'Fri','Сб':'Sat','Нд':'Sun',
    'Оберіть фото у форматі PNG, JPG або WebP.':'Choose a PNG, JPG, or WebP image.','Фото має бути не більшим за 8 МБ.':'Photo must be 8 MB or smaller.',
    'Вміст файла не відповідає формату зображення.':'The file content does not match the selected image format.',
    'Фото має бути статичним зображенням щонайменше 160×90 пікселів.':'Use a still image that is at least 160×90 pixels.',
    'Не вдалося прочитати зображення. Перевірте файл і спробуйте ще раз.':'Could not read the image. Check the file and try again.',
    'Для одного тайтлу можна додати не більше 12 фото.':'You can add up to 12 photos to one title.',
    'Користувач':'User','Продюсер':'Producer','Адміністратор':'Administrator','Мій аватар':'My profile photo',
    'Ви впевнені, що хочете вийти? Незбережені зміни профілю буде втрачено.':'Are you sure you want to sign out? Unsaved profile changes will be lost.',
    'Збережена оцінка без письмового відгуку.':'Saved rating without a written review.','Редагувати свій відгук':'Edit my review',
    'Глядач':'Viewer','Оцінити й написати відгук ↓':'Rate and review ↓','Тайтл не знайдено — CinemaRate':'Title not found — CinemaRate',
    'Опублікувати оцінку й відгук →':'Submit rating and review →','Оцінка вже є — додай відгук':'Ratings are in — add your review',
    'Оціни тайтл або поділися враженнями письмово.':'Rate the title or share your thoughts in a review.',
    'Переглянуто':'Watched','Показати':'Show','Приховати':'Hide','Спробувати ще раз':'Try again',
    'Не вдалося завантажити відео.':'Could not load the video.','Пошкоджене або нечитабельне зображення.':'The image is damaged or unreadable.',
    'Відкрити тайтл →':'Open title →','Редагувати':'Edit','Позначити прочитаним':'Mark as read','Зберігаємо відгук…':'Saving review…',
    'Тайтлів із такою назвою не знайдено.':'No titles match that name.','Не вдалося завантажити список перегляду.':'Could not load the Watchlist.',
    'Залишити оцінку та відгук можна буде після прем’єри —':'Ratings and reviews will be available after the premiere —',
    'Поточний пароль має містити від 8 до 128 символів.':'The current password must be 8 to 128 characters.',
    'Новий пароль має містити від 8 до 20 символів.':'The new password must be 8 to 20 characters.',
    'Вкажіть коректну нову адресу.':'Enter a valid new email address.','Зберігаємо профіль…':'Saving profile…',
    'Профіль успішно збережено.':'Profile saved.','Зберігаємо налаштування…':'Saving preferences…','Налаштування успішно збережено.':'Preferences saved.',
    'Надсилаємо підтвердження…':'Sending confirmation…','Змінюємо пароль…':'Changing password…','Оцінку й відгук уже у твоєму профілі.':'Your rating and review are in your profile.',
    'Оцінку збережено у твоєму профілі.':'Your rating is saved to your profile.','Вкажіть точну дату або місяць, але не обидва поля.':'Enter an exact date or a month, not both.',
    'Подію оновлено.':'Event updated.','Подію додано.':'Event added.','Видалити подію':'Delete event','Зберегти подію':'Save event',
    'Додати подію':'Add event','Оберіть тайтл':'Choose a title','Тайтл':'Title','День не визначено':'Date not specified',
    'Користувач':'User','Продюсер':'Producer','Адміністратор':'Administrator','Роль користувача':'User role',
    'Релізи цього місяця':'Releases this month','Кінотеатри України':'Ukrainian cinemas','Світовий реліз':'Worldwide release','Регіон не уточнено':'Region not specified',
    'Офіційний сайт аніме':'Official anime website','Прем’єра у кіно':'Theatrical release','Прем’єра серіалу':'Series premiere','Прем’єра японського телеефіру':'Japanese TV premiere',
    'фільм':'movie','серіал':'TV series','аніме':'anime','Видалити цю подію з календаря?':'Delete this calendar event?',
    'Знайти фільм, серіал або аніме…':'Find a movie, TV show, or anime…','Назва тайтла':'Title name','Пошук за назвою':'Search by title',
    'Зберегти трейлер':'Save trailer','Додати кадри':'Add stills','Фото з фільму поки не додано.':'No stills have been added yet.',
    'Інформація про фільми, серіали й аніме на CinemaRate.':'Information about movies, TV shows, and anime on CinemaRate.',
    'Новини кіно, серіалів та аніме від CinemaRate.':'Movie, TV, and anime news from CinemaRate.',
    'Календар прем’єр фільмів, серіалів і аніме CinemaRate.':'CinemaRate release calendar for movies, TV shows, and anime.',
    'Профіль CinemaRate з оцінками й відгуками.':'CinemaRate profile with ratings and reviews.',
    'CinemaRate — знаходьте, оцінюйте та обговорюйте улюблене кіно.':'CinemaRate — discover, rate, and discuss your favorite movies.',
    'Особистий кінощоденник CinemaRate: відгуки, профіль та налаштування.':'Your CinemaRate diary: reviews, profile, and account settings.',
    'Найкращі фільми, серіали й аніме за оцінками спільноти CinemaRate.':'The best movies, TV shows, and anime, ranked by the CinemaRate community.',
    'Особистий список фільмів, серіалів та аніме, які хочеться подивитися.':'Your personal list of movies, TV shows, and anime to watch.',
    'Керування ролями CinemaRate.':'CinemaRate role management.',
    'Список перегляду тайтлів CinemaRate.':'CinemaRate title Watchlist.',
    'Топ тайтлів за оцінками спільноти CinemaRate.':'Top titles ranked by CinemaRate community ratings.',
    'Відгуки CinemaRate про кіно, серіали та аніме.':'CinemaRate reviews of movies, TV shows, and anime.',
    'Актори та озвучення':'Cast and voice cast','Подія українською':'Event in Ukrainian',
    'Попередній перегляд обкладинки тайтлу':'Title cover preview','Користувачі':'Users','Попередній місяць':'Previous month','Наступний місяць':'Next month',
    'Дні місяця':'Days of the month','Релізи вибраного дня':'Releases on the selected day','Відкрити каталог':'Open catalog','Головна навігація':'Main navigation',
    'Відкрити мій профіль':'Open my profile','Рекомендовані тайтли':'Recommended titles','Обрати тайтл':'Choose a title','Швидкий перехід до розділів':'Quick links to sections',
    'Трейлер рекомендованого тайтлу':'Featured title trailer','Активні умови пошуку':'Active search filters','Пропозиція створити акаунт':'Create account prompt','Закрити':'Close',
    'you@example.com':'you@example.com','Статистика профілю':'Profile statistics','Розділи профілю':'Profile sections','Попередній перегляд вибраного аватара':'Selected avatar preview',
    'name@example.com':'name@example.com','Шлях до тайтлу':'Title breadcrumbs','Додати до списку перегляду':'Add to Watchlist','Оцінка від 1 до 10':'Rating from 1 to 10'
  });
  Object.assign(words, {
    'CinemaRate — твоя думка має значення':'CinemaRate — your opinion matters',
    'CinemaRate, на головну':'CinemaRate, home',
    'Написати відгук — CinemaRate':'Write a review — CinemaRate',
    'Тайтл — CinemaRate':'Title — CinemaRate',
    'Топ 250 CinemaRate':'CinemaRate Top 250',
    'Новий пароль — CinemaRate':'New password — CinemaRate',
    'Добірка CinemaRate':'CinemaRate picks',
    'Підтвердження пошти — CinemaRate':'Email confirmation — CinemaRate',
    'Керування CinemaRate':'Manage CinemaRate',
    'Некоректний ідентифікатор запиту.':'Invalid request ID.',
    'Перевірте тайтл, дату, регіон, назви події й платформи обома мовами та HTTP/HTTPS джерело.':'Check the title, date, region, event labels, platform names in both languages, and the HTTP/HTTPS source.',
    'Перевірте тайтл, дату, регіон, назви події й платформи обома мовами та HTTPS/HTTP джерело.':'Check the title, date, region, event labels, platform names in both languages, and the HTTPS/HTTP source.',
    'Завеликий запит':'Request is too large',
    'Фото не знайдено.':'Photo not found.',
    'Паролі не збігаються.':'Passwords do not match.',
    'Посилання не містить токена. Запросіть нове.':'The link is missing its token. Request a new one.',
    'Посилання не містить токена. Запросіть зміну пошти ще раз.':'The link is missing its token. Request another email change.',
    'Не вдалося підтвердити пошту.':'Could not confirm the email address.',
    'Не вдалося змінити пароль.':'Could not change the password.',
    'Нікнейм має містити від 2 до 40 символів.':'Username must be 2 to 40 characters.',
    'ПІБ має містити не більше 100 символів.':'Full name must be 100 characters or fewer.',
    'Опис має містити не більше 300 символів.':'About text must be 300 characters or fewer.',
    'Зберігаємо профіль…':'Saving profile…',
    'Профіль успішно збережено.':'Profile saved.',
    'Поточний пароль має містити від 8 до 128 символів.':'Current password must be 8 to 128 characters.',
    'Новий пароль має містити від 8 до 20 символів.':'New password must be 8 to 20 characters.',
    'Змінюємо пароль…':'Changing password…',
    'Збережені тайтли':'Saved titles',
    'Тайтл не знайдено':'Title not found'
  });
  Object.assign(words,{
    'Так, вийти':'Yes, sign out',
    'Вже маєте акаунт?':'Do you already have an account?',
    'Мій кінощоденник':'My movie diary',
    'Керування CinemaRate':'CinemaRate administration',
    'Позначити всі прочитаними':'Mark every notification as read',
    'Вибір типу':'Type selection',
    'Пошук':'Search titles',
    'Вигляд календаря':'Calendar view',
    'Дні місяця':'Days of the month',
    'Фільтр за типом тайтлу':'Filter by title type',
    'Релізи вибраного дня':'Releases on selected day'
  });
  const keyed={
    support:'Підтримати CinemaRate',
    watchlistAdded:'Тайтл додано до списку перегляду.',watchlistRemoved:'Тайтл прибрано зі списку перегляду.',language:'Мова',accountMenu:'Меню акаунта',profile:'Мій профіль',watchlist:'Мій список перегляду',ratings:'Мої оцінки',reviews:'Мої відгуки',settings:'Налаштування акаунта',management:'Керування',signIn:'Увійти',signOut:'Вийти',joined:'У CinemaRate з',accountLabel:'АКАУНТ CINEMARATE',logoutTitle:'Вийти з акаунта?',logoutQuestion:'Ви впевнені, що хочете вийти з акаунта?',staySignedIn:'Ні, залишитися',confirmSignOut:'Так, вийти',logoutFailed:'Не вдалося вийти. Спробуйте ще раз.'
  };
  const originalText=new WeakMap();
  const renderedText=new WeakMap();
  const originalAttributes=new WeakMap();
  const renderedAttributes=new WeakMap();
  const englishToUkrainian={};
  const hasCyrillic=value=>/[А-Яа-яІіЇїЄєҐґ]/.test(value);
  const hasLatin=value=>/[A-Za-z]/.test(value);
  for(const [key,value] of Object.entries(words)){
    if(!hasCyrillic(key)&&hasLatin(key)&&key!==value&&hasCyrillic(value)){
      englishToUkrainian[key]=value;
      delete words[key];
    }
  }
  const englishCounts=Object.values(words).reduce((counts,value)=>{counts[value]=(counts[value]||0)+1;return counts;},{});
  for(const [uk,en] of Object.entries(words))if(uk!==en&&englishCounts[en]===1)englishToUkrainian[en]=uk;
  Object.assign(englishToUkrainian,{
    'Watchlist':'Список перегляду','My Watchlist':'Мій список перегляду','WATCHLIST':'СПИСОК ПЕРЕГЛЯДУ','Loading your Watchlist…':'Завантажуємо список перегляду…','Watchlist — CinemaRate':'Список перегляду — CinemaRate','Open Watchlist':'Відкрити список перегляду',
    'Sign out':'Вийти','Yes, sign out':'Так, вийти','My profile':'Мій профіль','Manage CinemaRate':'Керування','CinemaRate administration':'Керування CinemaRate','Mark all as read':'Прочитати всі','Mark every notification as read':'Позначити всі прочитаними','Choose a type':'Оберіть тип','Type selection':'Вибір типу','Search':'Шукати','Search titles':'Пошук','releases':'релізи','Already have an account?':'Уже маєш акаунт?','Do you already have an account?':'Вже маєте акаунт?','Action':'Бойовик'
  });
  Object.assign(englishToUkrainian,{
    'Release calendar':'Календар прем’єр','Edit':'Редагувати','TV series':'Серіал','Access denied':'Доступ заборонено','All':'Усі',
    'Search titles':'Пошук тайтла','Dates from official announcements':'Дати з офіційних анонсів','Hide':'Приховати','Stills':'Кадри з фільму',
    'Check the highlighted fields.':'Перевірте позначені поля.','Loading reviews…':'Завантажуємо відгуки…',
    'Could not connect to the server. Please try again.':'Не вдалося зв’язатися із сервером. Спробуйте ще раз.',
    'Add to Watchlist':'Додати до списку перегляду','Sign in →':'Увійти →','Only an administrator can manage roles.':'Керування ролями доступне лише адміністратору.',
    'Title name':'Назва тайтла','Choose a title':'Оберіть тайтл','Enter a valid new email address.':'Вкажіть коректну нову адресу електронної пошти.',
    'Profile photo saved.':'Аватар збережено.','Title added to your Watchlist.':'Тайтл додано до списку перегляду.',
    'Title removed from your Watchlist.':'Тайтл прибрано зі списку перегляду.',
    'Password changed. Sign in with your new password.':'Пароль змінено. Увійдіть із новим паролем.',
    'Calendar view':'Вигляд календаря','Days of the month':'Дні місяця','Filter by title type':'Фільтр за типом тайтлу','Releases on selected day':'Релізи вибраного дня'
  });
  const validLanguage=value=>value==='en'?'en':'uk';
  let language='uk';
  try{language=validLanguage(localStorage.getItem('cinemarate-language')||'uk');}catch{}
  const pageLanguage=validLanguage(document.documentElement.getAttribute('lang')||'uk');
  const hasOwn=(object,key)=>Object.prototype.hasOwnProperty.call(object,key);
  function sourceLanguage(value,fallback=pageLanguage){
    const text=String(value||'').trim();
    if(hasCyrillic(text))return 'uk';
    if(hasLatin(text))return 'en';
    const hasUkrainian=hasOwn(words,text);
    const hasEnglish=hasOwn(englishToUkrainian,text);
    if(hasUkrainian&&!hasEnglish)return 'uk';
    if(hasEnglish&&!hasUkrainian)return 'en';
    if(hasUkrainian&&hasEnglish)return fallback;
    return fallback;
  }
  function translateFromSource(value,source){
    const text=String(value||'').trim();
    const translated=source==='uk'
      ?(language==='en'?words[text]:text)
      :(language==='uk'?englishToUkrainian[text]:text);
    return translated?String(value).replace(text,translated):value;
  }
  function translateText(node){
    if(node.parentElement?.closest('[translate="no"]'))return;
    const current=node.nodeValue;
    if(!originalText.has(node))originalText.set(node,{value:current,source:sourceLanguage(current,pageLanguage)});
    else if(renderedText.has(node)&&current!==renderedText.get(node))originalText.set(node,{value:current,source:sourceLanguage(current,language)});
    const original=originalText.get(node);if(!original.value.trim())return;
    const next=translateFromSource(original.value,original.source);
    renderedText.set(node,next);
    if(node.nodeValue!==next)node.nodeValue=next;
  }
  const attributeNames=['placeholder','aria-label','title','alt'];
  function translateElement(element){
    if(!(element instanceof Element)||element.closest('[translate="no"]'))return;
    let saved=originalAttributes.get(element);if(!saved){saved={values:{},sources:{}};originalAttributes.set(element,saved);}
    let rendered=renderedAttributes.get(element);if(!rendered){rendered={};renderedAttributes.set(element,rendered);}
    for(const name of attributeNames){
      if(!element.hasAttribute(name))continue;
      const current=element.getAttribute(name);
      if(!(name in saved.values)||(name in rendered&&current!==rendered[name])){saved.values[name]=current;saved.sources[name]=sourceLanguage(current,pageLanguage);}
      const original=saved.values[name];const next=translateFromSource(original,saved.sources[name]);
      rendered[name]=next;
      if(next!==current)element.setAttribute(name,next);
    }
  }
  function translateTree(root=document.body){
    if(!root)return;
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    let node;while((node=walker.nextNode()))translateText(node);
    if(root instanceof Element)translateElement(root);
    root.querySelectorAll?.('*').forEach(translateElement);
  }
  function special(key){const value=keyed[key];if(!value)return key;return language==='en'?(words[value]||value):value;}
  function translate(value){if(typeof value!=='string')return value;return language==='en'?(words[value]||value):(englishToUkrainian[value]||value);}
  function titleName(item){return language==='en'?(item?.title||item?.ukTitle||''):(item?.ukTitle||item?.title||'');}
  function titleDescription(item){return language==='en'?(item?.descriptionEn||item?.description||''):(item?.description||'');}
  function notificationMessage(entry){
    const message=String(entry?.message||'');
    if(language!=='en')return message;
    if(typeof entry?.messageEn==='string'&&entry.messageEn.trim())return entry.messageEn;
    const title=window.CinemaCatalog?.find(item=>item.id===entry?.titleId);
    const name=title?.title||title?.ukTitle||'';
    if(message.includes('додано трейлер'))return name?`A trailer was added for “${name}”.`:'A new trailer was added.';
    const release=message.match(/^Сьогодні виходить «[^»]+» — (.+)\.$/);
    if(release){
      const labels={'прем’єра у кіно':'the theatrical release','прем’єра серіалу':'the series premiere','прем’єра японського телеефіру':'the Japanese TV premiere','прем’єра аніме · день не оголошено':'the anime premiere (date to be announced)'};
      return `${name?`“${name}”`:'A title'} is out today — ${labels[release[1]]||release[1]}.`;
    }
    return words[message]||message;
  }
  function notificationSubject(entry) {
    return (language === 'en' ? entry.subjectEn : entry.subject) || entry.subject || '';
  }
  function notificationKind(entry) {
    const kind = entry.kind || (entry.eventKey?.startsWith('release:') ? 'release' : entry.eventKey?.startsWith('trailer-added:') ? 'trailer' : '');
    const label = { release: 'Реліз', trailer: 'Новий трейлер', schedule: 'Зміна дати', 'site-update': 'Оновлення сайту' }[kind];
    return label ? translate(label) : '';
  }
  function apply(){
    document.documentElement.lang=language;
    document.documentElement.dataset.language=language;
    const titleText=document.querySelector('title');if(titleText){if(!titleText.dataset.originalTitle)titleText.dataset.originalTitle=titleText.textContent;titleText.textContent=translateFromSource(titleText.dataset.originalTitle,pageLanguage);}
    const metaDescription=document.querySelector('meta[name="description"]');if(metaDescription){if(!metaDescription.dataset.originalDescription)metaDescription.dataset.originalDescription=metaDescription.content;metaDescription.content=translateFromSource(metaDescription.dataset.originalDescription,pageLanguage);}
    translateTree();
    const selector=document.querySelector('#site-language');if(selector)selector.value=language;
    document.dispatchEvent(new CustomEvent('cinemarate:language',{detail:{language,locale:language==='en'?'en-US':'uk-UA'}}));
  }
  function setLanguage(value){
    language=validLanguage(value);try{localStorage.setItem('cinemarate-language',language);}catch{}
    apply();
  }
  function addSelector(){
    const actions=document.querySelector('.header-actions');if(!actions||document.querySelector('#site-language'))return;
    const label=document.createElement('label');label.className='language-switch';label.setAttribute('aria-label','Мова');
    const select=document.createElement('select');select.id='site-language';select.setAttribute('aria-label','Мова сайту');
    select.append(new Option('UA','uk'),new Option('EN','en'));select.value=language;select.addEventListener('change',()=>setLanguage(select.value));
    label.append(select);actions.append(label);
  }
  function t(key,fallback){const value=special(key);return value===key&&fallback?fallback:value;}
  Object.defineProperties(window,{CinemaI18n:{value:{get language(){return language;},get locale(){return language==='en'?'en-US':'uk-UA';},setLanguage,t,translate,titleName,titleDescription,notificationMessage,notificationSubject,notificationKind,apply,translateTree},configurable:true}});
  addSelector();apply();
  new MutationObserver(records=>{
    for(const record of records){
      if(record.type==='characterData')translateText(record.target);
      else if(record.type==='attributes')translateElement(record.target);
      else record.addedNodes.forEach(node=>{if(node.nodeType===Node.TEXT_NODE)translateText(node);else if(node.nodeType===Node.ELEMENT_NODE)translateTree(node);});
    }
  }).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributeNames});
})();
