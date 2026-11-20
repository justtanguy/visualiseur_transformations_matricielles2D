/**
 * matrices.js — Calcul matriciel (logique métier pure, aucun accès au DOM).
 *
 * Conventions mathématiques utilisées dans tout le projet :
 *  - Un point P(x, y) du plan est représenté par un VECTEUR-COLONNE en
 *    coordonnées homogènes :
 *
 *            ⎡ x ⎤
 *        P = ⎢ y ⎥
 *            ⎣ 1 ⎦
 *
 *  - Toutes les transformations sont des matrices 3×3. La partie 2×2 en haut
 *    à gauche contient la transformation linéaire (échelle, symétrie,
 *    rotation, homothétie) et la 3e colonne contient la translation :
 *
 *        ⎡ a  b  tx ⎤
 *        ⎢ c  d  ty ⎥
 *        ⎣ 0  0  1  ⎦
 *
 *    Les coordonnées homogènes sont nécessaires pour la translation : en 2D,
 *    une translation n'est pas linéaire (elle déplace l'origine), elle ne peut
 *    donc pas s'écrire avec une matrice 2×2. En ajoutant la 3e coordonnée 1,
 *    elle devient une simple multiplication matricielle.
 *
 *  - Une matrice est stockée comme un tableau de lignes : M[i][j] est
 *    l'élément de la ligne i et de la colonne j.
 */
(function (global) {
  'use strict';

  /** Seuil sous lequel une valeur est considérée comme nulle (bruit flottant). */
  const EPSILON = 1e-10;

  /**
   * Matrice identité n×n : 1 sur la diagonale, 0 ailleurs.
   * C'est l'élément neutre de la multiplication : I · M = M · I = M.
   */
  function identite(n = 3) {
    const I = [];
    for (let i = 0; i < n; i++) {
      I.push([]);
      for (let j = 0; j < n; j++) {
        I[i].push(i === j ? 1 : 0);
      }
    }
    return I;
  }

  /**
   * Produit matriciel A · B.
   * Condition : nombre de colonnes de A = nombre de lignes de B.
   * Définition : (A · B)[i][j] = Σₖ A[i][k] · B[k][j]
   * (ligne i de A « fois » colonne j de B).
   */
  function multiplierMatrices(A, B) {
    const lignesA = A.length;
    const colonnesA = A[0].length;
    const colonnesB = B[0].length;
    if (colonnesA !== B.length) {
      throw new Error(
        `Dimensions incompatibles : ${lignesA}×${colonnesA} · ${B.length}×${colonnesB}`
      );
    }

    const C = [];
    for (let i = 0; i < lignesA; i++) {
      C.push([]);
      for (let j = 0; j < colonnesB; j++) {
        let somme = 0;
        for (let k = 0; k < colonnesA; k++) {
          somme += A[i][k] * B[k][j];
        }
        C[i].push(somme);
      }
    }
    return C;
  }

  /**
   * Produit matrice-vecteur M · v (v est un vecteur-colonne).
   * Définition : (M · v)[i] = Σⱼ M[i][j] · v[j]
   *
   * Exemple avec une matrice 3×3 et P = (x, y, 1)ᵀ :
   *   x' = M[0][0]·x + M[0][1]·y + M[0][2]·1
   *   y' = M[1][0]·x + M[1][1]·y + M[1][2]·1
   *   1  = M[2][0]·x + M[2][1]·y + M[2][2]·1
   */
  function multiplierMatriceVecteur(M, v) {
    if (M[0].length !== v.length) {
      throw new Error(
        `Dimensions incompatibles : matrice ${M.length}×${M[0].length} · vecteur ${v.length}`
      );
    }
    const resultat = [];
    for (let i = 0; i < M.length; i++) {
      let somme = 0;
      for (let j = 0; j < v.length; j++) {
        somme += M[i][j] * v[j];
      }
      resultat.push(somme);
    }
    return resultat;
  }

  /**
   * Composition de transformations.
   *
   * Les matrices sont données DANS L'ORDRE D'APPLICATION : [T1, T2, …, Tn]
   * (on applique d'abord T1, puis T2, …).
   *
   * Comme les points sont des vecteurs-colonnes, la matrice appliquée en
   * premier est celle qui est la plus proche du vecteur, donc à DROITE :
   *
   *     Tn ∘ … ∘ T2 ∘ T1  ⟶  M = Tn · … · T2 · T1   et   P' = M · P
   *
   * À chaque étape, la nouvelle matrice est donc multipliée À GAUCHE du
   * produit déjà calculé : M ← T · M.
   * L'ordre compte : en général T2 · T1 ≠ T1 · T2.
   */
  function composer(matricesDansOrdreApplication) {
    return matricesDansOrdreApplication.reduce(
      (produit, T) => multiplierMatrices(T, produit),
      identite(3)
    );
  }

  /** Point {x, y} → vecteur-colonne homogène [x, y, 1]. */
  function versHomogene(point) {
    return [point.x, point.y, 1];
  }

  /**
   * Vecteur homogène [x, y, w] → point {x, y}.
   * Avec nos matrices (dernière ligne 0 0 1), w vaut toujours 1 ; on divise
   * quand même par w pour respecter la définition générale.
   */
  function depuisHomogene(v) {
    return { x: v[0] / v[2], y: v[1] / v[2] };
  }

  /** Image d'un point par la matrice M : P' = M · P. */
  function transformerPoint(M, point) {
    return depuisHomogene(multiplierMatriceVecteur(M, versHomogene(point)));
  }

  /** Image de chaque sommet d'un polygone par la matrice M. */
  function transformerPolygone(M, points) {
    return points.map((p) => transformerPoint(M, p));
  }

  /**
   * Supprime le bruit des nombres à virgule flottante pour l'affichage
   * (ex. 2.0000000000000004 → 2, -0 → 0).
   */
  function nettoyer(valeur) {
    if (Math.abs(valeur) < EPSILON) return 0;
    const arrondi = Math.round(valeur * 1e9) / 1e9;
    return arrondi === 0 ? 0 : arrondi;
  }

  /** Formate un nombre pour l'affichage (4 décimales max., sans zéros inutiles). */
  function formater(valeur, decimales = 4) {
    const v = Number(nettoyer(valeur).toFixed(decimales));
    return String(v === 0 ? 0 : v);
  }

  const Matrices = {
    identite,
    multiplierMatrices,
    multiplierMatriceVecteur,
    composer,
    versHomogene,
    depuisHomogene,
    transformerPoint,
    transformerPolygone,
    nettoyer,
    formater,
  };

  global.Matrices = Matrices;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Matrices;
  }
})(typeof window !== 'undefined' ? window : globalThis);
