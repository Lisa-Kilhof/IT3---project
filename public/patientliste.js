"use strict";

// Henter patienterne fra serveren og viser dem på siden.
async function hentOgVisPatienter() {
    const liste = document.getElementById("patientliste");

    if (sessionStorage.getItem("rolle") !== "personale") {
        window.location.href = "index.html";
        return;
    }

    try {
        const response = await fetch("/api/patients");

        if (!response.ok) {
            throw new Error("Patienterne kunne ikke hentes.");
        }

        const patienter = await response.json();

        liste.replaceChildren();

        if (patienter.length === 0) {
            liste.textContent = "Der er ingen patienter endnu.";
            return;
        }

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

// Gemmer den valgte patients navn og database-ID.
function visRegistreringer(patient) {
    sessionStorage.setItem("valgtPatient", patient.navn);
    sessionStorage.setItem("valgtPatientID", String(patient.id));

    window.location.href = "detaljer.html";
}

document.addEventListener("DOMContentLoaded", hentOgVisPatienter);