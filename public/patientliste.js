"use strict";

// Kontrollerer login og henter patienterne fra serveren.
async function hentOgVisPatienter() {

// Finder området på siden, hvor patientlisten skal vises
    const liste = document.getElementById("patientliste");

    try {
// Login og rolle kontrolleres gennem serverens session.
        const loginResponse = await fetch("/api/me");

        if (loginResponse.status === 401) {
            window.location.href = "login.html?rolle=personale";
            return;
        }

        if (!loginResponse.ok) {
            throw new Error("Login kunne ikke kontrolleres.");
        }

        const loginData = await loginResponse.json();

// Kontrollerer, at den loggede ind bruger har rollen som personale
        if (loginData.bruger?.rolle !== "personale") {
            window.location.href = "login.html?rolle=personale";
            return;
        }

// Henter patienternes navne og ID'er fra databasen.
        const response = await fetch("/api/patients");

        if (response.status === 401) {
            window.location.href = "login.html?rolle=personale";
            return;
        }

        if (!response.ok) {
            throw new Error("Patienterne kunne ikke hentes.");
        }

// Modtager patientlisten fra serveren som JSON-data
        const patienter = await response.json();

// Rydder listen, inden patienterne vises
        liste.replaceChildren();

// Viser en besked, hvis der ikke findes nogen patienter
        if (patienter.length === 0) {
            liste.textContent = "Der er ingen patienter endnu.";
            return;
        }

// Gennemgår patienterne og opretter et kort for hver patient
        patienter.forEach(patient => {
            const kort = document.createElement("article");
            kort.className = "patientkort";

            const navn = document.createElement("h2");
            navn.textContent = patient.navn;

            const id = document.createElement("p");
            id.textContent = "Patient-ID: " + patient.id;

            const knap = document.createElement("button");
            knap.type = "button";
            knap.textContent = "Se registreringer";

// Åbner patientens registreringer, når der trykkes på knappen
            knap.addEventListener("click", () => {
                visRegistreringer(patient);
            });

            kort.append(navn, id, knap);
            liste.appendChild(kort);
        });
    } catch (fejl) {
        console.error("Fejl ved hentning af patienter:", fejl);
        liste.textContent =
            "Patienterne kunne ikke hentes. Prøv at genindlæse siden.";
    }
}

// Gemmer patientvalget til detaljesiden.
function visRegistreringer(patient) {
    sessionStorage.setItem("valgtPatient", patient.navn);
    sessionStorage.setItem("valgtPatientID", String(patient.id));

    window.location.href = "detaljer.html";
}

document.addEventListener("DOMContentLoaded", hentOgVisPatienter);