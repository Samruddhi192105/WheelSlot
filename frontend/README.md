# React + Vite

## Google Maps setup

Copy `.env.example` to `.env` and set `VITE_GOOGLE_MAPS_API_KEY`.

In Google Cloud Console:
1. Create or select a project and enable Maps JavaScript API and Places API.
2. Enable billing for the project.
3. Restrict the browser key to your local/production HTTP referrers.
4. Restrict the key to Maps JavaScript API and Places API.

The application continues to work without this key. Managed facilities and availability always come from the WheelSlot backend; external Places results are labeled as external and have unknown availability.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
