// Configuration des thèmes de cartes
// public/cards/themes.json ou src/config/cardThemes.js

export const cardThemes = {
  default: {
    id: 'default',
    name: 'Classique Tamalou',
    author: 'VFPO',
    description: 'Le jeu de cartes classique Tamalou avec design moderne',
    preview: '/cards/default/preview.png',
    paths: {
      backs: '/cards/default/backs',
      spades: '/cards/default/spades',
      hearts: '/cards/default/hearts',
      diamonds: '/cards/default/diamonds',
      clubs: '/cards/default/clubs',
      jokers: '/cards/default/jokers'
    }
  }
  // Ajoutez d'autres thèmes ici
  // cyberpunk: { ... },
  // medieval: { ... }
};

// Fonction pour obtenir un thème
export const getTheme = (themeId = 'default') => {
  return cardThemes[themeId] || cardThemes.default;
};

// Fonction pour lister tous les thèmes disponibles
export const getAllThemes = () => {
  return Object.values(cardThemes);
};

export default cardThemes;