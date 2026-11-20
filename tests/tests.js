/**
 * Tests des calculs matriciels — à lancer avec : node tests/tests.js
 * (aucune dépendance). Vérifie chaque matrice, l'ordre de composition
 * et les résultats des exemples de démonstration.
 */
'use strict';
const Matrices = require('../js/matrices.js');
const T = require('../js/transformations.js');
const EXEMPLES = require('../js/exemples.js');

let reussis = 0;
let echoues = 0;

function egal(p, attendu, nom) {
  const ok =
    Math.abs(p.x - attendu.x) < 1e-9 && Math.abs(p.y - attendu.y) < 1e-9;
  if (ok) reussis++;
  else echoues++;
  console.log(`${ok ? '✔' : '✘'} ${nom} → (${Matrices.formater(p.x)} ; ${Matrices.formater(p.y)})` +
    (ok ? '' : `  attendu (${attendu.x} ; ${attendu.y})`));
}

const P = { x: 2, y: 1 };
const img = (M) => Matrices.transformerPoint(M, P);

console.log('— Transformations individuelles sur P(2 ; 1) —');
egal(img(T.echelleHorizontale(3)), { x: 6, y: 1 }, 'Échelle horizontale k = 3');
egal(img(T.echelleVerticale(3)), { x: 2, y: 3 }, 'Échelle verticale k = 3');
egal(img(T.translation(4, -2)), { x: 6, y: -1 }, 'Translation (4 ; −2)');
egal(img(T.symetrieAxeX()), { x: 2, y: -1 }, "Symétrie d'axe x");
egal(img(T.symetrieAxeY()), { x: -2, y: 1 }, "Symétrie d'axe y");
egal(img(T.rotation90()), { x: -1, y: 2 }, 'Rotation 90°');
egal(img(T.rotation180()), { x: -2, y: -1 }, 'Rotation 180°');
egal(img(T.rotation270()), { x: 1, y: -2 }, 'Rotation 270°');
egal(img(T.homothetie(-0.5)), { x: -1, y: -0.5 }, 'Homothétie k = −0,5');

console.log('\n— Composition —');
// Translation (3 ; 1) puis rotation 90° : M = R · Tr
const TR = Matrices.composer([T.translation(3, 1), T.rotation90()]);
egal(img(TR), { x: -2, y: 5 }, 'Translation puis rotation');
const RT = Matrices.composer([T.rotation90(), T.translation(3, 1)]);
egal(img(RT), { x: 2, y: 3 }, 'Rotation puis translation (résultat différent)');
// Rotation 90° trois fois = rotation 270°
egal(img(Matrices.composer([T.rotation90(), T.rotation90(), T.rotation90()])),
  img(T.rotation270()), '3 × rotation 90° = rotation 270°');
// Composition = application successive
const suite = [T.echelleHorizontale(2), T.translation(-1, 4), T.symetrieAxeY()];
let Q = P;
for (const M of suite) Q = Matrices.transformerPoint(M, Q);
egal(img(Matrices.composer(suite)), Q, 'Matrice composée = application étape par étape');

console.log('\n— Exemples de démonstration —');
for (const ex of EXEMPLES) {
  const ts = ex.transformations.map((t) => T.creer(t.id, t.params));
  const M = Matrices.composer(ts.map((t) => t.matrice));
  const res = Matrices.transformerPolygone(M, ex.points);
  console.log(`${ex.titre} : ${ts.map((t) => t.libelle).join(' → ')}`);
  console.log('  M =', JSON.stringify(M.map((l) => l.map((v) => Number(Matrices.formater(v))))));
  console.log('  ' + ex.points.map((p, i) =>
    `(${p.x} ; ${p.y}) → (${Matrices.formater(res[i].x)} ; ${Matrices.formater(res[i].y)})`).join('   '));
}

console.log(`\n${reussis} test(s) réussi(s), ${echoues} échec(s).`);
process.exit(echoues ? 1 : 0);
