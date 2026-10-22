# BridgeSpeak

Web-based AI Filipino Sign Language (FSL) translator. React + Vite + Tailwind CSS front-end, designed to talk to a Python/Flask API that serves the trained GRU (sign videos) and SVM (fingerspelled letters) models.

## Run it

```bash
npm install
cp .env.example .env     # then edit the values
npm run dev              # http://localhost:5173
npm run build            # type-check + production build into dist/
```

Requires Node 22+.

## Project structure

```
public/            logo.png (hand mark, transparent) and favicon
src/
  components/      Navbar, Footer, Layout, Logo, AuthCard, ProtectedRoute, Spinner
  context/         AuthContext (current user)
  data/signs.ts    dataset facts, letters, sign list, evaluation metrics
  pages/           Home, Translate, About, Login, SignUp, History, NotFound
  services/
    api.ts         calls the Flask API (demo results when no API is configured)
    auth.ts        PLACEHOLDER login/sign-up (swap for Supabase)
    history.ts     PLACEHOLDER history storage (swap for a Supabase table)
  types.ts
```

## Connecting the Flask API

Set `VITE_API_URL` in `.env` (for example `http://localhost:5000`). With no value, the Translate page runs in demo mode and shows placeholder results with a visible "Demo result" notice.

| Endpoint | Request | Model |
| --- | --- | --- |
| `POST /predict-video` | multipart form, field `file` (video) | GRU on FSL-105 |
| `POST /predict-letter` | multipart form, field `file` (image) | SVM on the FSL letter dataset |

Response (confidence values are probabilities from 0 to 1):

```json
{
  "sign": "Kamusta",
  "category": "Greetings",
  "confidence": 0.94,
  "alternatives": [{ "sign": "Hello", "confidence": 0.04 }],
  "explanation": "Short plain-language note"
}
```

`category`, `alternatives` and `explanation` are optional. On errors return a non-2xx status with `{ "error": "message" }`. The Flask app needs CORS enabled for the front-end origin (for example `flask-cors`).

## Adding Supabase later

Only two files need to change; the rest of the app keeps working:

- `src/services/auth.ts`: replace the placeholder with `supabase.auth` calls (the comments in the file show which).
- `src/services/history.ts`: replace the localStorage store with a `translations` table (`id`, `user_id`, `created_at`, `mode`, `sign`, `category`, `confidence`).

The current auth is a placeholder: it accepts any email and password and does not verify anything.

## Things to fill in

- `src/data/signs.ts`: `SIGNS_BY_CATEGORY` is placeholder text from the original design. Replace it with the real class labels and categories from FSL-105's `labels.csv`.
- `src/data/signs.ts`: `METRICS` is empty. Add accuracy, precision, recall and F1 once the models are tested.
