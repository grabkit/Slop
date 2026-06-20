import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';

// Intercept and redirect internal Firestore quota/exhausted errors to quiet debug logs
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

const isQuotaOrFirestoreMessage = (args: any[]) => {
  return args.some(arg => {
    if (!arg) return false;
    const str = typeof arg === "object" ? (arg.message || arg.stack || JSON.stringify(arg)) : String(arg);
    return (
      str.includes("RESOURCE_EXHAUSTED") ||
      str.includes("quota") ||
      str.includes("Quota") ||
      str.includes("exhausted") ||
      str.includes("@firebase/firestore") ||
      str.includes("resource-exhausted")
    );
  });
};

console.error = function (...args: any[]) {
  if (isQuotaOrFirestoreMessage(args)) {
    console.debug("[Firestore Quota Subsystem Quiet Safe Catch]", ...args);
    return;
  }
  originalConsoleError.apply(console, args);
};

console.warn = function (...args: any[]) {
  if (isQuotaOrFirestoreMessage(args)) {
    console.debug("[Firestore Quota Subsystem Quiet Safe Patch]", ...args);
    return;
  }
  originalConsoleWarn.apply(console, args);
};

import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

