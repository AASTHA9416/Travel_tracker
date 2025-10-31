# Family Travel Tracker

A Node.js (Express) app to track visited countries by users, using PostgreSQL for persistent storage. Frontend rendering is via EJS templates.

## Setup

### 1. Clone the repository
```
git clone <repo_url>
cd <project_dir>
```

### 2. Install dependencies
```
npm install
```

### 3. Configure Environment Variables
Create a `.env` file in the project root with the following content:
```
PORT=3000
DB_USER=postgres
DB_HOST=localhost
DB_NAME=world
DB_PASSWORD=YOUR_PASSWORD
DB_PORT=5432
```

### 4. Start PostgreSQL and create required tables
- Run the SQL in `queries.sql` to set up tables.

### 5. Start the server
```
npm start
```

Go to `http://localhost:3000` in your browser.

there are docker files also
