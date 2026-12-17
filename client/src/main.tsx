import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";
import { App } from "./App";
import { AdminApp } from "./admin/AdminApp";
import "./styles.css";

const isStaticDemo = import.meta.env.VITE_STATIC_DEMO === "true";
const isAdmin = !isStaticDemo && window.location.pathname.startsWith("/admin");

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {isAdmin ? (
      <AdminApp />
    ) : isStaticDemo ? (
      <HashRouter>
        <App />
      </HashRouter>
    ) : (
      <BrowserRouter>
        <App />
      </BrowserRouter>
    )}
  </React.StrictMode>
);
