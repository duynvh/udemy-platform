import { createTheme } from "@mui/material/styles";

/**
 * App theme with light and dark color schemes. CSS variables plus the "media" selector make the
 * browser pick the scheme from the system setting (prefers-color-scheme), with no flash on load.
 */
export const theme = createTheme({
  cssVariables: { colorSchemeSelector: "media" },
  colorSchemes: { light: true, dark: true },
  components: {
    // Sentence case: easier to read, and Chrome computes the accessible name from the shown text
    // (MUI's default uppercase made screen readers announce "LOG IN").
    MuiButton: { styleOverrides: { root: { textTransform: "none" } } },
  },
});
