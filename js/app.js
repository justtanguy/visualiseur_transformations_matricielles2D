/**
 * app.js — Interface utilisateur : relie les champs de saisie, les boutons,
 * les calculs (matrices.js / transformations.js) et l'affichage (repere.js).
 */
(function () {
  'use strict';

  const { Matrices, Transformations, Repere, EXEMPLES } = window;
  const nomSommet = Repere.nomSommet;

  /* ------------------------------------------------------------------ */
  /*  État de l'application                                              */
  /* ------------------------------------------------------------------ */

  const etat = {
    /** Texte des champs (x, y) tel que saisi, y compris pendant la frappe. */
    saisies: [
      { x: '1', y: '1' },
      { x: '4', y: '1' },
      { x: '2', y: '3' },
    ],
    /** Dernier polygone valide (points numériques). */
    points: [],
    /** Transformations appliquées, dans l'ordre d'application. */
    historique: [],
    afficherEtapes: false,
  };

  /* ------------------------------------------------------------------ */
  /*  Éléments de la page                                                */
  /* ------------------------------------------------------------------ */

  const $ = (id) => document.getElementById(id);
  const dom = {
    corpsPoints: $('corps-points'),
    btnAjouterPoint: $('btn-ajouter-point'),
    msgPolygone: $('msg-polygone'),
    choixTransformation: $('choix-transformation'),
    zoneParametres: $('zone-parametres'),
    apercuMatrice: $('apercu-matrice'),
    formApplication: $('form-transformation'),
    msgTransformation: $('msg-transformation'),
    listeExemples: $('liste-exemples'),
    canvas: $('repere'),
    caseEtapes: $('case-etapes'),
    historique: $('historique'),
    historiqueVide: $('historique-vide'),
    btnAnnuler: $('btn-annuler'),
    btnReinitialiser: $('btn-reinitialiser'),
    formule: $('formule-composition'),
    matriceComposee: $('matrice-composee'),
    tableCoordonnees: $('table-coordonnees'),
  };

  const repere = new Repere(dom.canvas);

  /* ------------------------------------------------------------------ */
  /*  Utilitaires d'affichage                                            */
  /* ------------------------------------------------------------------ */

  /** Lit un nombre saisi (accepte la virgule décimale). NaN si invalide. */
  function lireNombre(texte) {
    const t = String(texte).trim().replace(',', '.');
    if (t === '' || !/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t)) return NaN;
    return Number(t);
  }

  /** Indices en exposant/indice Unicode : 12 → ₁₂ */
  function indice(n) {
    return String(n).replace(/\d/g, (c) => '₀₁₂₃₄₅₆₇₈₉'[c]);
  }

  /** Matrice → tableau HTML avec crochets. */
  function htmlMatrice(M, compacte = false) {
    const lignes = M.map(
      (ligne) => `<tr>${ligne.map((v) => `<td>${Matrices.formater(v)}</td>`).join('')}</tr>`
    ).join('');
    return `<table class="matrice${compacte ? ' compacte' : ''}"><tbody>${lignes}</tbody></table>`;
  }

  function texteCoordonnees(p) {
    return `(${Matrices.formater(p.x)} ; ${Matrices.formater(p.y)})`;
  }

  function afficherMessage(element, texte) {
    element.textContent = texte || '';
    element.hidden = !texte;
  }

  /* ------------------------------------------------------------------ */
  /*  1. Saisie des points                                               */
  /* ------------------------------------------------------------------ */

  function afficherTablePoints() {
    dom.corpsPoints.innerHTML = '';
    etat.saisies.forEach((s, i) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <th scope="row">${nomSommet(i)}</th>
        <td><input type="text" inputmode="decimal" data-i="${i}" data-axe="x" aria-label="x du sommet ${nomSommet(i)}"></td>
        <td><input type="text" inputmode="decimal" data-i="${i}" data-axe="y" aria-label="y du sommet ${nomSommet(i)}"></td>
        <td><button type="button" class="icone" data-supprimer="${i}" title="Supprimer le sommet ${nomSommet(i)}" aria-label="Supprimer le sommet ${nomSommet(i)}" ${etat.saisies.length <= 3 ? 'disabled' : ''}>×</button></td>`;
      tr.querySelector('[data-axe="x"]').value = s.x;
      tr.querySelector('[data-axe="y"]').value = s.y;
      dom.corpsPoints.appendChild(tr);
    });
  }

  /** Convertit les saisies en points. Retourne { points } ou { erreur }. */
  function lirePoints() {
    if (etat.saisies.length < 3) {
      return { erreur: 'Il faut au moins trois sommets.' };
    }
    const points = [];
    for (let i = 0; i < etat.saisies.length; i++) {
      const x = lireNombre(etat.saisies[i].x);
      const y = lireNombre(etat.saisies[i].y);
      if (Number.isNaN(x) || Number.isNaN(y)) {
        return { erreur: `Coordonnées du sommet ${nomSommet(i)} incomplètes ou invalides.` };
      }
      points.push({ x, y });
    }
    return { points };
  }

  /** Met à jour le polygone dès que les saisies sont valides (temps réel). */
  function majPolygone() {
    const r = lirePoints();
    dom.corpsPoints.querySelectorAll('input').forEach((input) => {
      const v = etat.saisies[input.dataset.i][input.dataset.axe];
      input.classList.toggle('invalide', Number.isNaN(lireNombre(v)));
    });
    if (r.erreur) {
      afficherMessage(dom.msgPolygone, r.erreur + ' Le dernier polygone valide reste affiché.');
      return;
    }
    afficherMessage(dom.msgPolygone, '');
    etat.points = r.points;
    rafraichir();
  }

  dom.corpsPoints.addEventListener('input', (e) => {
    const { i, axe } = e.target.dataset;
    if (i === undefined) return;
    etat.saisies[i][axe] = e.target.value;
    majPolygone();
  });

  dom.corpsPoints.addEventListener('click', (e) => {
    const bouton = e.target.closest('[data-supprimer]');
    if (!bouton || etat.saisies.length <= 3) return;
    etat.saisies.splice(Number(bouton.dataset.supprimer), 1);
    afficherTablePoints();
    majPolygone();
  });

  dom.btnAjouterPoint.addEventListener('click', () => {
    etat.saisies.push({ x: '', y: '' });
    afficherTablePoints();
    majPolygone();
    dom.corpsPoints.querySelector('tr:last-child input').focus();
  });

  /* ------------------------------------------------------------------ */
  /*  2. Menu des transformations                                        */
  /* ------------------------------------------------------------------ */

  function remplirMenu() {
    Transformations.CATALOGUE.forEach((t, i) => {
      const option = document.createElement('option');
      option.value = t.id;
      option.textContent = `${i + 1}. ${t.nom}`;
      dom.choixTransformation.appendChild(option);
    });
  }

  function definitionCourante() {
    return Transformations.trouver(dom.choixTransformation.value);
  }

  /** Affiche les champs nécessaires (k, ou a et b) pour la transformation choisie. */
  function afficherParametres() {
    const def = definitionCourante();
    dom.zoneParametres.innerHTML = '';
    if (def.parametres.length === 0) {
      dom.zoneParametres.innerHTML = '<p class="aide">Aucun paramètre.</p>';
    }
    def.parametres.forEach((p) => {
      const label = document.createElement('label');
      label.className = 'champ';
      label.innerHTML = `<span>${p.libelle}</span><input type="text" inputmode="decimal" data-param="${p.id}">`;
      label.querySelector('input').value = p.defaut;
      dom.zoneParametres.appendChild(label);
    });
    afficherMessage(dom.msgTransformation, '');
    majApercu();
  }

  /** Lit les paramètres saisis. Retourne { params } ou { erreur }. */
  function lireParametres() {
    const def = definitionCourante();
    const params = {};
    dom.zoneParametres.querySelectorAll('[data-param]').forEach((input) => {
      params[input.dataset.param] = lireNombre(input.value);
    });
    const erreur = Transformations.valider(def.id, params);
    return erreur ? { erreur } : { params };
  }

  /** Aperçu en direct de la matrice de la transformation choisie. */
  function majApercu() {
    const r = lireParametres();
    dom.apercuMatrice.innerHTML = r.erreur
      ? '<span class="aide">—</span>'
      : htmlMatrice(definitionCourante().matrice(r.params));
    dom.zoneParametres.querySelectorAll('[data-param]').forEach((input) => {
      input.classList.toggle('invalide', Number.isNaN(lireNombre(input.value)));
    });
  }

  dom.choixTransformation.addEventListener('change', afficherParametres);
  dom.zoneParametres.addEventListener('input', () => {
    afficherMessage(dom.msgTransformation, '');
    majApercu();
  });

  dom.formApplication.addEventListener('submit', (e) => {
    e.preventDefault();
    const r = lireParametres();
    if (r.erreur) {
      afficherMessage(dom.msgTransformation, r.erreur);
      return;
    }
    afficherMessage(dom.msgTransformation, '');
    etat.historique.push(Transformations.creer(definitionCourante().id, r.params));
    rafraichir();
  });

  /* ------------------------------------------------------------------ */
  /*  3. Historique, annulation, réinitialisation                        */
  /* ------------------------------------------------------------------ */

  dom.btnAnnuler.addEventListener('click', () => {
    etat.historique.pop();
    rafraichir();
  });

  dom.btnReinitialiser.addEventListener('click', () => {
    etat.historique = [];
    rafraichir();
  });

  dom.caseEtapes.addEventListener('change', () => {
    etat.afficherEtapes = dom.caseEtapes.checked;
    rafraichir();
  });

  /* ------------------------------------------------------------------ */
  /*  4. Exemples de démonstration                                       */
  /* ------------------------------------------------------------------ */

  function remplirExemples() {
    EXEMPLES.forEach((ex) => {
      const bouton = document.createElement('button');
      bouton.type = 'button';
      bouton.className = 'exemple';
      bouton.innerHTML = `<strong>${ex.titre}</strong><span>${ex.description}</span>`;
      bouton.addEventListener('click', () => chargerExemple(ex));
      dom.listeExemples.appendChild(bouton);
    });
  }

  function chargerExemple(ex) {
    etat.saisies = ex.points.map((p) => ({ x: String(p.x), y: String(p.y) }));
    etat.historique = ex.transformations.map((t) => Transformations.creer(t.id, t.params));
    afficherTablePoints();
    majPolygone();
  }

  /* ------------------------------------------------------------------ */
  /*  Calcul et affichage de l'état courant                              */
  /* ------------------------------------------------------------------ */

  function rafraichir() {
    const matrices = etat.historique.map((t) => t.matrice);

    // Matrice composée M = Tn · … · T2 · T1, puis P' = M · P pour chaque sommet.
    const M = Matrices.composer(matrices);
    const transforme = Matrices.transformerPolygone(M, etat.points);

    // Polygones intermédiaires (après T1, après T2 · T1, …), sans le dernier.
    const etapes = [];
    if (etat.afficherEtapes) {
      for (let i = 1; i < matrices.length; i++) {
        etapes.push(Matrices.transformerPolygone(Matrices.composer(matrices.slice(0, i)), etat.points));
      }
    }

    repere.dessiner({ original: etat.points, transforme, etapes });
    afficherHistorique();
    afficherComposition(M);
    afficherCoordonnees(transforme);
  }

  function afficherHistorique() {
    dom.historique.innerHTML = '';
    dom.historiqueVide.hidden = etat.historique.length > 0;
    dom.btnAnnuler.disabled = etat.historique.length === 0;
    dom.btnReinitialiser.disabled = etat.historique.length === 0;

    etat.historique.forEach((t, i) => {
      const li = document.createElement('li');
      li.innerHTML = `
        <div class="etape-entete"><span class="symbole">T${indice(i + 1)}</span>${t.libelle}</div>
        ${htmlMatrice(t.matrice, true)}`;
      dom.historique.appendChild(li);
    });
  }

  function afficherComposition(M) {
    const n = etat.historique.length;
    if (n === 0) {
      dom.formule.textContent = 'Aucune transformation : M = I (identité).';
    } else {
      const produit = [];
      for (let i = n; i >= 1; i--) produit.push(`T${indice(i)}`);
      dom.formule.innerHTML =
        `M = ${produit.join(' · ')}` +
        (n > 1 ? `<br><span class="aide">T${indice(1)} est appliquée en premier, donc placée à droite.</span>` : '');
    }
    dom.matriceComposee.innerHTML = htmlMatrice(M);
  }

  function afficherCoordonnees(transforme) {
    const lignes = etat.points
      .map(
        (p, i) => `
        <tr>
          <th scope="row">${nomSommet(i)}</th>
          <td>${texteCoordonnees(p)}</td>
          <td class="fleche">→</td>
          <td class="transforme">${nomSommet(i)}' ${texteCoordonnees(transforme[i])}</td>
        </tr>`
      )
      .join('');
    dom.tableCoordonnees.innerHTML = `<tbody>${lignes}</tbody>`;
  }

  /* ------------------------------------------------------------------ */
  /*  Démarrage                                                          */
  /* ------------------------------------------------------------------ */

  remplirMenu();
  afficherParametres();
  remplirExemples();
  afficherTablePoints();
  majPolygone();

  // Redessine quand la zone du canvas change de taille.
  new ResizeObserver(() => repere.dessiner()).observe(dom.canvas);
})();
