import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import { useEffect } from "react";
import { useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import { AboutPage, ContactPage, FaqPage, LegalPage, LoginPage, ServicesPage } from "./pages/PublicPages";
import { BookingPage, BookingSuccessPage } from "./pages/BookingPages";
import { PatientDashboard, ProfilePage } from "./pages/PatientPages";
import AdminWorkspace from "./pages/AdminWorkspace";
import "./platform.css";
import "./brand-enhancements.css";
import "./interface-polish.css";
import "./toast.css";

/** تصميم «عيادة الأفق الهادئ»: غلاف تطبيق بسيط يتيح واجهة عربية طبية هادئة. */
function Router() {
  // make sure to consider if you need authentication for certain routes
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/about"} component={AboutPage} />
      <Route path={"/services"} component={ServicesPage} />
      <Route path={"/book-appointment"} component={BookingPage} />
      <Route path={"/booking-success"} component={BookingSuccessPage} />
      <Route path={"/contact"} component={ContactPage} />
      <Route path={"/faq"} component={FaqPage} />
      <Route path={"/privacy-policy"}>{() => <LegalPage type="privacy" />}</Route>
      <Route path={"/terms"}>{() => <LegalPage type="terms" />}</Route>
      <Route path={"/cancellation-policy"}>{() => <LegalPage type="cancellation" />}</Route>
      <Route path={"/medical-disclaimer"}>{() => <LegalPage type="disclaimer" />}</Route>
      <Route path={"/login"}>{() => <LoginPage mode="login" />}</Route>
      <Route path={"/register"}>{() => <LoginPage mode="register" />}</Route>
      <Route path={"/forgot-password"}>{() => <LoginPage mode="forgot" />}</Route>
      <Route path={"/reset-password"}>{() => <LoginPage mode="reset" />}</Route>
      <Route path={"/dashboard"} component={PatientDashboard} />
      <Route path={"/profile"} component={ProfilePage} />
      <Route path={"/admin"} component={AdminWorkspace} />
      <Route path={"/admin/appointments"} component={AdminWorkspace} />
      <Route path={"/admin/calendar"} component={AdminWorkspace} />
      <Route path={"/admin/schedule"} component={AdminWorkspace} />
      <Route path={"/admin/services"} component={AdminWorkspace} />
      <Route path={"/admin/branches"} component={AdminWorkspace} />
      <Route path={"/admin/patients"} component={AdminWorkspace} />
      <Route path={"/admin/users"} component={AdminWorkspace} />
      <Route path={"/admin/content"} component={AdminWorkspace} />
      <Route path={"/admin/notifications"} component={AdminWorkspace} />
      <Route path={"/admin/audit-log"} component={AdminWorkspace} />
      <Route path={"/admin/settings"} component={AdminWorkspace} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

function ScrollToTop() {
  const [location] = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [location]);

  return null;
}

function RouteTransition() {
  const [location] = useLocation();
  const isAdminRoute = location.startsWith("/admin");

  return (
    <div
      key={location}
      className={isAdminRoute ? "route-transition route-transition--instant" : "route-transition"}
    >
      <Router />
    </div>
  );
}

// NOTE: About Theme
// - First choose a default theme according to your design style (dark or light bg), than change color palette in index.css
//   to keep consistent foreground/background color across components
// - If you want to make theme switchable, pass `switchable` ThemeProvider and use `useTheme` hook

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
        // switchable
      >
        <TooltipProvider>
          <Toaster />
          <ScrollToTop />
          <RouteTransition />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
