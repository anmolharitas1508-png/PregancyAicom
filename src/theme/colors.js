export const colors = {
  background: '#FFF7FC',
  surface: '#FFFFFF',
  ink: '#21164D',
  muted: '#756D91',
  pink: '#F02D91',
  palePink: '#FFE5F2',
  border: '#F2E5EF',
  green: '#438C6A',
  lavender: '#EDE1FF',
  error: '#B3261E',
  // Tile behind the illustrated SVG icons (src/assets/icons).
  iconTile: '#FFE5F2',
  // Icon drawn on iconTile.
  iconTileInk: '#F02D91',
};

export const themeColors = {
  light: colors,
  dark: {
    background: '#101225',
    surface: '#1D203B',
    ink: '#FFFFFF',
    muted: '#C4C5DA',
    pink: '#F46BB5',
    palePink: '#34233F',
    border: '#383B5A',
    green: '#79C7A0',
    lavender: '#A78BFA',
    error: '#FF8A83',
    // A light rose tile, so the icons keep their own colours in dark mode.
    iconTile: '#F6D7E8',
    // A deeper pink that stays clear on the light tile.
    iconTileInk: '#C2186F',
  },
};
