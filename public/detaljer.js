"use strict";

// Kontrollerer login og viser den valgte patient.
async function visPatientDetaljer() {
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
    } catch (fejl) {
        window.location.href = "login.html?rolle=personale";
        return;
    }

    // Patientvalget gemmes af patientliste.js.
    const navn = sessionStorage.getItem("valgtPatient");
    const patientID = Number(sessionStorage.getItem("valgtPatientID"));

    if (!navn || !Number.isInteger(patientID) || patientID <= 0) {
        window.location.href = "patientliste.html";
        return;
    }

    document.getElementById("patientNavn").textContent = navn;
    document.getElementById("patientID").textContent = patientID;

    await visPatientRegistreringer(patientID);
}

// Henter og viser den valgte patients registreringer.
async function visPatientRegistreringer(patientID) {
    const område = document.getElementById("patientRegistreringer");
    område.replaceChildren();

    try {
        const response = await fetch(
            `/api/symptomregistreringer?patient_id=${patientID}`
        );

        // Hvis sessionen er udløbet, åbnes login-siden.
        if (response.status === 401) {
            window.location.href = "login.html?rolle=personale";
            return;
        }

        if (!response.ok) {
            throw new Error("Registreringerne kunne ikke hentes.");
        }

        const registreringer = await response.json();

        if (registreringer.length === 0) {
            område.textContent = "Ingen smerteregistreringer endnu.";
            return;
        }

        // Brug patientens navn fra databasen via JOIN.
        document.getElementById("patientNavn").textContent =
            registreringer[0].patient_navn;

        // Formaterer datoen til dansk datoformat.
        function formaterDato(dato) {
            if (!dato) return "Ikke angivet";

            const [år, måned, dag] = dato.substring(0, 10).split("-");
            return `${dag}-${måned}-${år}`;
        }

        // Fjerner sekunder fra klokkeslættet.
        function formaterTid(tid) {
            if (!tid) return "Ikke angivet";

            return tid.substring(0, 5);
        }

        registreringer.forEach((registrering, index) => {
            const boks = document.createElement("article");
            boks.className = "registration-item";

            const overskrift = document.createElement("h4");
            overskrift.textContent = "Registrering " + (index + 1);
            boks.appendChild(overskrift);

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

            tilføjOplysning("Startdato", formaterDato(registrering.dato));
            tilføjOplysning("Starttidspunkt", formaterTid(registrering.starttid));

            if (registrering.igangvaerende) {
                tilføjOplysning(
                    "Status",
                    "Smerterne er ikke stoppet endnu"
                );
            } else {
                tilføjOplysning("Slutdato", formaterDato(registrering.slutdato));
                tilføjOplysning("Sluttidspunkt", formaterTid(registrering.sluttid));
            }

            område.appendChild(boks);
        });
    } catch (fejl) {
        console.error("Fejl ved hentning af registreringer:", fejl);
        område.textContent =
            "Registreringerne kunne ikke hentes. Prøv igen.";
    }
}