// ====================================
// IMANE DIGITAL SOLUTIONS
// TITANIUM PREMIUM V5.2 — STABLE
// ====================================

document.addEventListener("DOMContentLoaded", function () {

  // --------------------------
  // MIGRATION & NETTOYAGE DONNEES
  // Corrige les anciennes données corrompues (total en string, etc.)
  // --------------------------

  function nettoyerFactures(liste) {
    return liste
      .filter(function (f) { return f && f.client; })
      .map(function (f) {
        // total peut être "2 000 FCFA" (string) ou 2000 (number)
        var t = f.total;
        if (typeof t === "string") {
          t = parseInt(t.replace(/\s/g, "").replace("FCFA", "")) || 0;
        }
        return {
          numero:    f.numero    || "FAC-????",
          date:      f.date      || "",
          client:    f.client    || "",
          telephone: f.telephone || "",
          agent:     f.agent     || "",
          service1:  f.service1  || "",
          service2:  f.service2  || "Aucun",
          remise:    parseInt(f.remise) || 0,
          total:     Number(t)   || 0
        };
      });
  }

  function nettoyerDepenses(liste) {
    return liste
      .filter(function (d) { return d && d.motif; })
      .map(function (d) {
        var m = d.montant;
        if (typeof m === "string") {
          m = parseInt(m.replace(/\s/g, "").replace("FCFA", "")) || 0;
        }
        return {
          date:        d.date        || "",
          motif:       d.motif       || "",
          responsable: d.responsable || "",
          montant:     Number(m)     || 0
        };
      });
  }

  // --------------------------
  // BASE DE DONNEES
  // --------------------------

  var factures = nettoyerFactures(
    JSON.parse(localStorage.getItem("factures") || "[]")
  );
  var depenses = nettoyerDepenses(
    JSON.parse(localStorage.getItem("depenses") || "[]")
  );

  // Re-sauvegarder immédiatement les données nettoyées
  localStorage.setItem("factures", JSON.stringify(factures));
  localStorage.setItem("depenses", JSON.stringify(depenses));

  // --------------------------
  // TOAST
  // --------------------------

  function showToast(message, type) {
    var toast    = document.getElementById("toast");
    var toastMsg = document.getElementById("toastMsg");
    if (!toast || !toastMsg) return;
    toastMsg.textContent = message;
    toast.className = "toast show " + (type || "success");
    clearTimeout(toast._timer);
    toast._timer = setTimeout(function () { toast.classList.remove("show"); }, 3500);
  }

  // --------------------------
  // NAVIGATION
  // --------------------------

  function afficherSection(section) {
    document.querySelectorAll("section").forEach(function (sec) {
      sec.classList.add("hidden");
    });
    var el = document.getElementById(section);
    if (el) el.classList.remove("hidden");

    document.querySelectorAll("nav button").forEach(function (btn) {
      btn.classList.remove("active");
    });
    var map = { dashboard: 0, factures: 1, depenses: 2 };
    var navBtns = document.querySelectorAll("nav button");
    if (typeof map[section] !== "undefined" && navBtns[map[section]]) {
      navBtns[map[section]].classList.add("active");
    }
  }
  window.afficherSection = afficherSection;

  // --------------------------
  // ELEMENTS DOM
  // --------------------------

  var client     = document.getElementById("client");
  var telephone  = document.getElementById("telephone");
  var agent      = document.getElementById("agent");
  var service1   = document.getElementById("service1");
  var service2   = document.getElementById("service2");
  var remise     = document.getElementById("remise");
  var totalInput = document.getElementById("total");
  var btnFacture = document.getElementById("btnFacture");

  // --------------------------
  // CALCUL TOTAL
  // --------------------------

  function calculerTotal() {
    if (!service1 || !service2) return;
    var prix1     = parseInt(service1.value) || 0;
    var prix2     = parseInt(service2.value) || 0;
    var reduction = remise ? (parseInt(remise.value) || 0) : 0;
    var montant   = prix1 + prix2 - reduction;
    if (montant < 0) montant = 0;
    if (totalInput) totalInput.value = montant.toLocaleString("fr-FR") + " FCFA";
  }

  if (service1) { service1.addEventListener("change", calculerTotal); }
  if (service2) { service2.addEventListener("change", calculerTotal); }
  if (remise)   { remise.addEventListener("input",    calculerTotal); }

  // --------------------------
  // SAUVEGARDE
  // --------------------------

  function sauvegarderFactures() {
    localStorage.setItem("factures", JSON.stringify(factures));
  }
  function sauvegarderDepenses() {
    localStorage.setItem("depenses", JSON.stringify(depenses));
  }

  // --------------------------
  // NUMERO FACTURE
  // --------------------------

  function genererNumero() {
    return "FAC-2026-" + String(factures.length + 1).padStart(4, "0");
  }

  // --------------------------
  // AFFICHAGE FACTURES
  // --------------------------

  function afficherFactures() {
    var tbody = document.getElementById("listeFactures");
    if (!tbody) return;

    if (factures.length === 0) {
      tbody.innerHTML = "<tr><td colspan='7' style='text-align:center;padding:24px;color:#aaa;'>"
        + "<i class='fas fa-folder-open' style='font-size:28px;display:block;margin-bottom:8px;'></i>"
        + "Aucune facture — cliquez sur <strong>Factures</strong> pour en créer</td></tr>";
      return;
    }

    var rows = "";
    for (var i = 0; i < factures.length; i++) {
      var f = factures[i];
      var montantAffiche = (typeof f.total === "number") ? f.total.toLocaleString("fr-FR") : f.total;
      rows += "<tr>"
        + "<td><span class='badge-numero'>" + f.numero + "</span></td>"
        + "<td><strong>" + f.client + "</strong></td>"
        + "<td>" + f.telephone + "</td>"
        + "<td>" + f.date + "</td>"
        + "<td><span class='agent-tag'>" + f.agent + "</span></td>"
        + "<td><strong style='color:#1565c0;'>" + montantAffiche + " FCFA</strong></td>"
        + "<td>"
        + "<button class='btn-pdf' onclick='window.genererPDF(" + i + ")' title='PDF'>"
        + "<i class='fas fa-file-pdf'></i></button> "
        + "<button class='btn-delete' onclick='window.supprimerFacture(" + i + ")' title='Supprimer'>"
        + "<i class='fas fa-trash'></i></button>"
        + "</td></tr>";
    }
    tbody.innerHTML = rows;
  }

  // --------------------------
  // ENREGISTREMENT FACTURE
  // --------------------------

  function viderFacture() {
    if (client)    client.value = "";
    if (telephone) telephone.value = "";
    if (agent)     agent.selectedIndex = 0;
    if (service1)  service1.selectedIndex = 0;
    if (service2)  service2.selectedIndex = 0;
    if (remise)    remise.value = "";
    calculerTotal();
  }

  if (btnFacture) {
    btnFacture.addEventListener("click", function () {
      var nomClient = client ? client.value.trim() : "";
      var tel       = telephone ? telephone.value.trim() : "";

      if (nomClient === "" || tel === "") {
        showToast("Veuillez remplir le nom du client et le téléphone.", "error");
        return;
      }

      var prix1     = service1 ? (parseInt(service1.value) || 0) : 0;
      var prix2     = service2 ? (parseInt(service2.value) || 0) : 0;
      var reduction = remise   ? (parseInt(remise.value)   || 0) : 0;
      var montant   = prix1 + prix2 - reduction;
      if (montant < 0) montant = 0;

      if (montant === 0) {
        showToast("Le montant ne peut pas être zéro. Vérifiez les services.", "error");
        return;
      }

      var facture = {
        numero:    genererNumero(),
        date:      new Date().toLocaleDateString("fr-FR"),
        client:    nomClient,
        telephone: tel,
        agent:     agent ? agent.value : "",
        service1:  service1 ? service1.options[service1.selectedIndex].text : "",
        service2:  service2 ? service2.options[service2.selectedIndex].text : "Aucun",
        remise:    reduction,
        total:     montant   // ← toujours un NUMBER
      };

      factures.push(facture);
      sauvegarderFactures();
      afficherFactures();
      mettreAJourDashboard();
      viderFacture();
      showToast("✅ Facture " + facture.numero + " enregistrée !");
    });
  }

  // --------------------------
  // SUPPRESSION FACTURE
  // --------------------------

  window.supprimerFacture = function (index) {
    if (confirm("Supprimer cette facture ?")) {
      var num = factures[index] ? factures[index].numero : "";
      factures.splice(index, 1);
      sauvegarderFactures();
      afficherFactures();
      mettreAJourDashboard();
      showToast("🗑️ Facture " + num + " supprimée.", "warning");
    }
  };

  // --------------------------
  // RECHERCHE
  // --------------------------

  var recherche = document.getElementById("recherche");
  if (recherche) {
    recherche.addEventListener("input", function () {
      var filtre = this.value.toLowerCase();
      document.querySelectorAll("#listeFactures tr").forEach(function (ligne) {
        ligne.style.display = ligne.textContent.toLowerCase().indexOf(filtre) !== -1 ? "" : "none";
      });
    });
  }

  // --------------------------
  // AFFICHAGE DEPENSES
  // --------------------------

  function afficherDepenses() {
    var tbody = document.getElementById("listeDepenses");
    if (!tbody) return;

    if (depenses.length === 0) {
      tbody.innerHTML = "<tr><td colspan='5' style='text-align:center;padding:24px;color:#aaa;'>"
        + "<i class='fas fa-folder-open' style='font-size:28px;display:block;margin-bottom:8px;'></i>"
        + "Aucune dépense enregistrée</td></tr>";
      return;
    }

    var rows = "";
    for (var i = 0; i < depenses.length; i++) {
      var d = depenses[i];
      var montantAff = (typeof d.montant === "number") ? d.montant.toLocaleString("fr-FR") : d.montant;
      rows += "<tr>"
        + "<td>" + d.date + "</td>"
        + "<td>" + d.motif + "</td>"
        + "<td><span class='agent-tag'>" + d.responsable + "</span></td>"
        + "<td><strong style='color:#c62828;'>" + montantAff + " FCFA</strong></td>"
        + "<td><button class='btn-delete' onclick='window.supprimerDepense(" + i + ")' title='Supprimer'>"
        + "<i class='fas fa-trash'></i></button></td>"
        + "</tr>";
    }
    tbody.innerHTML = rows;
  }

  // --------------------------
  // ENREGISTREMENT DEPENSE
  // --------------------------

  var btnDepense = document.getElementById("btnDepense");
  if (btnDepense) {
    btnDepense.addEventListener("click", function () {
      var date        = document.getElementById("dateDepense").value;
      var motif       = document.getElementById("motifDepense").value.trim();
      var responsable = document.getElementById("responsableDepense").value;
      var montant     = parseInt(document.getElementById("montantDepense").value) || 0;

      if (date === "" || motif === "" || montant <= 0) {
        showToast("Veuillez remplir tous les champs.", "error");
        return;
      }

      depenses.push({ date: date, motif: motif, responsable: responsable, montant: montant });
      sauvegarderDepenses();
      afficherDepenses();
      mettreAJourDashboard();

      document.getElementById("dateDepense").value    = "";
      document.getElementById("motifDepense").value   = "";
      document.getElementById("montantDepense").value = "";

      showToast("✅ Dépense enregistrée.");
    });
  }

  // --------------------------
  // SUPPRESSION DEPENSE
  // --------------------------

  window.supprimerDepense = function (index) {
    if (confirm("Supprimer cette dépense ?")) {
      depenses.splice(index, 1);
      sauvegarderDepenses();
      afficherDepenses();
      mettreAJourDashboard();
      showToast("🗑️ Dépense supprimée.", "warning");
    }
  };

  // --------------------------
  // DASHBOARD
  // --------------------------

  function mettreAJourDashboard() {
    var ca       = 0;
    var totalDep = 0;
    var sagesse  = 0;
    var samadou  = 0;
    var clients  = new Set();

    factures.forEach(function (f) {
      var t = typeof f.total === "number" ? f.total : 0;
      ca += t;
      clients.add(f.client);
      if (f.agent === "Sagesse YARO")  sagesse += t;
      if (f.agent === "Samadou MAIGA") samadou += t;
    });

    depenses.forEach(function (d) {
      totalDep += typeof d.montant === "number" ? d.montant : 0;
    });

    var benefice = ca - totalDep;
    var panier   = factures.length > 0 ? Math.round(ca / factures.length) : 0;

    function set(id, val) {
      var el = document.getElementById(id);
      if (el) el.textContent = val;
    }

    set("nbFactures",    factures.length);
    set("nbClients",     clients.size);
    set("ca",            ca.toLocaleString("fr-FR") + " FCFA");
    set("totalDepenses", totalDep.toLocaleString("fr-FR") + " FCFA");
    set("benefice",      benefice.toLocaleString("fr-FR") + " FCFA");
    set("panierMoyen",   panier.toLocaleString("fr-FR") + " FCFA");
    set("venteSagesse",  sagesse.toLocaleString("fr-FR") + " FCFA");
    set("venteSamadou",  samadou.toLocaleString("fr-FR") + " FCFA");

    var elB = document.getElementById("benefice");
    if (elB) elB.style.color = benefice >= 0 ? "#2e7d32" : "#c62828";
  }

  // --------------------------
  // PDF
  // --------------------------

  window.genererPDF = function (index) {
    var facture = factures[index];
    if (!facture) return;
    if (!window.jspdf) { showToast("jsPDF non chargé.", "error"); return; }

    var jsPDFClass = window.jspdf.jsPDF;
    var doc = new jsPDFClass();

    doc.setFillColor(21, 101, 192);
    doc.rect(0, 0, 210, 40, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("IMANE DIGITAL SOLUTIONS", 15, 18);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text("+226 64 42 70 75  |  imanefasodigital@gmail.com  |  Ouagadougou, Burkina Faso", 15, 30);

    doc.setTextColor(21, 101, 192);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("FACTURE CLIENT", 15, 55);

    doc.setTextColor(80, 80, 80);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("N° : " + facture.numero, 15, 65);
    doc.text("Date : " + facture.date, 130, 65);

    doc.setDrawColor(21, 101, 192);
    doc.setLineWidth(0.4);
    doc.line(15, 70, 195, 70);

    doc.setTextColor(33, 33, 33);
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("INFORMATIONS CLIENT", 15, 82);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("Client    : " + facture.client,    15, 91);
    doc.text("Telephone : " + facture.telephone, 15, 99);
    doc.text("Agent     : " + facture.agent,     15, 107);

    doc.setFillColor(232, 240, 254);
    doc.rect(15, 116, 180, 8, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("SERVICES", 18, 122);

    doc.setFont("helvetica", "normal");
    doc.text(facture.service1, 18, 132);
    if (facture.service2 && facture.service2 !== "Aucun") {
      doc.text(facture.service2, 18, 142);
    }
    if (facture.remise > 0) {
      doc.setTextColor(180, 0, 0);
      doc.text("Remise : -" + facture.remise.toLocaleString("fr-FR") + " FCFA", 18, 152);
      doc.setTextColor(33, 33, 33);
    }

    doc.setFillColor(21, 101, 192);
    doc.rect(15, 162, 180, 14, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    var totalStr = typeof facture.total === "number"
      ? facture.total.toLocaleString("fr-FR") : facture.total;
    doc.text("TOTAL : " + totalStr + " FCFA", 18, 171);

    doc.setTextColor(130, 130, 130);
    doc.setFontSize(9);
    doc.setFont("helvetica", "italic");
    doc.text("Merci pour votre confiance. — Imane Digital Solutions", 15, 195);

    doc.save(facture.numero + ".pdf");
    showToast("PDF " + facture.numero + " genere.");
  };

  // --------------------------
  // INITIALISATION
  // --------------------------

  calculerTotal();
  afficherFactures();
  afficherDepenses();
  mettreAJourDashboard();
  afficherSection("dashboard");

}); // fin DOMContentLoaded
// ====================================
// FIN TITANIUM PREMIUM V5.2
// ====================================