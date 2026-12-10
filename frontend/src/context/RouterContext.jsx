import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

const RouterContext = createContext(null);

function parseLocation() {
  const path = window.location.pathname || "/";
  const normalized = path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
  return {
    pathname: normalized,
    search: window.location.search || "",
  };
}

export function RouterProvider({ children }) {
  const [loc, setLoc] = useState(parseLocation);
  const [routeState, setRouteState] = useState(() => window.history.state || null);

  useEffect(() => {
    const onPopState = () => {
      setLoc(parseLocation());
      setRouteState(window.history.state || null);
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = useCallback((to, options = {}) => {
    const url = new URL(to, window.location.origin);
    const nextPath =
      url.pathname.length > 1 && url.pathname.endsWith("/")
        ? url.pathname.slice(0, -1)
        : url.pathname;
    const nextSearch = url.search || "";
    const nextState = options.state || null;

    if (options.replace) {
      window.history.replaceState(nextState, "", `${nextPath}${nextSearch}`);
    } else {
      window.history.pushState(nextState, "", `${nextPath}${nextSearch}`);
    }

    setLoc({ pathname: nextPath, search: nextSearch });
    setRouteState(nextState);

    if (url.hash) {
      setTimeout(() => {
        document.getElementById(url.hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, []);

  const searchParams = new URLSearchParams(loc.search);

  return (
    <RouterContext.Provider
      value={{
        pathname: loc.pathname,
        search: loc.search,
        searchParams,
        routeState,
        navigate,
      }}
    >
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter() {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error("useRouter must be used inside RouterProvider");
  }
  return ctx;
}

export function Link({ to, state, replace, onClick, children, className = "", style, ...rest }) {
  const { navigate } = useRouter();

  const handleClick = (e) => {
    if (onClick) onClick(e);
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    ) {
      return;
    }
    e.preventDefault();
    navigate(to, { state, replace });
  };

  return (
    <a href={to} onClick={handleClick} className={className} style={style} {...rest}>
      {children}
    </a>
  );
}
