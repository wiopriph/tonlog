# Публикация Tonlog в Cloudflare Workers + D1

Приложение подготовлено для **Cloudflare Workers**. Email хранятся в D1, в таблице `waitlist`. Автоматическая отправка писем не подключена.

## 1. Установить зависимости и войти в Cloudflare

В терминале, в папке проекта (Node.js 24):

```sh
npm ci
npx wrangler login
```

Откроется браузер для входа в ваш аккаунт Cloudflare. Токены и пароли в код добавлять не нужно.

## 2. Создать базу D1

В панели Cloudflare откройте **Storage & databases → D1 SQL database → Create Database**. Назовите базу **tonlog-waitlist**, затем скопируйте ее **Database ID**.

Альтернатива через терминал:

```sh
npm run db:create
```

Если база уже создана в панели, повторно создавать ее командой не нужно.

В `wrangler.jsonc` замените `00000000-0000-0000-0000-000000000000` на Database ID. Сохраните остальные поля:

```json
{
  "binding": "DB",
  "database_name": "tonlog-waitlist",
  "database_id": "ваш-database-id",
  "migrations_dir": "migrations"
}
```

`DB` — имя подключения, которое использует сервер. Database ID не является секретом. Если вы выбрали другое название базы, измените `database_name` и название в командах `db:*` в `package.json`.

Настройки подключения нужно сохранять в `wrangler.jsonc`: этот файл используется при каждом деплое. Подключение базы только через панель может быть перезаписано следующей публикацией из кода.

## 3. Создать таблицу в настоящей базе

```sh
npm run db:migrate:remote
```

Команда применит `migrations/0001_create_waitlist.sql` в Cloudflare. Подтвердите применение, если Wrangler спросит. Повторный запуск не удаляет заявки: примененные миграции учитываются автоматически.

Можно проверить таблицу в панели: **D1 → tonlog-waitlist → Tables → waitlist**. Если выбранный интерфейс не показывает Tables, откройте Console и выполните `SELECT * FROM waitlist;`.

## 4. Собрать и опубликовать

```sh
npm run build
npm run deploy
```

Wrangler опубликует Worker `tonlog` и покажет адрес `https://tonlog.<ваш-поддомен>.workers.dev`. Свой домен можно подключить в настройках опубликованного Worker.

Перед публикацией проверьте имя `tonlog` в `wrangler.jsonc`: если в вашем аккаунте уже есть Worker с таким именем, деплой обновит его. Для отдельного проекта задайте другое имя.

## 5. Проверить форму

Откройте опубликованный сайт, отправьте свой email и проверьте появление записи в D1. Повторная отправка того же адреса должна оставлять одну запись. Email приводятся к нижнему регистру, сохраняются вместе с датой в UTC и источником `landing`.

Если форма сообщает об ошибке, проверьте:

- В `wrangler.jsonc` указан настоящий Database ID.
- В опубликованном Worker есть D1 binding **DB**, указывающий на нужную базу.
- Миграция была применена с `--remote`, а не только локально.
- После исправления конфигурации выполнены сборка и деплой.

## 6. Supabase: вход, компании, участники

Приложение (`/auth/*`, `/app/*`) хранит данные в Supabase. Этот раздел выполняется один раз.

### 6.1. Проект и схема

Создайте проект в Supabase (регион Singapore ближе всего к Таиланду) и примените миграции из `supabase/migrations`:

```sh
supabase login
supabase link --project-ref <project-ref>
supabase db push
```

### 6.2. Настройки входа

В панели Supabase, раздел **Authentication**:

| Где | Значение |
| --- | --- |
| URL Configuration, Site URL | Адрес сайта, например `https://tonlog.com` |
| URL Configuration, Redirect URLs | `https://tonlog.com/auth/confirm` |
| Sign In / Providers, Email | Confirm email включено, минимальная длина пароля 8 |
| Emails, шаблоны Confirm signup, Invite user, Reset password | Содержимое файлов `supabase/templates/confirmation.html`, `invite.html`, `recovery.html`; темы писем указаны в `supabase/config.toml` |

Шаблоны обязательны: ссылки в них ведут на `/auth/confirm` с параметром `token_hash`, стандартные шаблоны Supabase с приложением не работают.

### 6.3. Почта

Письма уходят через Cloudflare Email Service. Встроенный отправитель Supabase доставляет письма только адресам команды проекта.

1. В Cloudflare: **Compute, Email Service, Email Sending, Onboard Domain**, выберите `tonlog.com`. Cloudflare сам добавит DNS-записи (MX, SPF, DKIM на `cf-bounce`, DMARC если его нет).
2. Создайте API-токен с правом **Email Sending: Edit** (My Profile или Manage Account, API Tokens, Create Custom Token). Токен показывается один раз.
3. В Supabase: **Authentication, Emails, SMTP Settings**, включите Custom SMTP:

