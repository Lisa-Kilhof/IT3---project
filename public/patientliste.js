
"use strict";

// ======================================================
// PATIENTLISTE
// ======================================================

// Gemmer den valgte patient og åbner patientens detaljeside.
// Funktionen kaldes fra patientknapperne på patientlisten.
async function visRegistreringer(navn) {
    const patienter = {
        "Anna Jensen": "01",
        "Mads Hansen": "02"
    };

    // Kontrollér login og rolle via serveren.
    try {
        const response = await fetch("/api/me");

        if (!response.ok) {
            window.location.href = "login.html?rolle=personale";
            return;
        }

        const data = await response.json();

        if (data.bruger?.rolle !== "personale" || !patienter[navn]) {
            window.location.href = "login.html?rolle=personale";
            return;
        }
    } catch (error) {
        window.location.href = "login.html?rolle=personale";
        return;
    }

    // Gem den valgte patient, og åbn detaljesiden.
    sessionStorage.setItem("valgtPatient", navn);
    window.location.href = "detaljer.html";
}