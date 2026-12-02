import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "node:path";

import { hentPatienter } from "./patients.js";
import {
    hentSymptomregistreringer,
    opretSymptomregistrering
} from "./symptomregistreringer.js";

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
// Serverer statisk indhold fra public-mappen, hvis vi ikke kører på Vercel
app.use(express.static(path.join(import.meta.dirname, "public")));


// GET: Hent alle patienter fra Neon
app.get("/api/patients", async (req, res) => {
    try {
        const patienter = await hentPatienter();
        res.status(200).json(patienter);
    } catch (fejl) {
        console.error("Fejl ved hentning af patienter:", fejl);
        res.status(500).json({ error: "serverfejl" });
    }
});

// GET: Hent smerteregistreringer
// Kan filtreres på patient_id, fx /api/symptomregistreringer?patient_id=1
app.get("/api/symptomregistreringer", async (req, res) => {
    try {
        const patientId = req.query.patient_id
            ? Number(req.query.patient_id)
            : null;

        if (patientId !== null &&
            (!Number.isInteger(patientId) || patientId <= 0)) {
            return res.status(400).json({
                error: "Ugyldigt patient_id"
            });
        }

        const registreringer =
            await hentSymptomregistreringer(patientId);

        res.status(200).json(registreringer);
    } catch (fejl) {
        console.error("Fejl ved hentning af registreringer:", fejl);
        res.status(500).json({ error: "serverfejl" });
    }
});


// POST: Opret en ny smerteregistrering
app.post("/api/symptomregistreringer", async (req, res) => {
    try {
        const data = req.body ?? {};

        // Henter patientens ID fra login.
        const patientId = Number(data.patient_id);

        // Kontrollerer, at registreringen tilhører en gyldig patient.
        if (!Number.isInteger(patientId) || patientId <= 0) {
            return res.status(400).json({
                error: "Ugyldigt patient_id"
            });
        }

        // Smerteniveau er valgfrit.
        // Hvis feltet er tomt, gemmes NULL.
        const niveau =
            data.smerteniveau === null ||
            data.smerteniveau === undefined ||
            data.smerteniveau === ""
                ? null
                : Number(data.smerteniveau);

        // Kontrollerer kun smerteniveau, hvis der er angivet en værdi.
        if (
            niveau !== null &&
            (!Number.isInteger(niveau) || niveau < 0 || niveau > 10)
        ) {
            return res.status(400).json({
                error: "Ugyldigt smerteniveau"
            });
        }

        // Henter smertetyperne, hvis patienten har valgt nogen.
        const smertetyper = Array.isArray(data.smertetyper)
            ? data.smertetyper
            : [];

        // Tomme felter omdannes til NULL.
        const tomEllerNull = vaerdi =>
            vaerdi === null || vaerdi === undefined || vaerdi.trim() === ""
                ? null
                : vaerdi.trim();

        // Kontrollerer, om smerterne stadig er i gang.
        const igangvaerende = data.igangvaerende === true;

        // Opretter registreringen i databasen.
        const nyRegistrering = await opretSymptomregistrering({
            patient_id: patientId,
            smertetype: tomEllerNull(smertetyper.join(", ")),
            beskrivelse: tomEllerNull(data.beskrivelse),
            smerteniveau: niveau,
            dato: tomEllerNull(data.dato),
            smertetyper: smertetyper,
            smertelokation: tomEllerNull(data.smertelokation),
            starttid: tomEllerNull(data.starttid),
            slutdato: tomEllerNull(data.slutdato),
            sluttid: tomEllerNull(data.sluttid),
            igangvaerende: igangvaerende,
            anden_smertetype_beskrivelse:
                tomEllerNull(data.anden_smertetype_beskrivelse)
        });

        res.status(201).json(nyRegistrering);

    } catch (fejl) {
        console.error("Fejl ved oprettelse af registrering:", fejl);
        res.status(500).json({ error: "serverfejl" });
    }
});


// 404: Ukendt rute
app.use((req, res) => {
    res.status(404).json({ error: "not found" });
});

// Start serveren
if (!process.env.VERCEL) {
app.listen(PORT, () => {
    console.log(`Serveren kører på port ${PORT}`);
});
}
export default app;