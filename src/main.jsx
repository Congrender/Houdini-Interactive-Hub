import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";
import "./lib/theme.js";
import "./lib/pwa.js";

createRoot(document.getElementById("root")).render(<App />);
