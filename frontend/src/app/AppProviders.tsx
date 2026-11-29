import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import { QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { createQueryClient } from "./queryClient";
import { theme } from "./theme";

/** Theme, CSS baseline, and server-state cache. Shared by main.tsx and the tests. */
export function AppProviders({ children }: { children: ReactNode }) {
  // One client per mounted app, also per test: no cache leaks between tests.
  const [queryClient] = useState(createQueryClient);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </ThemeProvider>
  );
}
