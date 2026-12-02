import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "node:path";
import {
    hentPatienter,
    opretPatient
} from "./patients.js";
import {
    hentSymptomregistreringer,
    opretSymptomregistrering
} from "./symptomregistreringer.js";

import session from "express-session";
import bcrypt from "bcryptjs";
import { findBruger } from "./brugere.js";

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false,
        maxAge: 1000 * 60 * 60
    }
}));

// Middleware: Kræver login
function kraevLogin(req, res, next) {

    if (!req.session.bruger) {
        return res.status(401).json({
            error: "Du skal være logget ind"
        });
    }

    next();
}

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
// POST: Opret en ny patient (kræver login)
app.post("/api/patients", kraevLogin, async (req, res) => {
    try {
        const { cpr, navn } = req.body;

        // Kontrollerer obligatoriske felter
        if (!cpr || !navn?.trim()) {
            return res.status(400).json({
                error: "CPR og navn er påkrævet"
            });
        }

        // Opretter patienten i databasen
        const nyPatient = await opretPatient({
            cpr,
            navn: navn.trim()
        });

        res.status(201).json(nyPatient);

    } catch (fejl) {
        console.error("Fejl ved oprettelse af patient:", fejl);
        res.status(500).json({
            error: "serverfejl"
        });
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
app.post("/api/symptomregistreringer", kraevLogin, async (req, res) => {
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
// POST: Log ind
app.post("/api/login", async (req, res) => {
    const { brugernavn, password } = req.body;

<<<<<<< HEAD
    // Kontrollerer om begge felter er udfyldt
    if (!brugernavn || !password) {
        return res.status(400).json({
            error: "Brugernavn og password er påkrævet"
        });
    }

    // Finder brugeren i databasen
    const bruger = await findBruger(brugernavn);

    if (!bruger) {
        return res.status(401).json({
            error: "Forkert brugernavn eller password"
        });
    }

    // Kontrollerer password mod hash
    const passer = await bcrypt.compare(
        password,
        bruger.password_hash
    );

    if (!passer) {
        return res.status(401).json({
            error: "Forkert brugernavn eller password"
        });
    }

    // Gemmer brugeren i sessionen
    req.session.bruger = {
    id: bruger.id,
    brugernavn: bruger.brugernavn,
    rolle: bruger.rolle
};

    res.status(200).json({
        message: "Du er logget ind",
        bruger: req.session.bruger
    });
});
// GET: Hvem er jeg?
app.get("/api/me", (req, res) => {
    if (!req.session.bruger) {
        return res.status(401).json({
            error: "Du er ikke logget ind"
        });
    }

    res.status(200).json({
        bruger: req.session.bruger
    });
});
// POST: Log ud
app.post("/api/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({
                error: "Kunne ikke logge ud"
            });
        }

        res.clearCookie("connect.sid");
        res.status(204).end();
    });
});
=======

>>>>>>> origin/main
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