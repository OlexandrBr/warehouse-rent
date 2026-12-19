# Система оренди складських приміщень

Командний проєкт IT Step «Командний проєкт з веброзробки».

**Команда:** Олександр Брузгін (тімлід, бекенд, фронтенд-каркас, дизайн, 3D, адмінка), Микола (каталог, обране, порівняння), Даниїл (кабінет орендаря, перепустка з QR, автотести), Ілля (сторінка приміщення, профіль, документація).

## Про проєкт

«СкладОренда» — сайт для оренди приміщень на одній охоронюваній базі: 10 боксів, склад і офіс. Раніше заявки приймали телефоном і вели в таблицях, тому тут усе в одному місці:

- **орендар** дивиться базу в 3D, обирає приміщення в каталозі, подає заявку онлайн, бачить свої договори та рахунки й оплачує їх в кабінеті;
- **адміністратор** розглядає заявки (при схваленні договір і рахунки створюються автоматично), керує приміщеннями та користувачами, дивиться статистику.

## Технології

- **Клієнт:** React 18, Vite, Tailwind CSS 4, React Router, Three.js (`@react-three/fiber`, `drei`) для 3D-бази
- **Сервер:** Node.js, Express
- **База даних:** SQLite (`better-sqlite3`)
- **Авторизація й файли:** JWT, bcrypt (`bcryptjs`), Multer для фото приміщень

## Запуск

Потрібен Node.js 20+.

```bash
# 1. Сервер
cd server
npm install
cp .env.example .env     # на Windows: copy .env.example .env
npm run seed             # створює базу з тестовими даними
npm run dev              # http://localhost:5000
npm test                 # автотести сервера

# 2. Клієнт (у другому терміналі)
cd client
npm install
npm run dev              # http://localhost:5173
```

Тестові акаунти:

| Роль | Email | Пароль |
|---|---|---|
| Адмін | admin@sklad.ua | admin123 |
| Орендар | user@sklad.ua | user123 |

## Скриншоти

| Каталог | Сторінка приміщення |
|---|---|
| ![Каталог](docs/catalog.png) | ![Сторінка приміщення](docs/unit-page.png) |

| Профіль |
|---|
| ![Профіль](docs/profile.png) |

## Структура

```
server/
  src/index.js            точка входу, підключення роутів
  src/db.js               SQLite, створення таблиць
  src/seed.js             тестові дані
  src/middleware/auth.js  перевірка JWT і ролі admin
  src/routes/auth.js      реєстрація, вхід, профіль, зміна пароля
  src/routes/units.js     приміщення (CRUD + фільтри + схожі)
  tests/api.test.js       автотести API (npm test)
client/
  src/api.js              функція api() для запитів
  src/context/AuthContext.jsx  поточний користувач, login/logout
  src/components/ui.jsx   Button, Input, Select, Card, Badge...
  src/components/Layout.jsx    шапка і футер
  src/pages/Catalog.jsx   ЗРАЗКОВА сторінка
  src/pages/UnitPage.jsx  сторінка приміщення (/units/:id)
  src/pages/Profile.jsx   профіль і зміна пароля (/profile)
  src/pages/Cabinet.jsx   кабінет орендаря (/cabinet)
docs/                     скриншоти для README
```

## Що вже працює

- `POST /api/auth/register`, `POST /api/auth/login`, `GET/PUT /api/auth/me`
- `GET /api/units` (фільтри `type`, `status`, `minArea`, `maxArea`, `maxPrice`), `GET /api/units/:id`
- `POST/PUT/DELETE /api/units/:id` — тільки адмін, фото через `multipart/form-data` (поле `photo`)
- `GET /api/units/:id/similar` — до 3 вільних приміщень того ж типу, крім поточного
- `PUT /api/auth/password` — зміна пароля, тіло `{ oldPassword, newPassword }` (потрібен токен; помилки — 400)
- `POST /api/requests`, `GET /api/requests/my`, `GET /api/requests` (адмін), `PUT /api/requests/:id/approve`, `PUT /api/requests/:id/reject`
- При схваленні заявки автоматично створюється договір, рахунки на кожен місяць, приміщення стає «Зайняте»
- `PUT /api/requests/:id/cancel` — орендар скасовує свою нову заявку
- `GET /api/contracts/my`, `GET /api/contracts/:id/pass` (дані для перепустки з QR), `GET /api/invoices/my`, `PUT /api/invoices/:id/pay`
- `GET /api/favorites`, `POST/DELETE /api/favorites/:unitId` — обране
- `GET /api/users`, `PUT /api/users/:id/block`, `GET /api/stats` — тільки адмін
- Сторінки: головна з 3D-базою, каталог з фільтрами, вхід, реєстрація, форма заявки (`components/RequestForm.jsx`), сторінка приміщення `/units/:id` зі схожими приміщеннями, профіль `/profile` зі зміною імені, телефону й пароля, кабінет орендаря `/cabinet` з перепусткою (QR), обране, порівняння, адмінка

## Хто що робив

- **Олександр Брузгін** — тімлід: сервер і API, база даних, авторизація, заявки, договори та рахунки; каркас фронтенду, дизайн сайту, 3D-база з Blender, адмін-панель; Trello-дошка, перевірка і прийняття Pull Request.
- **Микола** — каталог приміщень: пошук, сортування, фільтри, обране й порівняння.
- **Даниїл** — кабінет орендаря (заявки, договори, оплата рахунків), електронна перепустка з QR-кодом, автотести сервера.
- **Ілля** — сторінка приміщення (`/units/:id`) з блоком «Схожі приміщення», профіль зі зміною пароля, документація (цей README).

## Як робити свою сторінку

1. Створи файл у `client/src/pages/`, наприклад `UnitDetails.jsx`.
2. Подивись `Catalog.jsx` — роби так само: `useState`, `useEffect`, `api(...)`.
3. Використовуй тільки компоненти з `components/ui.jsx` (кнопки, поля, картки), свої кольори не вигадуй.
4. Додай маршрут в `App.jsx` (там є коментар, куди саме).

## Правила Git

- У `main` напряму не пушимо.
- Гілка на кожну задачу: `feature/us-18-unit-page`.
- Коміти: `US-18: сторінка приміщення`.
- Готово → Pull Request → тімлід перевіряє і мержить → картку в Trello переносимо в In Review / Done.
