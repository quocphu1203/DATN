import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Appearance } from 'react-native';

export type ThemeMode = 'light' | 'dark';

type ColorPalette = {
  background: string;
  surface: string;
  surfaceAlt: string;
  primary: string;
  primarySoft: string;
  secondary: string;
  text: string;
  textMuted: string;
  borderSoft: string;
  accent: string;
  danger: string;
  chip: string;
};

const darkColors: ColorPalette = {
  background: '#070816',
  surface: '#111325',
  surfaceAlt: '#181A30',
  primary: '#ff6b9d',
  primarySoft: 'rgba(255, 107, 157, 0.12)',
  secondary: '#6C5CE7',
  text: '#f5f5ff',
  textMuted: '#a0a3c2',
  borderSoft: '#252743',
  accent: '#00d8ff',
  danger: '#ff4d6a',
  chip: '#222445',
};

const lightColors: ColorPalette = {
  background: '#f7f8ff',
  surface: '#ffffff',
  surfaceAlt: '#eef1ff',
  primary: '#ff5f8f',
  primarySoft: 'rgba(255, 95, 143, 0.12)',
  secondary: '#4a5ed0',
  text: '#0f1024',
  textMuted: '#5a5f75',
  borderSoft: '#dfe2f2',
  accent: '#007ea7',
  danger: '#d7263d',
  chip: '#eef1ff',
};

const radius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
};

const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

const typography = {
  heading: 24,
  title: 20,
  body: 14,
  small: 12,
};

const shadow = {
  soft: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 10,
  },
};

const buildTheme = (mode: ThemeMode) => ({
  colors: mode === 'light' ? lightColors : darkColors,
  radius,
  spacing,
  typography,
  shadow,
});

export type Theme = ReturnType<typeof buildTheme>;

type ThemeContextValue = {
  mode: ThemeMode;
  isDark: boolean;
  theme: Theme;
  setMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
};

const initialMode: ThemeMode =
  Appearance.getColorScheme() === 'light' ? 'light' : 'dark';

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [mode, setModeState] = useState<ThemeMode>(initialMode);
  const userOverrideRef = useRef<ThemeMode | null>(null);

  useEffect(() => {
    const listener = Appearance.addChangeListener(({ colorScheme }) => {
      if (userOverrideRef.current) return;
      const next = colorScheme === 'light' ? 'light' : 'dark';
      setModeState(next);
    });

    return () => listener.remove();
  }, []);

  const setMode = useCallback((nextMode: ThemeMode) => {
    userOverrideRef.current = nextMode;
    setModeState(nextMode);
  }, []);

  const toggleTheme = useCallback(() => {
    setMode(mode === 'dark' ? 'light' : 'dark');
  }, [mode, setMode]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      isDark: mode === 'dark',
      theme: buildTheme(mode),
      setMode,
      toggleTheme,
    }),
    [mode, setMode, toggleTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
};

export const makeThemedStyles = <T,>(
  factory: (theme: Theme) => T,
): (() => T) => {
  return () => {
    const { theme } = useTheme();
    return useMemo(() => factory(theme), [theme]);
  };
};
