export interface BrandSystemColors {
  name: string;
  primaryColor: string;
  primaryDark: string;
  primaryLight: string;
  backgroundDark: string;
  backgroundPanel: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
}

export interface BrandVisualLanguage {
  mood: string;
  contrast: string;
  texture: string;
  redUsage: string;
  avoidPrimaryColors: string[];
  typography: string;
  composition: string;
}

export interface BrandSystem {
  brand: BrandSystemColors;
  visualLanguage: BrandVisualLanguage;
  rules: string[];
}
