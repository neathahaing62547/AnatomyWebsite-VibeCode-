# Anatomy 3D Learning Platform

## Stack

- Laravel 13 API
- Vue 3 + Vite
- Three.js
- PostgreSQL
- Vue I18n for English, Khmer, and French

## Applications

- `backend/`: Laravel REST API and PostgreSQL migrations
- `frontend/`: Vue application and Three.js viewer

## Local setup

### Backend

```powershell
cd backend
composer install --no-scripts
copy .env.example .env
php artisan key:generate
```

Create a PostgreSQL database named `anatomy`, set `DB_USERNAME` and `DB_PASSWORD` in `.env`, then run:

```powershell
php artisan migrate:fresh --seed
php artisan serve
```

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

Set `VITE_API_URL` in `frontend/.env` if the Laravel API is not available at `http://127.0.0.1:8000/api/v1`.

## Interactive anatomy viewer

The Dashboard includes the Open Anatomy 3D viewer in the existing Vue application. Its male and female GLB models are served locally from `frontend/public/models/anatomy/`; the viewer uses the existing Three.js dependency and the Dashboard's existing `/dashboard` route. It supports model rotation, zoom, system visibility, structure selection, highlighting, and exploded views.

The models and adapted structure catalogue are licensed under CC BY 4.0. Preserve the credit and licence details in `THIRD_PARTY_NOTICES.md` when redistributing the application.
