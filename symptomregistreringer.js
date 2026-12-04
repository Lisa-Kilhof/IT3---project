import { pool } from "./patients.js";

// Henter smerteregistreringer fra databasen, eventuelt filtreret efter patientens ID
export async function hentSymptomregistreringer(patientId = null) {

// Henter registreringerne og tilhørende patientoplysninger fra databasen
    const resultat = await pool.query(
        `SELECT
            s.id,
            s.patient_id,
            s.smertetype,
            s.beskrivelse,
            s.smerteniveau,
            s.dato,
            s.smertetyper,
            s.smertelokation,
            s.starttid,
            s.slutdato,
            s.sluttid,
            s.igangvaerende,
            s.anden_smertetype_beskrivelse,
            p.navn AS patient_navn
         FROM symptomregistreringer AS s
         JOIN patients AS p ON s.patient_id = p.id
         WHERE ($1::integer IS NULL OR s.patient_id = $1::integer)
         ORDER BY s.dato DESC, s.id DESC`,
        [patientId]
    );
// Returnerer de hentede registreringer
    return resultat.rows;
}
// Opretter en ny smerteregistrering med de modtagne oplysninger
export async function opretSymptomregistrering(data) {

// Udtrækker oplysningerne fra den modtagne registrering
    const {
        patient_id,
        smertetype,
        beskrivelse,
        smerteniveau,
        dato,
        smertetyper,
        smertelokation,
        starttid,
        slutdato,
        sluttid,
        igangvaerende,
        anden_smertetype_beskrivelse
    } = data;

// Indsætter smerteregistreringen i symptomregistreringer-tabellen
    const resultat = await pool.query(
        `INSERT INTO symptomregistreringer (
            patient_id,
            smertetype,
            beskrivelse,
            smerteniveau,
            dato,
            smertetyper,
            smertelokation,
            starttid,
            slutdato,
            sluttid,
            igangvaerende,
            anden_smertetype_beskrivelse
        )
        VALUES (
            $1, $2, $3, $4, $5, $6,
            $7, $8, $9, $10, $11, $12
        )
        RETURNING *`,
        [
            patient_id,
            smertetype,
            beskrivelse,
            smerteniveau,
            dato,
            smertetyper,
            smertelokation,
            starttid,
            slutdato,
            sluttid,
            igangvaerende,
            anden_smertetype_beskrivelse || null
        ]
    );
// Returnerer den nyoprettede registrering
    return resultat.rows[0];
}