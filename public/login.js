
"use strict";

// ======================================================
// LOGIN OG VALG AF BRUGERROLLE
// ======================================================

// Henter brugerrollen fra URL'ens parameter "rolle".
// Rollen bestemmer, hvilken type login der vises.
function hentRolleFraUrl() {

// Opretter et objekt, der kan læse parametre fra URL'en.
    const params = new URLSearchParams(window.location.search);

// Returnerer værdien af parameteren "rolle".
    return params.get("rolle");
}


// Tilpasser loginformularens overskrift, beskrivelse og ID-felt
// til den valgte brugerrolle.
function visLoginSide() {

// Henter den valgte brugerrolle fra URL'en.
    const rolle = hentRolleFraUrl();

// Kontrollerer, at brugerrollen er gyldig.
// Hvis rollen mangler eller er ukendt, sendes brugeren tilbage til forsiden.
    if (rolle !== "patient" && rolle !== "personale") {
        window.location.href = "index.html";
        return;
    }

// Finder de HTML-elementer, der skal tilpasses.
    const titel = document.getElementById("loginTitel");
    const beskrivelse = document.getElementById("loginBeskrivelse");
    const idFelt = document.getElementById("brugerID");

// Tilpasser teksten, hvis brugeren logger ind som patient.
    if (rolle === "patient") {
        titel.textContent = "Patientlogin";
        beskrivelse.textContent = "Indtast dit patient-ID og din adgangskode.";
        idFelt.placeholder = "Patient-ID";

// Tilpasser teksten, hvis brugeren logger ind som sundhedspersonale.
    } else {
        titel.textContent = "Login for sundhedspersonale";
        beskrivelse.textContent = "Indtast dit medarbejder-ID og din adgangskode.";
        idFelt.placeholder = "Medarbejder-ID";
    }
}

// Behandler loginformularen og sender oplysningerne til serveren.
async function haandterLogin(event) {

// Forhindrer formularen i at genindlæse siden ved afsendelse
    event.preventDefault();

    const brugernavn = document.getElementById("brugerID").value.trim();
    const password = document.getElementById("adgangskode").value;
    const fejl = document.getElementById("loginFejl");

    fejl.textContent = "";

    try {
        const res = await fetch("/api/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ brugernavn, password })
        });

                const data = await res.json();

        if (!res.ok) {
            fejl.textContent = data.error || "Login mislykkedes.";
            return;
        }

        const rolle = hentRolleFraUrl();
if (data.bruger?.rolle !== rolle) {
    await fetch("/api/logout", { method: "POST" });
    fejl.textContent =
        "Forkert bruger-ID eller adgangskode.";
    return;
}
        if (rolle === "patient") {
            window.location.href = "smertedagbog.html";
        } else {
            window.location.href = "patientliste.html";
        }
    } catch (error) {
        fejl.textContent = "Kunne ikke kontakte serveren. Prøv igen.";
    }
}

// Initialiserer loginformularen, når HTML-dokumentet er indlæst.
document.addEventListener("DOMContentLoaded", function () {

    const loginForm = document.getElementById("loginForm");

// Tilpasser loginformularen og tilknytter submit-hændelsen.
    if (loginForm) {
        visLoginSide();
        loginForm.addEventListener("submit", haandterLogin);
    }
});
