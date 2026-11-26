# ChocAn Frontend

**Kalab · November 19, 2026**

The Manager templates, shared Express setup, and landing page are ready for backend integration. Here’s what’s left to add for the Provider section.

## What we’re using

We use **Node.js and Express** to run the server, **EJS** to build pages from HTML and supplied data, and **CSS** for styling. Express renders `.ejs` files on the server and sends the resulting HTML to the browser.

## Project folders

| File or folder | What it does |
| --- | --- |
| `index.js` | Starts Express, configures EJS and static files, and connects the route groups. |
| `pages/` | Plain HTML pages: the landing page and login forms. |
| `views/manager/` | Manager `.ejs` pages, grouped into members, providers, services, reports, and EFT. |
| `views/manager/partials/` | Reusable EJS pieces, such as the shared Manager sidebar. |
| `routes/manager/` | Contains route outlines, page responses, and comments describing the backend work needed. |
| `public/` | Browser assets; our shared and dashboard CSS lives in `public/style/`. |
| `docs/images/` | Dashboard reference images. |

The Manager screens cover record management, reports, and EFT layouts. Data-dependent routes are handoff outlines and will not work until the backend team supplies the documented variables and processing. Weekly Reports is still pending.

## Provider setup

| What to add | Where it goes |
| --- | --- |
| Dashboard and Provider `.ejs` pages | `views/provider/` |
| Routes for your pages | `routes/provider/index.js` |
| Provider styles | `public/style/provider-dashboard.css` |

Connect your router in the main `index.js` under `/provider`, and update the Provider login form to submit to `/provider/login`.

Use `docs/images/Provider Dashboard.png` and the assignment requirements as your guide. The Manager pages offer examples of forms, tables, and navigation.

The backend team will connect authentication and database operations later.

## Run locally

```bash
npm install
npm start
```

Open **http://localhost:3000**.
