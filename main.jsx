import React, { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { Accounts } from "./Accounts";
import { Brand } from "./ui";
import "@fontsource-variable/inter";
import "./style.css";
import "./forms.css";
import "./signin.css";

const Dashboard = lazy(() => import("./Dashboard"));

createRoot(document.getElementById("root")).render(
  <Suspense
    fallback={
      <main className="account-status">
        <Brand />
        <p role="status">Loading subscriptions…</p>
      </main>
    }
  >
    <Accounts App={Dashboard} />
  </Suspense>,
);
