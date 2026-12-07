import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/geist";
import { Root } from "./Root";
import { openTrainerWhenInstalled } from "./routing";
import "./styles.css";

openTrainerWhenInstalled();

const rootElement = document.getElementById("root");
if (rootElement !== null) {
    createRoot(rootElement).render(
        <StrictMode>
            <Root />
        </StrictMode>,
    );
}
