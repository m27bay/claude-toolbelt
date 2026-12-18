# claude-toolbelt

Marketplace de mods personnels pour Claude Code et l'app Claude.

## Installation

```
/plugin marketplace add m27bay/claude-toolbelt
/plugin install claude-toolbelt@claude-toolbelt
```

## Plugins

### claude-toolbelt

Une bande affichée au-dessus du prompt, sur le terminal, le bureau, VS Code et mobile :

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/bande.svg">
  <img alt="Rendu de la bande sur les surfaces graphiques" src="docs/bande-clair.svg">
</picture>

- **Contexte** : pourcentage de la fenêtre de contexte utilisée.
- **Autocompact** : part du seuil d'auto-compaction atteinte (100 % = la compaction se lance). Le seuil est relu toutes les 30 s, par une estimation locale qui n'envoie aucune requête. Masqué si l'auto-compaction est coupée.
- **Quota 5 heures** et **quota hebdomadaire** : pourcentage consommé.
- **Tests** : résultat de la dernière commande de tests lancée (`N tests réussis` ou `N échecs sur M tests`).

Les pourcentages passent du vert (< 70 %) à l'orange (70-90 %) puis au rouge (> 90 %). Sur les surfaces graphiques, chaque valeur a un anneau de progression et la bande a une mascotte. Le bouton ▾ / ▸ replie le détail.

Frameworks de tests reconnus : `unittest`, `dotnet test` (sortie anglaise ou française), `pytest`, `jest`, `vitest` et `cargo test`. Le résumé est lu dans la sortie des commandes Bash et PowerShell.

Les tests du plugin sont dans [claude-toolbelt/claude-toolbelt.test.tsx](claude-toolbelt/claude-toolbelt.test.tsx).

## Structure

```
.claude-plugin/marketplace.json   déclaration du marketplace
claude-toolbelt/                  plugin (hooks, types, tests)
```

## Licence

[MIT](LICENSE)
