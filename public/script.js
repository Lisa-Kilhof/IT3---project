"use strict";

// Login håndteres i login.js, og adgangskontrol håndteres i adgangskontrol.js.


// ======================================================
// SMERTEFORMULAR
// ======================================================

// Opdaterer tallet ved siden af skyderen for smerteintensitet.
function opdaterIntensitet() {
    const slider = document.getElementById("painIntensity");
    const output = document.getElementById("intensityValue");

    if (slider && output) {
        output.textContent = slider.value;
    }
}


// Viser eller skjuler felterne til slutdato og sluttidspunkt.
function visSluttid() {
    const igangvaerende = document.getElementById("painOngoing");
    const slutFelter = document.getElementById("slutTidFelter");
    const slutDato = document.getElementById("painEndDate");
    const slutTid = document.getElementById("painEndTime");

    if (!igangvaerende || !slutFelter) return;

    slutFelter.hidden = igangvaerende.checked;

    slutDato.required = !igangvaerende.checked;
    slutTid.required = !igangvaerende.checked;
}


// Viser eller skjuler tekstfeltet til valgmuligheden "Andet".
function visAndetFelt() {
    const andetValgt = document.getElementById("otherPainType");
    const andetFelt = document.getElementById("otherPainText");
    const beskrivelse = document.getElementById("otherPainDescription");

    if (!andetValgt || !andetFelt) return;

    andetFelt.hidden = !andetValgt.checked;
    beskrivelse.required = andetValgt.checked;
}


// Henter, kontrollerer og gemmer patientens smerteregistrering.
async function gemSmerteLog(event, gemAlligevel = false) {

    // Forhindrer formularen i at genindlæse siden.
    if (event) event.preventDefault();

    const fejl = document.getElementById("smerteFejl");

    // Kontrollerer login via serverens session.
    try {
        const loginResponse = await fetch("/api/me");

        if (!loginResponse.ok) {
            window.location.href = "login.html?rolle=patient";
            return;
        }

        const loginData = await loginResponse.json();

        if (loginData.bruger?.rolle !== "patient") {
            window.location.href = "login.html?rolle=patient";
            return;
        }

    } catch (error) {
        console.error("Kunne ikke kontrollere login:", error);
        window.location.href = "login.html?rolle=patient";
        return;
    }

    // Fjerner en tidligere fejlbesked.
    if (fejl) fejl.textContent = "";

    // Finder alle valgte smertetyper.
    const smertetyper = Array.from(
        document.querySelectorAll('input[name="painType"]:checked')
    ).map(felt => felt.value);

    // Kontrollerer, om smerterne stadig er i gang.
    const stadigSmerter = document.getElementById("painOngoing").checked;

    // Henter patientens ekstra beskrivelse.
    const andet = document.getElementById("otherPainDescription").value.trim();

    // Samler oplysningerne fra formularen.
    const registrering = {
        beskrivelse: document.getElementById("painDescription").value.trim(),

        intensitet: document.getElementById("painIntensity").value,

        smertetyper: smertetyper,

        anden_smertetype_beskrivelse: andet,

        placering: document.getElementById("painLocation").value.trim(),

        startDato: document.getElementById("painStartDate").value,
        startTid: document.getElementById("painStartTime").value,

        slutDato: stadigSmerter
            ? ""
            : document.getElementById("painEndDate").value,

        slutTid: stadigSmerter
            ? ""
            : document.getElementById("painEndTime").value,

        stadigSmerter: stadigSmerter,

        oprettet: new Date().toISOString()
    };

    // Samler manglende oplysninger.
    const mangler = [];

    if (!registrering.beskrivelse) {
        mangler.push("Beskrivelse af smerterne");
    }

    if (smertetyper.length === 0) {
        mangler.push("Beskrivelse af smertetypen");
    }

    if (document.getElementById("otherPainType").checked && !andet) {
        mangler.push("Uddybning af smertetypen under 'Andet'");
    }

    if (!registrering.placering) {
        mangler.push("Placering af smerterne");
    }

    if (!registrering.startDato) {
        mangler.push("Startdato");
    }

    if (!registrering.startTid) {
        mangler.push("Starttidspunkt");
    }

    if (!stadigSmerter && !registrering.slutDato) {
        mangler.push("Slutdato");
    }

    if (!stadigSmerter && !registrering.slutTid) {
        mangler.push("Sluttidspunkt");
    }

    // Viser dialogboksen, hvis der mangler oplysninger.
    if (mangler.length > 0 && !gemAlligevel) {

        const overlay = document.getElementById("gemDialogOverlay");
        const besked = document.getElementById("gemDialogBesked");

        if (!overlay || !besked) {
            if (fejl) {
                fejl.textContent = "Bekræftelsesboksen kunne ikke åbnes.";
            }
            return;
        }

        besked.textContent =
            "Du mangler at udfylde følgende oplysninger:\n\n" +
            mangler.map(punkt => "- " + punkt).join("\n") +
            "\n\nVil du gemme registreringen alligevel?";

        besked.style.whiteSpace = "pre-line";

        overlay.hidden = false;

        document.getElementById("annullerGem").focus();
        return;
    }

    // Sender smerteregistreringen til serveren.
    // Patientens ID findes automatisk via login-sessionen på serveren.
    try {
        const response = await fetch("/api/symptomregistreringer", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                smertetype: smertetyper.join(", "),
                beskrivelse: registrering.beskrivelse,
                smerteniveau: Number(registrering.intensitet),
                dato: registrering.startDato,
                smertetyper: registrering.smertetyper,
                smertelokation: registrering.placering,
                starttid: registrering.startTid,
                slutdato: registrering.slutDato || null,
                sluttid: registrering.slutTid || null,
                igangvaerende: registrering.stadigSmerter,
                anden_smertetype_beskrivelse:
                    registrering.anden_smertetype_beskrivelse || null
            })
        });

        if (!response.ok) {
            throw new Error("Registreringen kunne ikke gemmes.");
        }

    } catch (error) {
        console.error("Fejl ved gemning:", error);

        if (fejl) {
            fejl.textContent =
                "Registreringen kunne ikke gemmes. Prøv igen.";
        }

        const overlay = document.getElementById("gemDialogOverlay");
        if (overlay) overlay.hidden = true;

        return;
    }

    // Lukker dialogboksen efter gemning.
    const overlay = document.getElementById("gemDialogOverlay");
    if (overlay) overlay.hidden = true;

    // Sender patienten tilbage til forsiden.
    window.location.href = "index.html";
}


