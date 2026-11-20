# ChocAn Frontend

**Kalab · November 19, 2026**

The Manager interface is built with sample data, and the shared Express setup and landing page are ready. Here’s what’s left to add for the Provider section.

## What we’re using

We use **Node.js and Express** to run the server, **EJS** to build pages from HTML and supplied data, and **CSS** for styling. Express renders `.ejs` files on the server and sends the resulting HTML to the browser.

## Project folders

| File or folder | What it does |
| --- | --- |
| `index.js` | Starts Express, configures EJS and static files, and connects the route groups. |
| `pages/` | Plain HTML pages: the landing page and login forms. |
| `views/manager/` | Manager `.ejs` pages, grouped into members, providers, services, reports, and EFT. |
| `views/manager/partials/` | Reusable EJS pieces, such as the shared Manager sidebar. |
| `routes/manager/` | Handles Manager page requests and form submissions, then renders the matching views. |
| `public/` | Browser assets; our shared and dashboard CSS lives in `public/style/`. |
| `data/` | Fictional members, providers, services, and service records for testing the interface. |
| `services/` | Shared report calculations, including consultation counts and fee totals. |
| `utils/` | Reusable helpers, currently CSV formatting for downloads. |
| `docs/images/` | Dashboard reference images. |

The Manager screens cover record management, reports, and EFT previews. Form changes are currently previews; the backend team will connect saving later.

## Provider setup

| What to add | Where it goes |
| --- | --- |
| Dashboard and Provider `.ejs` pages | `views/provider/` |
| Routes for your pages | `routes/provider/index.js` |
| Provider styles | `public/style/provider-dashboard.css` |
| Any extra sample data | `data/` |

Connect your router in the main `index.js` under `/provider`, and update the Provider login form to submit to `/provider/login`.

Use `docs/images/Provider Dashboard.png` and the assignment requirements as your guide. The Manager pages offer examples of forms, tables, and navigation, and you can reuse the existing sample data.

The backend team will connect authentication and database operations later.

## Run locally

```bash
npm install
npm start
```

Open **http://localhost:3000**.
