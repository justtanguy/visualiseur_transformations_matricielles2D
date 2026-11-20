/**
 * repere.js — Affichage du repère cartésien et des polygones (Canvas API).
 *
 * Ce fichier ne fait AUCUN calcul de transformation : il reçoit des listes
 * de points déjà calculées et se contente de les dessiner.
 *
 * Le repère s'adapte automatiquement (zoom et centrage) pour que l'origine,
 * le polygone original et le polygone transformé restent toujours visibles.
 * Les deux axes ont la même échelle, pour que les rotations et les
 * symétries ne soient pas déformées à l'écran.
 */
(function (global) {
  'use strict';

  const COULEURS = {
    fond: '#ffffff',
    grille: '#e8ecf2',
    axes: '#334155',
    texteAxes: '#64748b',
    original: '#2563eb',
    originalFond: 'rgba(37, 99, 235, 0.08)',
    transforme: '#ea580c',
    transformeFond: 'rgba(234, 88, 12, 0.18)',
    etape: '#94a3b8',
  };

  /** Écart visé (en pixels) entre deux graduations. */
  const ECART_GRADUATIONS_PX = 70;
  /** Marge autour des figures, en proportion de la zone visible. */
  const MARGE = 0.15;

  /** Lettre du sommet n° i : A, B, …, Z, A1, B1, … */
  function nomSommet(i) {
    const lettre = String.fromCharCode(65 + (i % 26));
    const tour = Math.floor(i / 26);
    return tour === 0 ? lettre : lettre + tour;
  }

  /** Arrondit une graduation pour l'affichage (évite 0.30000000000000004). */
  function texteGraduation(v) {
    return String(Number(v.toFixed(10)));
  }

  class Repere {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.donnees = { original: [], transforme: [], etapes: [] };
    }

    /**
     * Redessine tout. `donnees` = { original, transforme, etapes }
     * (etapes = polygones intermédiaires, facultatif).
     * Sans argument, redessine les dernières données (ex. après un redimensionnement).
     */
    dessiner(donnees) {
      if (donnees) this.donnees = { etapes: [], ...donnees };
      this._ajusterTaille();
      this._calculerVue();

      const pas = this._pasGraduation();
      this._dessinerGrille(pas);
      this._dessinerAxes(pas);

      for (const etape of this.donnees.etapes) {
        this._dessinerPolygone(etape, {
          contour: COULEURS.etape,
          tirets: [3, 4],
          epaisseur: 1,
        });
      }
      this._dessinerPolygone(this.donnees.original, {
        contour: COULEURS.original,
        remplissage: COULEURS.originalFond,
        tirets: [6, 4],
        epaisseur: 2,
        suffixe: '',
      });
      this._dessinerPolygone(this.donnees.transforme, {
        contour: COULEURS.transforme,
        remplissage: COULEURS.transformeFond,
        epaisseur: 2.5,
        suffixe: "'",
      });
    }

    /* ----------------------------- Taille ----------------------------- */

    /** Adapte la résolution du canvas à sa taille à l'écran (écrans haute densité). */
    _ajusterTaille() {
      const dpr = global.devicePixelRatio || 1;
      const rect = this.canvas.getBoundingClientRect();
      this.largeur = Math.max(rect.width, 1);
      this.hauteur = Math.max(rect.height, 1);
      const l = Math.round(this.largeur * dpr);
      const h = Math.round(this.hauteur * dpr);
      if (this.canvas.width !== l || this.canvas.height !== h) {
        this.canvas.width = l;
        this.canvas.height = h;
      }
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ctx.fillStyle = COULEURS.fond;
      this.ctx.fillRect(0, 0, this.largeur, this.hauteur);
    }

    /* ---------------------- Zoom et changement de repère ---------------------- */

    /** Calcule le zoom et le centre pour que tous les points soient visibles. */
    _calculerVue() {
      const tous = [
        { x: 0, y: 0 }, // l'origine reste toujours visible
        ...this.donnees.original,
        ...this.donnees.transforme,
        ...this.donnees.etapes.flat(),
      ];
      let xmin = Math.min(...tous.map((p) => p.x));
      let xmax = Math.max(...tous.map((p) => p.x));
      let ymin = Math.min(...tous.map((p) => p.y));
      let ymax = Math.max(...tous.map((p) => p.y));

      // Taille minimale de la zone visible : évite un zoom infini sur une petite figure.
      const etendueX = Math.max(xmax - xmin, 4);
      const etendueY = Math.max(ymax - ymin, 4);

      this.echelle = Math.min(
        this.largeur / (etendueX * (1 + 2 * MARGE)),
        this.hauteur / (etendueY * (1 + 2 * MARGE))
      );
      this.centreX = (xmin + xmax) / 2;
      this.centreY = (ymin + ymax) / 2;
    }

    /** Coordonnées mathématiques → pixels (l'axe y de l'écran est vers le bas). */
    versEcran(x, y) {
      return {
        sx: this.largeur / 2 + (x - this.centreX) * this.echelle,
        sy: this.hauteur / 2 - (y - this.centreY) * this.echelle,
      };
    }

    /** Pixels → coordonnées mathématiques. */
    versMonde(sx, sy) {
      return {
        x: this.centreX + (sx - this.largeur / 2) / this.echelle,
        y: this.centreY - (sy - this.hauteur / 2) / this.echelle,
      };
    }

    /** Pas des graduations : 1, 2 ou 5 × 10ⁿ, pour environ 70 px entre deux traits. */
    _pasGraduation() {
      const brut = ECART_GRADUATIONS_PX / this.echelle;
      const puissance = Math.pow(10, Math.floor(Math.log10(brut)));
      for (const facteur of [1, 2, 5, 10]) {
        if (facteur * puissance >= brut) return facteur * puissance;
      }
      return 10 * puissance;
    }

    /* ----------------------------- Dessin ----------------------------- */

    _dessinerGrille(pas) {
      const ctx = this.ctx;
      const coinHG = this.versMonde(0, 0);
      const coinBD = this.versMonde(this.largeur, this.hauteur);

      ctx.save();
      ctx.strokeStyle = COULEURS.grille;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = Math.ceil(coinHG.x / pas) * pas; x <= coinBD.x; x += pas) {
        const { sx } = this.versEcran(x, 0);
        ctx.moveTo(Math.round(sx) + 0.5, 0);
        ctx.lineTo(Math.round(sx) + 0.5, this.hauteur);
      }
      for (let y = Math.ceil(coinBD.y / pas) * pas; y <= coinHG.y; y += pas) {
        const { sy } = this.versEcran(0, y);
        ctx.moveTo(0, Math.round(sy) + 0.5);
        ctx.lineTo(this.largeur, Math.round(sy) + 0.5);
      }
      ctx.stroke();
      ctx.restore();
    }

    _dessinerAxes(pas) {
      const ctx = this.ctx;
      const O = this.versEcran(0, 0);
      const coinHG = this.versMonde(0, 0);
      const coinBD = this.versMonde(this.largeur, this.hauteur);

      ctx.save();
      ctx.strokeStyle = COULEURS.axes;
      ctx.fillStyle = COULEURS.axes;
      ctx.lineWidth = 1.5;

      // Axe x avec flèche
      ctx.beginPath();
      ctx.moveTo(0, O.sy);
      ctx.lineTo(this.largeur, O.sy);
      ctx.stroke();
      this._fleche(this.largeur - 2, O.sy, 0);

      // Axe y avec flèche
      ctx.beginPath();
      ctx.moveTo(O.sx, this.hauteur);
      ctx.lineTo(O.sx, 0);
      ctx.stroke();
      this._fleche(O.sx, 2, -Math.PI / 2);

      // Graduations et nombres
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillStyle = COULEURS.texteAxes;
      ctx.lineWidth = 1;

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let x = Math.ceil(coinHG.x / pas) * pas; x <= coinBD.x; x += pas) {
        if (Math.abs(x) < pas / 2) continue;
        const { sx } = this.versEcran(x, 0);
        if (sx > this.largeur - 20) continue; // laisse la place à la flèche
        ctx.beginPath();
        ctx.moveTo(sx, O.sy - 4);
        ctx.lineTo(sx, O.sy + 4);
        ctx.stroke();
        ctx.fillText(texteGraduation(x), sx, O.sy + 6);
      }

      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let y = Math.ceil(coinBD.y / pas) * pas; y <= coinHG.y; y += pas) {
        if (Math.abs(y) < pas / 2) continue;
        const { sy } = this.versEcran(0, y);
        if (sy < 20) continue;
        ctx.beginPath();
        ctx.moveTo(O.sx - 4, sy);
        ctx.lineTo(O.sx + 4, sy);
        ctx.stroke();
        ctx.fillText(texteGraduation(y), O.sx - 7, sy);
      }

      // Noms des axes et origine
      ctx.fillStyle = COULEURS.axes;
      ctx.font = 'italic 14px Georgia, serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText('x', this.largeur - 6, O.sy - 6);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('y', O.sx + 8, 4);
      ctx.textAlign = 'right';
      ctx.fillText('O', O.sx - 5, O.sy + 4);
      ctx.restore();
    }

    _fleche(x, y, angle) {
      const ctx = this.ctx;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-9, -4);
      ctx.lineTo(-9, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    /**
     * Dessine un polygone fermé (sommets reliés dans l'ordre de saisie).
     * Si `suffixe` est défini, les sommets sont nommés (A, B, … ou A', B', …).
     */
    _dessinerPolygone(points, style) {
      if (!points || points.length < 2) return;
      const ctx = this.ctx;
      const ecran = points.map((p) => this.versEcran(p.x, p.y));

      ctx.save();
      ctx.beginPath();
      ecran.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
      ctx.closePath();
      if (style.remplissage) {
        ctx.fillStyle = style.remplissage;
        ctx.fill();
      }
      ctx.setLineDash(style.tirets || []);
      ctx.lineWidth = style.epaisseur || 2;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = style.contour;
      ctx.stroke();
      ctx.setLineDash([]);

      if (style.suffixe !== undefined) {
        // Centre de gravité des sommets : on écarte les noms vers l'extérieur.
        const gx = ecran.reduce((s, p) => s + p.sx, 0) / ecran.length;
        const gy = ecran.reduce((s, p) => s + p.sy, 0) / ecran.length;

        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ecran.forEach((p, i) => {
          ctx.fillStyle = style.contour;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, 3.5, 0, 2 * Math.PI);
          ctx.fill();

          let dx = p.sx - gx;
          let dy = p.sy - gy;
          const n = Math.hypot(dx, dy) || 1;
          dx = (dx / n) * 14;
          dy = (dy / n) * 14;
          const texte = nomSommet(i) + style.suffixe;
          ctx.lineWidth = 3;
          ctx.strokeStyle = COULEURS.fond;
          ctx.strokeText(texte, p.sx + dx, p.sy + dy);
          ctx.fillText(texte, p.sx + dx, p.sy + dy);
        });
      }
      ctx.restore();
    }
  }

  Repere.nomSommet = nomSommet;
  global.Repere = Repere;
})(typeof window !== 'undefined' ? window : globalThis);
