# F1 Stats

Web app per consultare calendario e classifiche della Formula 1 (dati OpenF1, stagioni 2023-2026).

## Avvio
    npm install
    npm run dev      # sviluppo su http://localhost:5173
    npm run build    # build di produzione in dist/

## Deploy
Vercel o Netlify: collega il repository, build `npm run build`, cartella `dist`.
Le regole di rewrite per le route sono già in `vercel.json` e `public/_redirects`.
