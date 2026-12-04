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

// Importerer sessionshåndtering og lagring af sessioner i PostgreSQL
import session from "express-session";
import connectPgSimple from "connect-pg-simple";

// Bruges til at sammenligne brugerens adgangskode med den gemte hash
import bcrypt from "bcryptjs";

// Importerer funktionen til at finde en bruger i databasen
import { findBruger } from "./brugere.js";

// Opretter PostgreSQL-sessionstore til Express
const PgSession = connectPgSimple(session);

// Opretter Express-applikationen
const app = express();

// Angiver, at applikationen kører bag en proxy, fx Vercel
app.set("trust proxy", 1);

// Henter portnummeret fra miljøvariablerne eller bruger 3000 lokalt
const PORT = process.env.PORT || 3000;

// Middleware
// Tillader håndtering af requests fra andre origins
app.use(cors());

// Gør det muligt for serveren at modtage JSON-data i requests
app.use(express.json());

// Håndterer login-sessioner og gemmer dem i PostgreSQL
app.use(session({
    store: new PgSession({ conString: process.env.DATABASE_URL }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
        cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: Boolean(process.env.VERCEL),
        maxAge: 1000 * 60 * 60
    }
}));

// Middleware: Kræver login
// Kontrollerer, om brugeren er logget ind, før en beskyttet rute tilgås
function kraevLogin(req, res, next) {

    if (!req.session.bruger) {
        return res.status(401).json({
            error: "Du skal være logget ind"
        });
    }

    next();
}

// Serverer statisk indhold fra public-mappen, hvis vi ikke kører på Vercel - Gør HTML, CSS og JavaScript-filer fra public-mappen tilgængelige
app.use(express.static(path.join(import.meta.dirname, "public")));


// GET: Hent alle patienter fra Neon database (kræver login)
app.get("/api/patients", kraevLogin, async (req, res) => {
    try {
        const patienter = await hentPatienter();    // Henter alle patienter fra databasen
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
app.get("/api/symptomregistreringer", kraevLogin, async (req, res) => {
    try {
// Henter patientens ID fra URL'en, hvis der er angivet et patient_id som query parameter. Hvis ikke, sættes patientId til null
        const patientId = req.query.patient_id
            ? Number(req.query.patient_id)
            : null;
// Kontrollerer, at patient_id er et gyldigt positivt heltal
        if (patientId !== null &&
            (!Number.isInteger(patientId) || patientId <= 0)) {
            return res.status(400).json({
                error: "Ugyldigt patient_id"
            });
        }
// Henter smerteregistreringerne fra databasen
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

        // Kun patienter må oprette egne smerteregistreringer.
        if (req.session.bruger.rolle !== "patient") {
            return res.status(403).json({
                error: "Kun patienter kan oprette smerteregistreringer"
            });
        }

        // Patientens ID hentes fra login-sessionen.
        const patientId = Number(req.session.bruger.patient_id);

        const {
            smerteniveau,
        } = data;

// Kontrollerer kun, at patientens ID er et gyldigt positivt heltal
if (!Number.isInteger(patientId) || patientId <= 0) {
    return res.status(400).json({
        error: "Ugyldigt patient_id"
    });
}

// Smerteniveau er valgfrit.
const niveau =
    smerteniveau === null ||
    smerteniveau === undefined ||
    smerteniveau === ""
        ? null
        : Number(smerteniveau);

// Kontrollerer kun smerteniveau, hvis der er angivet en værdi.
if (
    niveau !== null &&
    (!Number.isInteger(niveau) || niveau < 0 || niveau > 10)
) {
    return res.status(400).json({
        error: "Ugyldigt smerteniveau"
    });
}
// Kontrollerer, om smerteperioden stadig er i gang
        const igangvaerende = data.igangvaerende === true;

// Opretter smerteregistreringen i databasen med patientens ID og de indsendte oplysninger
        const nyRegistrering = await opretSymptomregistrering({
            ...data,
            patient_id: patientId,
            smerteniveau: niveau,
            smertetype: data.smertetype ??
                (data.smertetyper || []).join(", "),
            smertetyper: data.smertetyper || [],
            igangvaerende,
            slutdato: igangvaerende ? null : data.slutdato || null,
            sluttid: igangvaerende ? null : data.sluttid || null,
            anden_smertetype_beskrivelse:
                data.anden_smertetype_beskrivelse || null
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

// Sammenligner password med brugerens password_hash
    const passer = await bcrypt.compare(
        password,
        bruger.password_hash
    );


    if (!passer) {
        return res.status(401).json({
            error: "Forkert brugernavn eller password"
        });
    }

// Gemmer brugeren i sessionen, så serveren kan genkende brugeren efter login
req.session.bruger = {
    id: bruger.id,
    brugernavn: bruger.brugernavn,
    rolle: bruger.rolle,
    patient_id: bruger.patient_id
};

    res.status(200).json({
        message: "Du er logget ind",
        bruger: req.session.bruger
    });
});
// GET: Hvem er jeg?
app.get("/api/me", (req, res) => {
    // Kontrollerer, om der er en bruger logget ind
    if (!req.session.bruger) {
        return res.status(401).json({
            error: "Du er ikke logget ind"
        });
    }
// Returnerer oplysninger om den bruger, der er logget ind
    res.status(200).json({
        bruger: req.session.bruger
    });
});
// POST: Log ud
app.post("/api/logout", (req, res) => {
// Afslutter brugerens session
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({
                error: "Kunne ikke logge ud"
            });
        }
// Fjerner session-cookien fra browseren
        res.clearCookie("connect.sid");
        res.status(204).end();
    });
});
// 404: Ukendt rute
app.use((req, res) => {
    res.status(404).json({ error: "not found" });
});

// Start serveren lokalt, hvis vi ikke kører på Vercel
if (!process.env.VERCEL) {
app.listen(PORT, () => {
    console.log(`Serveren kører på port ${PORT}`);
});
}
export default app;