import express from "express";
import bodyParser from "body-parser";
import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

// 1. Determine the correct database host
const dbHost = process.env.DOCKER_ENV === 'true' ? process.env.DB_HOST : 'localhost';

const db = new pg.Client({
  user: process.env.DB_USER,
  host: dbHost, // <-- Use the smart variable
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

// Add proper error handling for database connection
db.connect()
  .then(() => {
    console.log(`Successfully connected to PostgreSQL database at ${dbHost}`);
  })
  .catch(err => {
    console.error('Error connecting to the database:', err.message);
    // Log full connection details (except password) for debugging
    console.error('Connection details:', {
      user: process.env.DB_USER,
      host: dbHost, // <-- Use the smart variable
      database: process.env.DB_NAME,
      port: process.env.DB_PORT
    });
  });

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

let currentUserId = 1;

let users = [
  { id: 1, name: "Angela", color: "teal" },
  { id: 2, name: "Jack", color: "powderblue" },
];

async function checkVisisted() {
  const result = await db.query(
    "SELECT country_code FROM visited_countries JOIN users ON users.id = user_id WHERE user_id = $1; ",
    [currentUserId]
  );
  let countries = [];
  result.rows.forEach((country) => {
    countries.push(country.country_code);
  });
  // Remove duplicates using Set to ensure unique country codes
  const uniqueCountries = [...new Set(countries)];
  
  // Log detailed information
  console.log("Raw database result:", result.rows);
  console.log("All country codes:", countries);
  console.log("Unique country codes:", uniqueCountries);
  
  return uniqueCountries;
}

async function getCurrentUser() {
  const result = await db.query("SELECT * FROM users");
  users = result.rows;
  return users.find((user) => user.id == currentUserId);
}

app.get("/", async (req, res) => {
  const countries = await checkVisisted();
  const currentUser = await getCurrentUser();
  
  // Log the countries being sent to frontend
  console.log("Countries being sent to frontend:", countries);
  
  res.render("index.ejs", {
    countries: countries,
    total: countries.length,
    users: users,
    color: currentUser.color,
  });
});
app.post("/add", async (req, res) => {
  const input = req.body["country"];
  const currentUser = await getCurrentUser();

  try {
    const result = await db.query(
      "SELECT country_code FROM countries WHERE LOWER(country_name) LIKE '%' || $1 || '%';",
      [input.toLowerCase()]
    );

    if (result.rows.length === 0) {
      console.log("Country not found");
      res.redirect("/");
      return;
    }

    const data = result.rows[0];
    const countryCode = data.country_code;
    
    try {
      await db.query(
        "INSERT INTO visited_countries (country_code, user_id) VALUES ($1, $2)",
        [countryCode, currentUserId]
      );
      res.redirect("/");
    } catch (err) {
      if (err.code === '23505') { // Unique violation error code
        console.log("Country already visited by this user");
      } else {
        console.log("Database error:", err);
      }
      res.redirect("/");
    }
  } catch (err) {
    console.log("Error finding country:", err);
    res.redirect("/");
  }
});

app.post("/user", async (req, res) => {
  if (req.body.add === "new") {
    res.render("new.ejs");
  } else {
    currentUserId = req.body.user;
    res.redirect("/");
  }
});

app.post("/new", async (req, res) => {
  const name = req.body.name;
  const color = req.body.color;

  const result = await db.query(
    "INSERT INTO users (name, color) VALUES($1, $2) RETURNING *;",
    [name, color]
  );

  const id = result.rows[0].id;
  currentUserId = id;

  res.redirect("/");
});

// Add proper error handling for server startup
app.listen(port, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${port}`);
}).on('error', (err) => {
  console.error('Error starting server:', err.message);
});
