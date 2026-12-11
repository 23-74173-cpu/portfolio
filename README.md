# portfolio

# John Eduard De Villa — Portfolio

A responsive five-page portfolio presenting work in backend development, data engineering, analytics, and embedded systems. The app is built with React, TypeScript, Vite, React Router, and the project's existing motion tooling.

## Run locally

```sh
npm install
npm run dev
```

The Vite server prints the local URL when it starts.

## Pages

- `/` — introduction, selected projects, specialties, education, and résumé action.
- `/projects` — LayRate, HILOM EHR, CHS SC · UIM, and selected additional projects.
- `/experience` — development contributions and grouped technical skills.
- `/about` — professional background, education, and credentials.
- `/contact` — verified email, GitHub, LinkedIn, and résumé links.

## Project notes

- **LayRate** is an offline system hosted on Raspberry Pi 5 with Arduino Uno R3, one DHT22, and one IR break-beam pair at a single egg collection slot. Remaining sections are manually logged. Forecasting work uses XGBoost and SARIMA.
- **HILOM EHR** uses React, Node.js, Express, MySQL, and Docker. Its technical scope includes a 28+ table schema, audit logging, field-level AES-256-GCM encryption, and PII sanitization.
- **CHS SC · UIM** supports committee-scoped document management and requests with role-based access and multi-level approval workflows.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run build` | Type-check and create a production build |
| `npm run lint` | Run Oxlint |
| `npm run qa` | Run the Playwright responsive and interaction checks; start the dev server first |

The portrait (`public/PixProfilePic.*`), personal mark (`public/jedv-mark.svg`), credentials, and résumé are reused from the original portfolio source. The original source directory was not modified.
