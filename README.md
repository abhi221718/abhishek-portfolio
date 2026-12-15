# Abhishek Sharma Portfolio

## Run locally

1. Install Node.js 20 or newer.
2. Optional: copy `.env.example` to `.env` and add a private Gemini API key to enable AI chat. The rest of the site runs without it.
3. Run `npm start`, then open `http://127.0.0.1:4173`.

Create a Gemini API key at <https://aistudio.google.com/apikey>. Never put the key in frontend files or commit `.env`.

## GitHub Pages

Pushing to `main` deploys the static portfolio with GitHub Actions. GitHub Pages does not run the Node.js Gemini API server, so AI chat replies need a separately hosted Node backend and private API key.

## License

Original portfolio code and materials are reserved to Abhishek Sharma; see `LICENSE`. Third-party materials remain subject to their own licenses and terms.
