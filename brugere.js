import pg from "pg";

const { Pool } = pg;

const pool = new Pool({
    connectionString: process.env.DATABASE_URL
});

// Håndterer fejl fra databaseforbindelsen
pool.on("error", (err) => {
    console.error("Uventet fejl i databaseforbindelsen:", err);
});

// Finder en bruger ud fra brugernavn
export async function findBruger(brugernavn) {

// Søger efter brugeren i brugere-tabellen ud fra brugernavnet
    const result = await pool.query(
        "SELECT * FROM brugere WHERE brugernavn = $1",
        [brugernavn]
    );

    return result.rows[0];
}