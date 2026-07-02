import { createTheme } from '@mui/material/styles';

export const colors = {
  darkPurple: '#2E1A47',
  purple: '#5B2C8E',
  lightPurple: '#E8DEFF',
  yellow: '#F5C518',
  white: '#FFFFFF',
};

const theme = createTheme({
  palette: {
    primary: {
      main: colors.purple,
      dark: '#3E1F61',
      light: '#8E5BB5',
      contrastText: colors.white,
    },
    secondary: {
      main: colors.yellow,
      dark: '#C9A000',
      light: '#FFE566',
      contrastText: colors.darkPurple,
    },
    background: {
      default: colors.darkPurple,
      paper: colors.white,
    },
    text: {
      primary: '#1A1028',
      secondary: '#5C5470',
    },
    success: {
      main: '#7CB342',
    },
    error: {
      main: '#C62828',
    },
  },
  typography: {
    fontFamily: '"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    h4: {
      fontWeight: 600,
    },
    h6: {
      fontWeight: 600,
    },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: colors.darkPurple,
        },
        '#root': {
          width: '100%',
          maxWidth: '100%',
          margin: 0,
          textAlign: 'initial',
          border: 'none',
          minHeight: '100svh',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          borderRadius: 8,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 600,
        },
      },
    },
  },
});

export default theme;