| Поле | Значение |
| --- | --- |
| Sender email address | `noreply@tonlog.com` (любой адрес на подключенном домене) |
| Sender name | `Tonlog` |
| Host | `smtp.mx.cloudflare.net` |
| Port number | `465` (порт 587 Cloudflare не поддерживает) |
| Username | `api_token` (именно это слово, не email) |
| Password | API-токен из шага 2 |

На тарифе Workers Free письма доходят только до подтвержденных в Cloudflare адресов, на Workers Paid - до любых. После включения SMTP Supabase ограничивает отправку 30 письмами в час; лимит меняется в **Authentication, Rate Limits**.

Частые ошибки: `535` - неверное имя пользователя или у токена нет права; `550` на отправителе - домен не подключен в аккаунте токена; `550` на получателе - тариф Free и адрес не подтвержден.

### 6.4. Вход через Google

1. В [Google Cloud Console](https://console.cloud.google.com) создайте проект, например "Tonlog".
2. Откройте **Google Auth Platform** (в старом меню - APIs & Services, OAuth consent screen). В Branding укажите название приложения Tonlog, email поддержки и Authorized domains: `tonlog.com` и `<project-ref>.supabase.co`. В блоке App domain заполните Application home page `https://tonlog.com/`, privacy policy link `https://tonlog.com/privacy` и terms of service link `https://tonlog.com/terms`: без ссылки на политику Google не дает опубликовать приложение. В Audience выберите External и нажмите Publish app, иначе войти смогут только добавленные вручную тестовые адреса. Проверка Google не нужна: используются только email и профиль.
3. В **Clients** создайте OAuth client типа Web application:
   - Authorized JavaScript origins: `https://tonlog.com`
   - Authorized redirect URIs: `https://<project-ref>.supabase.co/auth/v1/callback`
4. В Supabase, **Authentication, Sign In / Providers, Google**: включите провайдер, вставьте Client ID и Client Secret, сохраните.

На экране входа Google покажет адрес `<project-ref>.supabase.co`, а не tonlog.com. Свое имя там дает только платный custom domain в Supabase; для запуска это не нужно.

### 6.5. Ключи для Worker

Ключи берутся в Supabase, **Settings, API Keys**. Адрес проекта и publishable-ключ не секретны, их можно хранить в `wrangler.jsonc`:

```json
"vars": {
  "NUXT_PUBLIC_SUPABASE_URL": "https://<project-ref>.supabase.co",
  "NUXT_PUBLIC_SUPABASE_KEY": "sb_publishable_..."
}
```

Secret-ключ нужен серверу только для отправки приглашений. Он задается секретом Worker и в репозиторий не попадает:

```sh
npx wrangler secret put NUXT_SUPABASE_SECRET_KEY
```

Для публикации собирайте командой `npm run build:prod`, а не `npm run build`. Она берет адрес и publishable-ключ из `.env.production` (те же публичные значения, что в `wrangler.jsonc`; файл в Git не попадает) и не подмешивает локальные ключи из `.env`:

```sh
npm run build:prod
npm run deploy
```

### 6.6. Проверка

Зарегистрируйтесь, подтвердите email по ссылке из письма, создайте компанию, пригласите партнера на другой адрес и войдите под ним. Партнер должен видеть компанию, но не раздел "Members".

## Автодеплой из GitHub / GitLab

После добавления репозитория в **Workers & Pages** выберите создание **Worker**, подключите репозиторий и задайте:

| Поле | Значение |
| --- | --- |
| Корневая папка | Корень этого проекта |
| Build command | `npm run build` |
| Deploy command | `npm run deploy` |
| Node.js | `24` (при необходимости переменная сборки `NODE_VERSION=24`) |

Команды `npm run db:migrate:remote` достаточно выполнить из своего терминала перед первым деплоем и затем при добавлении новых миграций. Автодеплой не применяет миграции сам. Изменения Database ID должны попасть в репозиторий до сборки.

Не используйте статический экспорт `nuxt generate`: форме нужен серверный маршрут `/api/waitlist`.

## Локальная разработка

Для локальной D1 не нужен вход в аккаунт и настоящий Database ID:

```sh
npm run db:migrate:local
npm run dev
```

Nuxt подключает локальный эмулятор Cloudflare. Данные сохраняются в `.wrangler/state/v3`, исключенной из Git. Локальная база и настоящая D1 в Cloudflare независимы.

Для проверки именно production-сборки в Workers runtime:

```sh
npm run build
npm run preview
```

Локальный preview обычно доступен на `http://127.0.0.1:8787`. Миграцию `db:migrate:local` нужно выполнить заранее.

Старые заявки из `.data/waitlist` автоматически в D1 не переносятся. Перед удалением старой папки сохраните или импортируйте нужные записи. Пароли, `.dev.vars`, локальная база и `.env` исключены из Git.

## Справка

- [Nuxt на Cloudflare Workers](https://developers.cloudflare.com/workers/framework-guides/web-apps/more-web-frameworks/nuxt/)
- [Создание D1 и подключение к Worker](https://developers.cloudflare.com/d1/get-started/)
- [Миграции D1](https://developers.cloudflare.com/d1/reference/migrations/)
