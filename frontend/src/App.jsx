import React, { useState, useEffect, Suspense, lazy } from "react";
import { CurrencyProvider } from "./context/CurrencyContext";
import { RouterProvider, useRouter } from "./context/RouterContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ConciergeWidget from "./components/ConciergeWidget";
import SEO from "./components/SEO";
import { ROUTE_SEO } from "./config/seoConfig";
import { getGuideBySlug } from "./data/travelGuides";
import { initAnalytics } from "./utils/analytics";
import Home from "./pages/Home";
import ReservePage from "./pages/ReservePage";

const SuitesPage = lazy(() => import("./pages/SuitesPage"));
const ExperiencesPage = lazy(() => import("./pages/ExperiencesPage"));
const DiningPage = lazy(() => import("./pages/DiningPage"));
const AttractionsPage = lazy(() => import("./pages/AttractionsPage"));
const GalleryPage = lazy(() => import("./pages/GalleryPage"));
const ConciergePage = lazy(() => import("./pages/ConciergePage"));
const FeedbackPage = lazy(() => import("./pages/FeedbackPage"));
const GuidePage = lazy(() => import("./pages/GuidePage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));
const AdminPage = lazy(() => import("./pages/AdminPage"));
const AiConciergeModal = lazy(() => import("./components/AiConciergeModal"));

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error("Mulberry Homestays UI Error:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="p-5 text-center bg-linen min-vh-100 d-flex flex-column justify-content-center align-items-center">
          <h2 className="font-serif mb-2">Mulberry Homestays</h2>
          <p className="text-secondary-stone mb-4">An unexpected issue occurred rendering this view.</p>
          <button
            type="button"
            className="btn-espresso"
            onClick={() => window.location.assign("/")}
          >
            Return to Home
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppShell() {
  const { pathname } = useRouter();
  const [isAiChatOpen, setIsAiChatOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    initAnalytics();
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, (window.scrollY / docHeight) * 100) : 0;
      setScrollProgress(pct);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  const guideSlug = pathname.startsWith("/guide/")
    ? pathname.slice("/guide/".length)
    : "";
  const matchedGuide = guideSlug ? getGuideBySlug(guideSlug) : null;
  const isKnownIndexable =
    pathname === "/" ||
    pathname === "/guide" ||
    Boolean(matchedGuide) ||
    Boolean(ROUTE_SEO[pathname]?.indexable);

  const renderPage = () => {
    if (pathname === "/guide") {
      return <GuidePage />;
    }
    if (matchedGuide) {
      return <GuidePage slug={matchedGuide.slug} />;
    }
    switch (pathname) {
      case "/suites":
        return <SuitesPage />;
      case "/experiences":
        return <ExperiencesPage />;
      case "/dining":
        return <DiningPage />;
      case "/attractions":
        return <AttractionsPage />;
      case "/gallery":
        return <GalleryPage />;
      case "/reserve":
        return <ReservePage />;
      case "/concierge":
        return <ConciergePage />;
      case "/feedback":
        return <FeedbackPage />;
      case "/admin":
        return <AdminPage />;
      case "/":
        return <Home />;
      default:
        return <NotFoundPage pathname={pathname} />;
    }
  };

  return (
    <div className="d-flex flex-column min-vh-100">
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>
      <SEO
        pathname={pathname}
        noindex={pathname === "/admin" || !isKnownIndexable}
      />
      <div className="scroll-progress-track" aria-hidden="true">
        <div className="scroll-progress-fill" style={{ width: `${scrollProgress}%` }}></div>
      </div>

      <Navbar onOpenAiChat={() => setIsAiChatOpen(true)} />

      <main id="main-content" tabIndex={-1} className="flex-grow-1">
        <Suspense
          fallback={
            <div className="section-pad text-center bg-linen text-muted-stone small min-vh-100 d-flex align-items-center justify-content-center">
              Loading page...
            </div>
          }
        >
          {renderPage()}
        </Suspense>
      </main>

      <Footer />

      <ConciergeWidget onOpenAiChat={() => setIsAiChatOpen(true)} />

      {isAiChatOpen && (
        <Suspense fallback={null}>
          <AiConciergeModal isOpen={isAiChatOpen} onClose={() => setIsAiChatOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CurrencyProvider>
        <RouterProvider>
          <AppShell />
        </RouterProvider>
      </CurrencyProvider>
    </ErrorBoundary>
  );
}
