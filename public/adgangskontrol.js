
"use strict";

// ======================================================
// ADGANGSKONTROL
// ======================================================

// Kontrollerer, om den aktuelle bruger er logget ind som patient.
// Funktionen bruges på patientens smerteformular.
// Kontrollerer, om patienten er logget ind via Express-sessionen.
async function tjekPatientLogin() {
    try {
        const response = await fetch("/api/me");

        if (!response.ok) {
            window.location.href = "login.html?rolle=patient";
            return;
        }

        const data = await response.json();

        if (data.bruger?.rolle !== "patient") {
            window.location.href = "login.html?rolle=patient";
        }
    } catch (error) {
        window.location.href = "login.html?rolle=patient";
    }
}
// Kontrollerer, om den aktuelle bruger er logget ind som personale.
async function tjekPersonaleLogin() {
    try {
        const response = await fetch("/api/me");

        if (!response.ok) {
            window.location.href = "login.html?rolle=personale";
            return;
        }

        const data = await response.json();

        if (data.bruger?.rolle !== "personale") {
            window.location.href = "login.html?rolle=personale";
        }
    } catch (error) {
        window.location.href = "login.html?rolle=personale";
    }
}
// Henter og viser den aktuelle brugers navn.
async function visBrugerNavn() {
    try {
        const response = await fetch("/api/me");

        if (!response.ok) return;

        const data = await response.json();

        document.getElementById("brugerNavn").textContent =
            data.bruger.patient_navn || data.bruger.brugernavn;

    } catch (error) {
        console.error("Kunne ikke hente bruger:", error);
    }
}
// Logger brugeren ud og afslutter Express-sessionen.
async function logUd() {
    try {
        await fetch("/api/logout", {
            method: "POST"
        });
    } catch (error) {
        console.error("Fejl ved logout:", error);
    }

    // Sender brugeren tilbage til forsiden.
    window.location.href = "index.html";
}