import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import { Link as RouterLink, type RouteObject } from "react-router";
import { useGetPing } from "../shared/api/generated/ping-controller/ping-controller";
import { AppShell } from "./AppShell";

/** All routes. Feature modules add their pages as children of the shell. */
export const appRoutes: RouteObject[] = [
  {
    path: "/",
    Component: AppShell,
    children: [
      { index: true, Component: HomePage },
      { path: "*", Component: NotFoundPage },
    ],
  },
];

/** Home page; the catalog plan fills it with featured courses. For now it shows the API status. */
function HomePage() {
  return (
    <>
      <Typography variant="h4" component="h1" gutterBottom>
        Find your next course
      </Typography>
      <ApiStatus />
    </>
  );
}

/** Proves the path browser → BFF → backend with the generated client (T17). */
function ApiStatus() {
  const ping = useGetPing();
  const text = ping.isPending
    ? "API: checking…"
    : ping.isError
      ? "API: unavailable"
      : `API: ${ping.data.status ?? "unknown"}`;

  return (
    <Typography role="status" color="text.secondary">
      {text}
    </Typography>
  );
}

function NotFoundPage() {
  return (
    <>
      <Typography variant="h4" component="h1" gutterBottom>
        Page not found
      </Typography>
      <Link component={RouterLink} to="/">
        Go to the home page
      </Link>
    </>
  );
}
