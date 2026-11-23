import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";
import App from "./App";
import "./styles.css";
import "./document-theme.css";
import "./ui-fixes.css";
import "./owner-web.css";
import "./owner-redesign.css";
import "./owner-reference.css";
import "./gourdian-modern.css";
import "./usability.css";

/* Keep this LAST so the new design takes priority */
ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <LanguageProvider><App /></LanguageProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);

