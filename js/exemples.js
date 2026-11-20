/**
 * exemples.js — Démonstrations demandées dans l'énoncé (section 6.3).
 * Chaque exemple = un polygone + une suite de transformations
 * (dans l'ordre d'application).
 */
(function (global) {
  'use strict';

  const EXEMPLES = [
    {
      id: 'triangle',
      titre: 'Triangle, 3 transformations',
      description:
        "Échelle horizontale (k = 2), puis rotation de 90°, puis symétrie d'axe x.",
      points: [
        { x: 1, y: 1 },
        { x: 3, y: 1 },
        { x: 2, y: 3 },
      ],
      transformations: [
        { id: 'echelle-h', params: { k: 2 } },
        { id: 'rotation-90', params: {} },
        { id: 'symetrie-x', params: {} },
      ],
    },
    {
      id: 'quadrilatere',
      titre: 'Quadrilatère, 2 transformations',
      description: 'Homothétie de rapport 1,5, puis rotation de 180°.',
      points: [
        { x: 1, y: 1 },
        { x: 4, y: 1 },
        { x: 5, y: 3 },
        { x: 2, y: 3 },
      ],
      transformations: [
        { id: 'homothetie', params: { k: 1.5 } },
        { id: 'rotation-180', params: {} },
      ],
    },
    {
      id: 'translation-rotation',
      titre: 'Translation puis rotation',
      description: 'Translation de vecteur (3 ; 1), puis rotation de 90°.',
      points: [
        { x: 1, y: 1 },
        { x: 3, y: 1 },
        { x: 1, y: 2 },
      ],
      transformations: [
        { id: 'translation', params: { a: 3, b: 1 } },
        { id: 'rotation-90', params: {} },
      ],
    },
    {
      id: 'rotation-translation',
      titre: 'Rotation puis translation',
      description:
        "Mêmes transformations dans l'ordre inverse : le résultat change (non-commutativité).",
      points: [
        { x: 1, y: 1 },
        { x: 3, y: 1 },
        { x: 1, y: 2 },
      ],
      transformations: [
        { id: 'rotation-90', params: {} },
        { id: 'translation', params: { a: 3, b: 1 } },
      ],
    },
  ];

  global.EXEMPLES = EXEMPLES;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = EXEMPLES;
  }
})(typeof window !== 'undefined' ? window : globalThis);
