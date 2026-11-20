import React from "react";
import Home from "./pages/Home";
import { CurrencyProvider } from "./context/CurrencyContext";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error("Mulberry Hotel UI Error:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: "40px", background: "#0a0d0b", color: "#dfba73", minHeight: "100vh", fontFamily: "serif", textAlign: "center" }}>
          <h2>Mulberry Hotel & Reserve</h2>
          <p style={{ color: "#fff" }}>An issue occurred loading the sanctuary experience.</p>
          <pre style={{ background: "#151b17", padding: "20px", color: "#ff8080", maxWidth: "600px", margin: "20px auto", textAlign: "left" }}>
            {this.state.error?.toString()}
          </pre>
          <button 
            onClick={() => window.location.reload()} 
            style={{ background: "#dfba73", color: "#000", border: "none", padding: "12px 24px", cursor: "pointer", fontWeight: "bold" }}
          >
            Reload Sanctuary Experience
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <CurrencyProvider>
        <Home />
      </CurrencyProvider>
    </ErrorBoundary>
  );
}
