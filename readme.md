# ChocAn Simulator

Providers validate members and record services; managers maintain records and generate reports, EFT files, and automatic weekly batches.
Start Docker Desktop, use Node.js 22+, and create a local `.env` with these settings before running the commands below.

```dotenv
PGUSER=admin
PGPASSWORD=admin
PGHOST=localhost
PGPORT=5432
PGDATABASE=app_db
SESSION_SECRET=replace-with-your-own-local-secret
REPORT_TIMEZONE=America/Los_Angeles
```

```bash
npm install
docker compose up -d db
npm start
```

**App:** http://localhost:3000

| Demo role | Username | Password |
| --- | --- | --- |
| Manager | `huylee3` | `manager` |
| Provider | `Sweet Recovery Center` | `password` |

**Tests:** `npm test`

**Weekly schedule:** Friday 00:00, America/Los_Angeles; previous Friday–Thursday; app and database running

**Scheduler code:** `services/weekly-reports.js`
