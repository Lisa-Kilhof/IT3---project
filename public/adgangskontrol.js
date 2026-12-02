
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