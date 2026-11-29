import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Link from "@mui/material/Link";
import TextField from "@mui/material/TextField";
import Toolbar from "@mui/material/Toolbar";
import { Outlet, Link as RouterLink } from "react-router";

const MAIN_CONTENT_ID = "main-content";
// Header and page content share one width, so their left and right edges line up.
const CONTENT_MAX_WIDTH = "lg";

/** Layout for every page: skip link, header, and the routed page inside <main>. */
export function AppShell() {
  return (
    <>
      <SkipLink />
      <AppBar position="static" color="default" elevation={1}>
        <Container maxWidth={CONTENT_MAX_WIDTH}>
          {/* Phones: name and button on row 1, search on row 2. Wider screens: one row. */}
          <Toolbar disableGutters sx={{ flexWrap: "wrap", columnGap: 2, rowGap: 1, py: 1 }}>
            <Link
              component={RouterLink}
              to="/"
              variant="h6"
              color="inherit"
              underline="none"
              noWrap
              sx={{ flexShrink: 0 }}
            >
              Course Marketplace
            </Link>
            <CourseSearchField />
            {/* Login comes with the bff-gateway plan (OIDC through the BFF). */}
            <Button
              variant="contained"
              sx={{ ml: "auto", flexShrink: 0, whiteSpace: "nowrap", order: { xs: 2, sm: 3 } }}
            >
              Log in
            </Button>
          </Toolbar>
        </Container>
      </AppBar>
      <Container
        component="main"
        maxWidth={CONTENT_MAX_WIDTH}
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        sx={{ py: 4, outline: "none" }}
      >
        <Outlet />
      </Container>
    </>
  );
}

/** First focusable element; visible only when focused, for keyboard and screen reader users. */
function SkipLink() {
  return (
    <Link
      href={`#${MAIN_CONTENT_ID}`}
      sx={{
        position: "absolute",
        left: 8,
        top: -48,
        zIndex: "tooltip",
        p: 1,
        bgcolor: "background.paper",
        "&:focus": { top: 8 },
      }}
    >
      Skip to content
    </Link>
  );
}

/** Placeholder: the catalog plan connects it to course search. */
function CourseSearchField() {
  return (
    <Box
      component="search"
      sx={{
        order: { xs: 3, sm: 2 },
        flexBasis: { xs: "100%", sm: 0 },
        flexGrow: 1,
        minWidth: 0,
        maxWidth: { sm: 480 },
      }}
    >
      <TextField
        type="search"
        size="small"
        fullWidth
        placeholder="Search courses"
        slotProps={{ htmlInput: { "aria-label": "Search courses" } }}
      />
    </Box>
  );
}
