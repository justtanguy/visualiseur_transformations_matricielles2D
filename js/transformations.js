/**
 * transformations.js — Les 9 transformations demandées, chacune avec sa
 * fonction qui construit sa matrice 3×3 en coordonnées homogènes.
 *
 * Rappel : la partie 2×2 en haut à gauche est la matrice « vue en cours »,
 * la 3e ligne/colonne sert aux coordonnées homogènes (translation).
 */
(function (global) {
  'use strict';

  /* ------------------------------------------------------------------ */
  /*  Une fonction par transformation                                    */
  /* ------------------------------------------------------------------ */

  /**
   * 1. Changement d'échelle horizontal de facteur k : (x, y) → (k·x, y)
   *      ⎡ k 0 ⎤
   *      ⎣ 0 1 ⎦
   */
  function echelleHorizontale(k) {
    return [
      [k, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
  }

  /**
   * 2. Changement d'échelle vertical de facteur k : (x, y) → (x, k·y)
   *      ⎡ 1 0 ⎤
   *      ⎣ 0 k ⎦
   */
  function echelleVerticale(k) {
    return [
      [1, 0, 0],
      [0, k, 0],
      [0, 0, 1],
    ];
  }

  /**
   * 3. Translation de vecteur (a, b) : (x, y) → (x + a, y + b)
   * Impossible avec une matrice 2×2 → coordonnées homogènes :
   *      ⎡ 1 0 a ⎤ ⎡ x ⎤   ⎡ x + a ⎤
   *      ⎢ 0 1 b ⎥ ⎢ y ⎥ = ⎢ y + b ⎥
   *      ⎣ 0 0 1 ⎦ ⎣ 1 ⎦   ⎣   1   ⎦
   */
  function translation(a, b) {
    return [
      [1, 0, a],
      [0, 1, b],
      [0, 0, 1],
    ];
  }

  /**
   * 4. Symétrie d'axe x (abscisses) : (x, y) → (x, −y)
   *      ⎡ 1  0 ⎤
   *      ⎣ 0 −1 ⎦
   */
  function symetrieAxeX() {
    return [
      [1, 0, 0],
      [0, -1, 0],
      [0, 0, 1],
    ];
  }

  /**
   * 5. Symétrie d'axe y (ordonnées) : (x, y) → (−x, y)
   *      ⎡ −1 0 ⎤
   *      ⎣  0 1 ⎦
   */
  function symetrieAxeY() {
    return [
      [-1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
  }

  /*
   * Rotations d'angle θ, sens antihoraire, centre O :
   *      ⎡ cos θ  −sin θ ⎤
   *      ⎣ sin θ   cos θ ⎦
   * Pour 90°, 180° et 270° on écrit les valeurs exactes de cos et sin
   * (0, 1 ou −1) au lieu d'appeler Math.cos/Math.sin, ce qui évite les
   * erreurs d'arrondi (Math.cos(Math.PI / 2) vaut 6.1e-17 et pas 0).
   */

  /**
   * 6. Rotation de 90° : cos 90° = 0, sin 90° = 1 → (x, y) → (−y, x)
   *      ⎡ 0 −1 ⎤
   *      ⎣ 1  0 ⎦
   */
  function rotation90() {
    return [
      [0, -1, 0],
      [1, 0, 0],
      [0, 0, 1],
    ];
  }

  /**
   * 7. Rotation de 180° : cos 180° = −1, sin 180° = 0 → (x, y) → (−x, −y)
   *      ⎡ −1  0 ⎤
   *      ⎣  0 −1 ⎦
   */
  function rotation180() {
    return [
      [-1, 0, 0],
      [0, -1, 0],
      [0, 0, 1],
    ];
  }

  /**
   * 8. Rotation de 270° : cos 270° = 0, sin 270° = −1 → (x, y) → (y, −x)
   *      ⎡  0 1 ⎤
   *      ⎣ −1 0 ⎦
   */
  function rotation270() {
    return [
      [0, 1, 0],
      [-1, 0, 0],
      [0, 0, 1],
    ];
  }

  /**
   * 9. Homothétie de centre O et de rapport k : (x, y) → (k·x, k·y)
   *      ⎡ k 0 ⎤
   *      ⎣ 0 k ⎦
   */
  function homothetie(k) {
    return [
      [k, 0, 0],
      [0, k, 0],
      [0, 0, 1],
    ];
  }

  /* ------------------------------------------------------------------ */
  /*  Catalogue utilisé par l'interface                                  */
  /* ------------------------------------------------------------------ */

  /** Paramètre k commun aux échelles et à l'homothétie (k = 0 écrase la figure). */
  const PARAM_K = { id: 'k', libelle: 'Facteur k', defaut: 2, nonNul: true };

  const CATALOGUE = [
    {
      id: 'echelle-h',
      nom: "Changement d'échelle horizontal",
      parametres: [PARAM_K],
      matrice: (p) => echelleHorizontale(p.k),
      libelle: (p) => `Échelle horizontale, k = ${p.k}`,
    },
    {
      id: 'echelle-v',
      nom: "Changement d'échelle vertical",
      parametres: [PARAM_K],
      matrice: (p) => echelleVerticale(p.k),
      libelle: (p) => `Échelle verticale, k = ${p.k}`,
    },
    {
      id: 'translation',
      nom: 'Translation de vecteur (a, b)',
      parametres: [
        { id: 'a', libelle: 'a (horizontal)', defaut: 2 },
        { id: 'b', libelle: 'b (vertical)', defaut: 1 },
      ],
      matrice: (p) => translation(p.a, p.b),
      libelle: (p) => `Translation de vecteur (${p.a} ; ${p.b})`,
    },
    {
      id: 'symetrie-x',
      nom: "Symétrie d'axe x (abscisses)",
      parametres: [],
      matrice: () => symetrieAxeX(),
      libelle: () => "Symétrie d'axe x",
    },
    {
      id: 'symetrie-y',
      nom: "Symétrie d'axe y (ordonnées)",
      parametres: [],
      matrice: () => symetrieAxeY(),
      libelle: () => "Symétrie d'axe y",
    },
    {
      id: 'rotation-90',
      nom: 'Rotation de 90° (antihoraire, centre O)',
      parametres: [],
      matrice: () => rotation90(),
      libelle: () => 'Rotation de 90°',
    },
    {
      id: 'rotation-180',
      nom: 'Rotation de 180° (antihoraire, centre O)',
      parametres: [],
      matrice: () => rotation180(),
      libelle: () => 'Rotation de 180°',
    },
    {
      id: 'rotation-270',
      nom: 'Rotation de 270° (antihoraire, centre O)',
      parametres: [],
      matrice: () => rotation270(),
      libelle: () => 'Rotation de 270°',
    },
    {
      id: 'homothetie',
      nom: 'Homothétie de rapport k (centre O)',
      parametres: [PARAM_K],
      matrice: (p) => homothetie(p.k),
      libelle: (p) => `Homothétie, k = ${p.k}`,
    },
  ];

  /** Retrouve la définition d'une transformation à partir de son id. */
  function trouver(id) {
    const def = CATALOGUE.find((t) => t.id === id);
    if (!def) throw new Error(`Transformation inconnue : ${id}`);
    return def;
  }

  /**
   * Vérifie les paramètres d'une transformation.
   * Retourne un message d'erreur, ou null si tout est correct.
   */
  function valider(id, params) {
    for (const p of trouver(id).parametres) {
      const v = params[p.id];
      if (typeof v !== 'number' || !Number.isFinite(v)) {
        return `Le paramètre « ${p.libelle} » doit être un nombre.`;
      }
      if (p.nonNul && v === 0) {
        return `Le paramètre « ${p.libelle} » doit être différent de 0 (sinon la figure est écrasée).`;
      }
    }
    return null;
  }

  /**
   * Crée une transformation prête à l'emploi : { id, params, matrice, libelle }.
   * Lève une erreur si les paramètres sont invalides.
   */
  function creer(id, params = {}) {
    const erreur = valider(id, params);
    if (erreur) throw new Error(erreur);
    const def = trouver(id);
    return {
      id,
      params: { ...params },
      matrice: def.matrice(params),
      libelle: def.libelle(params),
    };
  }

  const Transformations = {
    // Fonctions individuelles
    echelleHorizontale,
    echelleVerticale,
    translation,
    symetrieAxeX,
    symetrieAxeY,
    rotation90,
    rotation180,
    rotation270,
    homothetie,
    // Catalogue et utilitaires
    CATALOGUE,
    trouver,
    valider,
    creer,
  };

  global.Transformations = Transformations;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Transformations;
  }
})(typeof window !== 'undefined' ? window : globalThis);