// ======================================================
// PATIENTLISTE OG PATIENTDETALJER
// ======================================================

// Gemmer den valgte patient og åbner patientens detaljeside.
async function visRegistreringer(navn) {

    const patienter = {
        "Anna Jensen": "01",
        "Mads Hansen": "02"
    };

    // Kontrollerer brugerens rolle via serverens login-session.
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
        console.error("Kunne ikke kontrollere login:", error);
        window.location.href = "login.html?rolle=personale";
        return;
    }

    // Gemmer kun den valgte patient til navigation.
    // Dette bruges ikke til login eller adgangskontrol.
    sessionStorage.setItem("valgtPatient", navn);

    window.location.href = "detaljer.html";
}


// Viser oplysninger om den valgte patient.
async function visPatientDetaljer() {

    // Kontrollerer, at brugeren er logget ind som personale.
    try {
        const response = await fetch("/api/me");

        if (!response.ok) {
            window.location.href = "login.html?rolle=personale";
            return;
        }

        const data = await response.json();

        if (data.bruger?.rolle !== "personale") {
            window.location.href = "login.html?rolle=personale";
            return;
        }

    } catch (error) {
        console.error("Kunne ikke kontrollere login:", error);
        window.location.href = "login.html?rolle=personale";
        return;
    }

    // Henter navnet på den valgte patient.
    const navn = sessionStorage.getItem("valgtPatient");

    const patienter = {
        "Anna Jensen": "01",
        "Mads Hansen": "02"
    };

    const patientID = patienter[navn];

    if (!patientID) {
        window.location.href = "patientliste.html";
        return;
    }

    // Viser patientens navn og ID.
    document.getElementById("patientNavn").textContent = navn;
    document.getElementById("patientID").textContent = patientID;

    // Henter patientens registreringer.
    visPatientRegistreringer(patientID);
}


// Henter og viser alle registreringer for en bestemt patient fra Neon.
async function visPatientRegistreringer(patientID) {

    const område = document.getElementById("patientRegistreringer");
    område.replaceChildren();

    // Kobler patientens ID til det rigtige ID i Neon.
    const databasePatientID = {
        "01": 6,
        "02": 7
    }[patientID];

    try {
        const response = await fetch(
            `/api/symptomregistreringer?patient_id=${databasePatientID}`
        );

        if (!response.ok) {
            throw new Error("Registreringerne kunne ikke hentes.");
        }

        const registreringer = await response.json();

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

            // Hjælpefunktion til at vise oplysninger.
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


// ======================================================
// INITIALISERING AF SIDERNES FUNKTIONER
// ======================================================

document.addEventListener("DOMContentLoaded", function () {

    // Finder patientens smerteformular.
    const smerteForm = document.getElementById("smerteForm");

    if (smerteForm) {
        smerteForm.addEventListener("submit", gemSmerteLog);
    }

    // Finder afkrydsningsfeltet for "Andet".
    const andetValgt = document.getElementById("otherPainType");

    if (andetValgt) {
        andetValgt.addEventListener("change", visAndetFelt);
        visAndetFelt();
    }

    // Finder afkrydsningsfeltet for igangværende smerter.
    const igangvaerende = document.getElementById("painOngoing");

    if (igangvaerende) {
        igangvaerende.addEventListener("change", visSluttid);
        visSluttid();
    }
});


// ======================================================
// BEKRÆFTELSESDIALOG TIL SMERTEREGISTRERING
// ======================================================

document.addEventListener("DOMContentLoaded", function () {

    const overlay = document.getElementById("gemDialogOverlay");
    const annullerKnap = document.getElementById("annullerGem");
    const gemKnap = document.getElementById("bekraeftGem");

    if (!overlay || !annullerKnap || !gemKnap) {
        return;
    }

    // Lukker dialogboksen uden at gemme.
    annullerKnap.addEventListener("click", function () {
        overlay.hidden = true;
    });

    // Gemmer registreringen, selvom oplysninger mangler.
    gemKnap.addEventListener("click", function () {
        gemSmerteLog(null, true);
    });

    // Lukker dialogboksen ved klik uden for boksen.
    overlay.addEventListener("click", function (event) {
        if (event.target === overlay) {
            overlay.hidden = true;
        }
    });

    // Lukker dialogboksen med Escape.
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && !overlay.hidden) {
            overlay.hidden = true;
        }
    });
});
