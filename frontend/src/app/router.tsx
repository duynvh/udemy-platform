import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import { Link as RouterLink, type RouteObject } from "react-router";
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

/** Empty home page; the catalog plan fills it with featured courses. */
function HomePage() {
  return (
    <Typography variant="h4" component="h1">
      Find your next course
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
