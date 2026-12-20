import { createTheme, type ThemeMode } from '@rneui/themed';
import { DarkTheme, DefaultTheme } from 'expo-router';

// Tailwind-style blue + slate scales.
const blue = {
    400: '#60A5FA',
    500: '#3B82F6',
    600: '#2563EB'
};

const slate = {
    50: '#F8FAFC',
    100: '#F1F5F9',
    200: '#E2E8F0',
    300: '#CBD5E1',
    400: '#94A3B8',
    500: '#64748B',
    600: '#475569',
    700: '#334155',
    800: '#1E293B',
    900: '#0F172A'
};

// RNE semantics: `white` = surface (Card, Dialog), `black` = text,
// `background` = screen/ListItem background.
const lightColors = {
    primary: blue[600],
    secondary: slate[600],
    background: slate[50],
    white: '#FFFFFF',
    black: slate[900],
    grey0: slate[700],
    grey1: slate[600],
    grey2: slate[500],
    grey3: slate[400],
    grey4: slate[300],
    grey5: slate[200],
    greyOutline: slate[300],
    searchBg: slate[100],
    divider: slate[200],
    disabled: slate[300],
    success: '#16A34A',
    warning: '#D97706',
    error: '#DC2626'
};

const darkColors = {
    primary: blue[500],
    secondary: slate[400],
    background: slate[900],
    white: slate[800],
    black: slate[100],
    grey0: slate[200],
    grey1: slate[300],
    grey2: slate[400],
    grey3: slate[500],
    grey4: slate[600],
    grey5: slate[700],
    greyOutline: slate[600],
    searchBg: slate[800],
    divider: slate[700],
    disabled: slate[600],
    success: '#22C55E',
    warning: '#F59E0B',
    error: '#F87171'
};

export const radius = { sm: 8, md: 12 };

// Navigation theme (headers, tab bars, screen backgrounds) from the same palette.
export const makeNavTheme = (mode: ThemeMode) => {
    const base = mode === 'dark' ? DarkTheme : DefaultTheme;
    const c = mode === 'dark' ? darkColors : lightColors;
    return {
        ...base,
        colors: {
            ...base.colors,
            primary: c.primary,
            background: c.background,
            card: c.white,
            text: c.black,
            border: c.divider,
            notification: c.error
        }
    };
};

export const makeTheme = (mode: ThemeMode) =>
    createTheme({
        mode,
        lightColors,
        darkColors,
        components: {
            Text: (_props, theme) => ({
                style: { color: theme.colors.black },
                h1Style: { fontWeight: '700' },
                h2Style: { fontWeight: '700' },
                h3Style: { fontWeight: '600' },
                h4Style: { fontWeight: '600' }
            }),
            Button: {
                radius: radius.sm,
                titleStyle: { fontWeight: '600', fontSize: 16 },
                buttonStyle: { margin: 3, paddingVertical: 12, paddingHorizontal: 16 }
            },
            Input: (_props, theme) => ({
                containerStyle: { paddingHorizontal: 0 },
                inputContainerStyle: {
                    borderWidth: 1,
                    borderBottomWidth: 1,
                    borderColor: theme.colors.greyOutline,
                    borderRadius: radius.sm,
                    backgroundColor: theme.colors.white,
                    paddingHorizontal: 12
                },
                inputStyle: { color: theme.colors.black, fontSize: 16 },
                labelStyle: {
                    color: theme.colors.grey1,
                    fontSize: 14,
                    fontWeight: '500',
                    marginBottom: 6
                },
                placeholderTextColor: theme.colors.grey3
            }),
            Card: (_props, theme) => ({
                containerStyle: {
                    borderRadius: radius.md,
                    borderColor: theme.colors.grey5,
                    backgroundColor: theme.colors.white,
                    shadowOpacity: 0,
                    elevation: 0
                }
            }),
            CardDivider: (_props, theme) => ({
                color: theme.colors.divider
            }),
            ListItem: (_props, theme) => ({
                containerStyle: { backgroundColor: theme.colors.background }
            }),
            ListItemTitle: (_props, theme) => ({
                style: { color: theme.colors.black, fontWeight: '500' }
            }),
            ListItemSubtitle: (_props, theme) => ({
                style: { color: theme.colors.grey2 }
            }),
            CheckBox: (_props, theme) => ({
                containerStyle: {
                    backgroundColor: 'transparent',
                    borderWidth: 0,
                    marginLeft: 0,
                    paddingHorizontal: 0
                },
                textStyle: { color: theme.colors.black, fontWeight: '400' },
                checkedColor: theme.colors.primary,
                uncheckedColor: theme.colors.grey3
            }),
            Switch: {
                color: 'primary'
            },
            Overlay: (_props, theme) => ({
                overlayStyle: {
                    borderRadius: radius.md,
                    backgroundColor: theme.colors.white,
                    padding: 20
                }
            }),
            Dialog: (_props, theme) => ({
                overlayStyle: {
                    borderRadius: radius.md,
                    backgroundColor: theme.colors.white
                }
            }),
            DialogTitle: (_props, theme) => ({
                titleStyle: { color: theme.colors.black, fontWeight: '600' }
            }),
            Divider: (_props, theme) => ({
                color: theme.colors.divider
            })
        }
    });
