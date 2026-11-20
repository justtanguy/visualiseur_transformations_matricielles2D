# Visualiseur de transformations matricielles 2D

Application web (HTML, CSS, JavaScript, Canvas API) qui applique des transformations géométriques matricielles à un polygone et affiche le résultat dans un repère cartésien.

Deuxième livrable du cours de mathématiques. L'énoncé se trouve dans [`docs/enonce_deuxieme_livrable.pdf`](docs/enonce_deuxieme_livrable.pdf).

![Capture de l'application](docs/capture.png)

## Lancer l'application

Il n'y a rien à installer : ouvrez `index.html` dans un navigateur (double-clic). Il n'y a ni dépendance ni serveur.

Pour lancer les tests des calculs (si Node.js est installé) :

```bash
node tests/tests.js
```

## Utilisation

1. **Polygone** : saisissez les coordonnées (x, y) des sommets, au moins trois. Les sommets sont reliés dans l'ordre de saisie. Le bouton « + Ajouter un sommet » ajoute une ligne et la croix supprime un sommet (il en reste toujours au moins trois). Le dessin se met à jour pendant la frappe. Une coordonnée invalide est signalée en rouge, et le dernier polygone valide reste affiché. La virgule et le point sont tous les deux acceptés comme séparateur décimal.
2. **Transformation** : choisissez l'une des 9 transformations dans la liste. Si elle a besoin d'un paramètre (k pour les échelles et l'homothétie, a et b pour la translation), un champ apparaît. La matrice correspondante est affichée en direct. Cliquez sur **Appliquer** (ou appuyez sur Entrée).
3. **Composition** : chaque transformation appliquée s'ajoute aux précédentes. L'**historique** affiche la séquence T₁, T₂, … avec la matrice de chaque étape.
4. **Annuler** retire la dernière transformation. **Réinitialiser** les retire toutes et ramène au polygone original.
5. La carte **Matrice composée** affiche le produit M = Tₙ · … · T₁. La carte **Coordonnées** affiche l'image de chaque sommet (A → A', B → B', …).
6. La case **Étapes intermédiaires** affiche en gris le polygone après chaque étape.
7. Les boutons **Exemples** chargent les démonstrations demandées dans l'énoncé.

Sur le repère, le polygone original est bleu en pointillés et le polygone transformé est orange. Le repère se recadre automatiquement pour que l'origine et les deux polygones restent visibles. Les deux axes ont la même échelle, pour que les rotations ne soient pas déformées.

## Organisation du code

```
index.html              Structure de la page
css/style.css           Mise en forme
js/matrices.js          Calcul matriciel : produits, composition, coordonnées homogènes (aucun accès au DOM)
js/transformations.js   Une fonction par transformation + catalogue utilisé par l'interface
js/exemples.js          Exemples de démonstration
js/repere.js            Classe Repere : dessin du repère et des polygones sur le canvas
js/app.js               Interface : lecture des champs, historique, mise à jour de l'affichage
tests/tests.js          Tests des calculs (node tests/tests.js)
```

La logique métier (`matrices.js`, `transformations.js`) est séparée de l'affichage (`repere.js`) et de l'interface (`app.js`). Les fichiers de calcul ne touchent pas à la page, ce qui permet de les tester directement avec Node.js.

## Implémentation des matrices

### Représentation des points

Chaque point P(x, y) est un **vecteur-colonne en coordonnées homogènes** :

```
    ⎡ x ⎤
P = ⎢ y ⎥
    ⎣ 1 ⎦
```

Toutes les transformations sont donc des **matrices 3×3**. Le bloc 2×2 en haut à gauche est la matrice vue en cours. La 3e colonne sert à la translation.

**Pourquoi des coordonnées homogènes ?** Une translation (x, y) → (x + a, y + b) n'est pas linéaire : elle déplace l'origine, alors que toute matrice 2×2 envoie (0, 0) sur (0, 0). En ajoutant une 3e coordonnée égale à 1, la translation devient une multiplication matricielle comme les autres :

```
⎡ 1 0 a ⎤ ⎡ x ⎤   ⎡ x + a ⎤
⎢ 0 1 b ⎥ ⎢ y ⎥ = ⎢ y + b ⎥
⎣ 0 0 1 ⎦ ⎣ 1 ⎦   ⎣   1   ⎦
```

### Les 9 matrices

Seul le bloc 2×2 est écrit ci-dessous (sauf pour la translation). Le code complète chaque matrice en 3×3 avec `0 0 1` en dernière ligne et `0 0` en dernière colonne.

| # | Transformation | Matrice | Effet |
|---|---|---|---|
| 1 | Échelle horizontale, facteur k | `[k 0; 0 1]` | (x, y) → (kx, y) |
| 2 | Échelle verticale, facteur k | `[1 0; 0 k]` | (x, y) → (x, ky) |
| 3 | Translation de vecteur (a, b) | `[1 0 a; 0 1 b; 0 0 1]` | (x, y) → (x + a, y + b) |
| 4 | Symétrie d'axe x | `[1 0; 0 −1]` | (x, y) → (x, −y) |
| 5 | Symétrie d'axe y | `[−1 0; 0 1]` | (x, y) → (−x, y) |
| 6 | Rotation de 90° | `[0 −1; 1 0]` | (x, y) → (−y, x) |
| 7 | Rotation de 180° | `[−1 0; 0 −1]` | (x, y) → (−x, −y) |
| 8 | Rotation de 270° | `[0 1; −1 0]` | (x, y) → (y, −x) |
| 9 | Homothétie de rapport k, centre O | `[k 0; 0 k]` | (x, y) → (kx, ky) |

Les rotations (sens antihoraire, centre O) viennent de la formule générale `[cos θ  −sin θ; sin θ  cos θ]`. Pour 90°, 180° et 270°, le code écrit directement les valeurs exactes (0, 1, −1) au lieu d'appeler `Math.cos`, parce que `Math.cos(Math.PI / 2)` vaut 6,1·10⁻¹⁷ et pas exactement 0.

Pour k, la valeur 0 est refusée parce qu'elle écrase la figure sur un axe ou sur un point. Les valeurs négatives et décimales sont acceptées.

### Multiplication matrice-vecteur

`multiplierMatriceVecteur(M, v)` calcule (M · v)ᵢ = Σⱼ Mᵢⱼ · vⱼ, c'est-à-dire :

```
x' = M₁₁·x + M₁₂·y + M₁₃
y' = M₂₁·x + M₂₂·y + M₂₃
```

`multiplierMatrices(A, B)` calcule (A · B)ᵢⱼ = Σₖ Aᵢₖ · Bₖⱼ.

### Composition et ordre

T₂ ∘ T₁ signifie « appliquer T₁, puis T₂ ». Comme les points sont des vecteurs-colonnes, la première transformation est la plus proche du vecteur, donc à droite :

```
P' = T₂ · (T₁ · P) = (T₂ · T₁) · P
```

Pour n transformations, la matrice composée est **M = Tₙ · … · T₂ · T₁**. La fonction `composer` part de l'identité et multiplie chaque nouvelle matrice **à gauche** (M ← T · M). L'application calcule M une seule fois, puis P' = M · P pour chaque sommet. Les tests vérifient que ce résultat est identique à l'application des transformations une par une.

Le produit matriciel n'est pas commutatif : en général T₂ · T₁ ≠ T₁ · T₂. L'exemple 3 ci-dessous le montre.

## Exemples de compositions

Chaque exemple peut être chargé en un clic dans l'application. Les résultats ci-dessous sont ceux calculés par `tests/tests.js`.

### 1. Triangle avec trois transformations

Triangle A(1 ; 1), B(3 ; 1), C(2 ; 3).
T₁ = échelle horizontale k = 2, T₂ = rotation de 90°, T₃ = symétrie d'axe x.

```
M = T₃ · T₂ · T₁ = [1 0; 0 −1] · [0 −1; 1 0] · [2 0; 0 1] = [0 −1; −2 0]
```

| Sommet | Image |
|---|---|
| A(1 ; 1) | A'(−1 ; −2) |
| B(3 ; 1) | B'(−1 ; −6) |
| C(2 ; 3) | C'(−3 ; −4) |

Vérification pour A : l'échelle donne (2 ; 1), la rotation de 90° donne (−1 ; 2), la symétrie d'axe x donne (−1 ; −2).

### 2. Quadrilatère avec deux transformations

Quadrilatère A(1 ; 1), B(4 ; 1), C(5 ; 3), D(2 ; 3).
T₁ = homothétie k = 1,5, T₂ = rotation de 180°.

```
M = T₂ · T₁ = [−1 0; 0 −1] · [1,5 0; 0 1,5] = [−1,5 0; 0 −1,5]
```

| Sommet | Image |
|---|---|
| A(1 ; 1) | A'(−1,5 ; −1,5) |
| B(4 ; 1) | B'(−6 ; −1,5) |
| C(5 ; 3) | C'(−7,5 ; −4,5) |
| D(2 ; 3) | D'(−3 ; −4,5) |

Le résultat revient à une homothétie de rapport −1,5.

### 3. Translation combinée avec une rotation

Triangle A(1 ; 1), B(3 ; 1), C(1 ; 2), avec la translation de vecteur (3 ; 1) et la rotation de 90°.

**Translation puis rotation** (T₁ = translation, T₂ = rotation) :

```
            ⎡ 0 −1 0 ⎤ ⎡ 1 0 3 ⎤   ⎡ 0 −1 −1 ⎤
M = R · T = ⎢ 1  0 0 ⎥ ⎢ 0 1 1 ⎥ = ⎢ 1  0  3 ⎥
            ⎣ 0  0 1 ⎦ ⎣ 0 0 1 ⎦   ⎣ 0  0  1 ⎦
```

A'(−2 ; 4), B'(−2 ; 6), C'(−3 ; 4).

**Rotation puis translation** (T₁ = rotation, T₂ = translation) :

```
            ⎡ 1 0 3 ⎤ ⎡ 0 −1 0 ⎤   ⎡ 0 −1 3 ⎤
M = T · R = ⎢ 0 1 1 ⎥ ⎢ 1  0 0 ⎥ = ⎢ 1  0 1 ⎥
            ⎣ 0 0 1 ⎦ ⎣ 0  0 1 ⎦   ⎣ 0  0 1 ⎦
```

A'(2 ; 2), B'(2 ; 4), C'(1 ; 2).

Le résultat n'est pas le même : quand la translation vient en premier, elle est elle aussi tournée par la rotation, d'où le vecteur (−1 ; 3) dans la 3e colonne au lieu de (3 ; 1).
