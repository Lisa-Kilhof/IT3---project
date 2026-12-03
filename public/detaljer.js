
"use strict";

// ======================================================
// PATIENTDETALJER
// ======================================================

// Viser oplysninger om den valgte patient.
// Funktionen kaldes, når patientdetaljesiden åbnes.
function visPatientDetaljer() {
    if (sessionStorage.getItem("rolle") !== "personale") {
        window.location.href = "index.html";
        return;
    }

    // Henter patientens navn og database-ID fra patientlisten.
    const navn = sessionStorage.getItem("valgtPatient");
    const patientID = Number(sessionStorage.getItem("valgtPatientID"));

    if (!navn || !Number.isInteger(patientID) || patientID <= 0) {
        window.location.href = "patientliste.html";
        return;
    }

    document.getElementById("patientNavn").textContent = navn;
    document.getElementById("patientID").textContent = patientID;

    visPatientRegistreringer(patientID);
}


// Henter og viser alle registreringer for en bestemt patient fra databasen.
async function visPatientRegistreringer(patientID) {

    const område = document.getElementById("patientRegistreringer");
    område.replaceChildren();


    try {
        // Henter patientens registreringer fra backend.
        const response = await fetch(
    `/api/symptomregistreringer?patient_id=${patientID}`
);

        if (!response.ok) {
            throw new Error("Registreringerne kunne ikke hentes.");
        }

        const registreringer = await response.json();

        // Viser en besked, hvis patienten ikke har registreringer.
        if (registreringer.length === 0) {
            område.textContent = "Ingen smerteregistreringer endnu.";
            return;
        }

        // Gennemgår alle registreringerne.
        registreringer.forEach((registrering, index) => {

            const boks = document.createElement("article");
            boks.className = "registration-item";

            const overskrift = document.createElement("h4");
            overskrift.textContent = "Registrering " + (index + 1);
            boks.appendChild(overskrift);

            // Hjælpefunktion til at vise oplysninger om registreringen.
            function tilføjOplysning(tekst, værdi) {
                const linje = document.createElement("p");

                linje.textContent =
                    tekst + ": " +
                    (værdi !== null && værdi !== undefined && værdi !== ""
                        ? værdi
                        : "Ikke angivet");

                boks.appendChild(linje);
            }

            tilføjOplysning(
                "Smertebeskrivelse",
                registrering.beskrivelse
            );

            tilføjOplysning(
                "Smerteintensitet",
                registrering.smerteniveau + "/10"
            );

            tilføjOplysning(
                "Smertetype",
                Array.isArray(registrering.smertetyper)
                    ? registrering.smertetyper.join(", ")
                    : registrering.smertetype
            );

            if (registrering.anden_smertetype_beskrivelse) {
                tilføjOplysning(
                    "Andet",
                    registrering.anden_smertetype_beskrivelse
                );
            }

            tilføjOplysning(
                "Placering",
                registrering.smertelokation
            );

            tilføjOplysning("Startdato", registrering.dato);
            tilføjOplysning("Starttidspunkt", registrering.starttid);

            if (registrering.igangvaerende) {
                tilføjOplysning(
                    "Status",
                    "Smerterne er ikke stoppet endnu"
                );
            } else {
                tilføjOplysning("Slutdato", registrering.slutdato);
                tilføjOplysning("Sluttidspunkt", registrering.sluttid);
            }

            område.appendChild(boks);
        });

    } catch (fejl) {

        console.error("Fejl ved hentning af registreringer:", fejl);

        område.textContent =
            "Registreringerne kunne ikke hentes. Prøv igen.";
    }
}
