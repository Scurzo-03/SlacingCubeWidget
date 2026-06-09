import { ReactElement, createElement } from "react";
import { ProductionExplorer } from "./components/ProductionExplorer";

import { SlacingCubeWidgetContainerProps } from "../typings/SlacingCubeWidgetProps";

import "./ui/SlacingCubeWidget.css";

export function SlacingCubeWidget({
    name,
    class: className,
    style,
    tabIndex,
    ...explorerProps
}: SlacingCubeWidgetContainerProps): ReactElement {
    return (
        <div id={name} className={className} style={style} tabIndex={tabIndex}>
            <ProductionExplorer {...explorerProps} />
        </div>
    );
}
