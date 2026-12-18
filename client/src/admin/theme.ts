import { defaultTheme, type RaThemeOptions } from 'react-admin';
import { createTheme } from '@mui/material/styles';

const sansFont = '"Manrope", system-ui, -apple-system, sans-serif';
const displayFont = '"Cormorant Garamond", Georgia, serif';

// Unified 432 Editorial × Sage Cream admin theme matching the main portal (zero TS errors)
const themeOptions: RaThemeOptions = {
  ...defaultTheme,
  palette: {
    mode: 'light',
    primary: { main: '#031A29', light: '#16374C', dark: '#02111B', contrastText: '#F7F5F0' },
    secondary: { main: '#2F8F6F', light: '#47A887', dark: '#216C52', contrastText: '#FFFFFF' },
    success: { main: '#2F8F6F', contrastText: '#FFFFFF' },
    warning: { main: '#A67C52', contrastText: '#FFFFFF' },
    error: { main: '#B54A35', contrastText: '#FFFFFF' },
    background: { default: '#F7F5F0', paper: '#FFFFFF' },
    text: { primary: '#031A29', secondary: '#50606C' },
    divider: '#D9D6CE',
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: sansFont,
    h4: { fontFamily: displayFont, fontWeight: 700, letterSpacing: '-0.02em' },
    h5: { fontFamily: displayFont, fontWeight: 700, letterSpacing: '-0.01em' },
    h6: { fontWeight: 700 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    ...defaultTheme.components,
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          borderColor: '#D9D6CE',
        },
        elevation1: {
          border: '1px solid #E4E0D6',
          boxShadow: '0 10px 28px -14px rgba(3, 26, 41, 0.14)',
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: '#031A29',
          color: '#F7F5F0',
          boxShadow: '0 8px 24px -12px rgba(3, 26, 41, 0.45)',
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: '#FFFCF7',
          borderRight: '1px solid #E4E0D6',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          paddingLeft: 16,
          paddingRight: 16,
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 600,
          borderRadius: 999,
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          overflowWrap: 'anywhere',
          verticalAlign: 'middle',
          maxWidth: 380,
          fontSize: '0.92rem',
          padding: '14px 16px',
          borderBottomColor: '#ECE8DD',
        },
        head: {
          fontWeight: 700,
          fontSize: '0.82rem',
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          color: '#50606C',
          backgroundColor: '#F3EFE6',
          whiteSpace: 'nowrap',
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          '&.RaDatagrid-row:hover, &.MuiTableRow-hover:hover': {
            backgroundColor: '#F2F7F4',
          },
        },
      },
    },
  },
};

export const adminTheme = createTheme(themeOptions as Parameters<typeof createTheme>[0]);
