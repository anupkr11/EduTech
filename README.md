# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## React Skill Lab local demo

Place the backend checkout in ../backend (or set BACKEND_DIR). Set JWT_SECRET to a local secret, optionally set GROQ_API_KEY for personalized follow-ups, and run docker compose up --build from this frontend folder. Open http://localhost:5173, register, then open Dashboard → React Skill Lab. Without Groq the instructor follow-up is used. Checkout is optional. Attempts persist in the Mongo volume.


To use MongoDB already running on Windows with Docker Desktop, set JWT_SECRET and run this from the frontend directory:

    docker compose --env-file ../backend/.env -p edulearn -f compose.yaml -f compose.host.yaml up -d --build

This connects the API to the edulearn database at host.docker.internal:27017. The bundled MongoDB volume is separate. Use the same file flags with down to stop the app.
Stripe demo checkout uses STRIPE_SECRET_KEY (test mode only) from the backend environment. For temporary previews set CHECKOUT_ORIGINS to the exact HTTPS origin before starting Compose. Separate multiple origins with commas.
