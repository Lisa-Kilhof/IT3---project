import pg from "pg";

const { Pool } = pg;

const pool = new Pool({
    connectionString: process.env.DATABASE_URL
});

pool.on("error", (err) => {
    console.error("Uventet fejl i databaseforbindelsen:", err);
});

// Finder en bruger og henter patientens navn fra Neon.
export async function findBruger(brugernavn) {
    const result = await pool.query(
        `SELECT
            b.*,
            p.navn AS patient_navn
         FROM brugere b
         LEFT JOIN patients p ON p.id = b.patient_id
         WHERE b.brugernavn = $1`,
        [brugernavn]
    );

    return result.rows[0];
}