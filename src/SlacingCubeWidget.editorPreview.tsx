import { ReactElement, createElement } from "react";
import { ProductionExplorer } from "./components/ProductionExplorer";

export function preview(): ReactElement {
    return <ProductionExplorer />;
}

export function getPreviewCss(): string {
    return require("./ui/SlacingCubeWidget.css");
}
