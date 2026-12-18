# DinoProject Frontend (scaffold)

This folder is a starter scaffold for the DinoProject frontend. It follows the UX/userflow you provided and contains placeholder pages and a small API client to connect to the backend at `http://localhost:5000`.

Quick start (from `frontend/`):

1. Install deps:

```
npm install
```

2. Run dev server:

```
npm run dev
```

Project layout (important files)
- `index.html` — Vite entry
- `src/main.tsx` — React entry
- `src/App.tsx` — router + layout
- `src/pages/*` — pages matching UX flows (Shop, Encyclopedia, Quiz, Custom Builder, etc.)
- `src/lib/api.ts` — small API helper to call backend endpoints

Extend: add `three` / `@react-three/fiber` when implementing the 3D viewer on the Dino Detail page.

## Interface localization

Bundled translations are in `src/locales/`; English is the fallback. The
Settings language selector applies immediately and saves the choice locally.
For signed-in users, it also stores the language in Supabase Auth
`user_metadata.preferred_language`.

To enable translation copy updates without a frontend redeploy:

1. Create a **public** Supabase Storage bucket named `translations`.
2. From the repository root, run `node scripts/export-locales.mjs`.
3. Upload the generated `public/locales/*.json` files to the bucket root,
   retaining names such as `en.json` and `zh-CN.json`.

The frontend fetches the matching public JSON object and validates its keys and
interpolation placeholders against English. If an object is missing or invalid,
the bundled locale is used. Edit and re-upload a JSON object to change existing
copy without code; adding new interface keys still requires updating the
source locale modules and exporting/uploading the files again. These public
files must contain interface text only, never secrets or personal data.

Translation coverage remains incomplete for every listed language; some pages,
feature text, and legal content remain in English. Settings displays this
limitation. Arabic and Urdu set right-to-left document direction.
