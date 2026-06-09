import {
    CSSProperties,
    KeyboardEvent,
    ReactElement,
    WheelEvent,
    createElement,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState
} from "react";
import {
    ActionValue,
    EditableValue,
    ListActionValue,
    ListAttributeValue,
    ListReferenceSetValue,
    ListReferenceValue,
    ListValue,
    ObjectItem
} from "mendix";
import { SlacingCubeWidgetContainerProps } from "../../typings/SlacingCubeWidgetProps";
import backgroundImageUrl from "../images/Background.jpeg";

type DomainKey =
    | "serial"
    | "part"
    | "characteristic"
    | "nonConformance"
    | "feature"
    | "workOrder"
    | "operation"
    | "step"
    | "workInstruction"
    | "plant"
    | "equipment"
    | "tool"
    | "fixture"
    | "processParameter"
    | "group"
    | "operator"
    | "shift"
    | "certification";

type DomainTone = "cyan" | "violet" | "green" | "amber";

type IconName =
    | "bars"
    | "cube"
    | "database"
    | "network"
    | "factory"
    | "gauge"
    | "settings"
    | "history"
    | "trash"
    | "refresh"
    | "external"
    | "document"
    | "shield"
    | "user"
    | "spark"
    | "stairs"
    | "arrow"
    | "eye"
    | "home"
    | "menu"
    | "chevron"
    | "flow"
    | "search"
    | "cone"
    | "wrench"
    | "users"
    | "clock"
    | "badge"
    | "clipboard"
    | "blocks"
    | "hardhat";

interface DomainDefinition {
    key: DomainKey;
    label: string;
    plural: string;
    count: number;
    icon: IconName;
    color: DomainTone;
}

interface RelationDefinition {
    key: DomainKey;
    title: string;
    count: number | string;
    description: string;
    icon: IconName;
    color: DomainTone;
}

interface RuntimeRelationDefinition extends RelationDefinition {
    isBound?: boolean;
    item?: ObjectItem;
    onClick?: ListActionValue;
    source?: ListValue;
}

type ExplorerBindingProps = Partial<Omit<SlacingCubeWidgetContainerProps, "name" | "class" | "style" | "tabIndex">>;

type EntityBindingDescriptor = {
    actionKey: keyof ExplorerBindingProps;
    associationKey: keyof ExplorerBindingProps;
    displayAttributeKey?: keyof ExplorerBindingProps;
    key: DomainKey;
    sourceKey: keyof ExplorerBindingProps;
};

type SelectionBindingDescriptor = {
    actionKey: keyof ExplorerBindingProps;
    createdOnAttributeKey: keyof ExplorerBindingProps;
    descriptionAttributeKey: keyof ExplorerBindingProps;
    key: DomainKey;
    labelAttributeKey: keyof ExplorerBindingProps;
    sourceKey: keyof ExplorerBindingProps;
    statusAttributeKey: keyof ExplorerBindingProps;
};

type HistoryTargetAssociationDescriptor = {
    associationKey: keyof ExplorerBindingProps;
    key: DomainKey;
};

interface RecordOption {
    guid: string;
    item?: ObjectItem;
    label: string;
}

interface NavigationStep {
    createdAt: number;
    historyItem?: ObjectItem;
    id: string;
    numberInList?: number;
    resultCount: number | string;
    resultRecords: string[];
    sourceDomainKey: DomainKey;
    sourceEntityName?: string;
    sourceItemGuid?: string;
    sourceRecord: string;
    targetDomainKey: DomainKey;
    targetEntityName?: string;
}

interface RecordLabelOptions {
    useFallbackRecords?: boolean;
}

const maxHistorySteps = 12;

const domains: DomainDefinition[] = [
    { key: "part", label: "Part Number", plural: "Part Numbers", count: 48, icon: "cube", color: "cyan" },
    { key: "serial", label: "Serial Number", plural: "Serial Numbers", count: 156, icon: "bars", color: "cyan" },
    {
        key: "characteristic",
        label: "Characteristic",
        plural: "Characteristics",
        count: 64,
        icon: "spark",
        color: "cyan"
    },
    {
        key: "nonConformance",
        label: "Non Conf.",
        plural: "Non Conformities",
        count: 9,
        icon: "cone",
        color: "cyan"
    },
    { key: "feature", label: "Feature", plural: "Features", count: 41, icon: "cube", color: "cyan" },
    { key: "workOrder", label: "Work Order", plural: "Work Orders", count: 214, icon: "document", color: "violet" },
    { key: "operation", label: "Operation", plural: "Operations", count: 82, icon: "settings", color: "violet" },
    { key: "step", label: "Step", plural: "Steps", count: 31, icon: "stairs", color: "violet" },
    {
        key: "workInstruction",
        label: "Work Instr.",
        plural: "Work Instructions",
        count: 16,
        icon: "clipboard",
        color: "violet"
    },
    { key: "plant", label: "Plant", plural: "Plants", count: 4, icon: "factory", color: "cyan" },
    { key: "equipment", label: "Equipment", plural: "Equipment", count: 35, icon: "flow", color: "cyan" },
    { key: "tool", label: "Tool", plural: "Tools", count: 27, icon: "wrench", color: "cyan" },
    { key: "fixture", label: "Fixture", plural: "Fixtures", count: 13, icon: "flow", color: "cyan" },
    {
        key: "processParameter",
        label: "Process Par.",
        plural: "Process Parameters",
        count: 56,
        icon: "network",
        color: "cyan"
    },
    { key: "group", label: "Group", plural: "Groups", count: 8, icon: "users", color: "cyan" },
    { key: "operator", label: "Operator", plural: "Operators", count: 29, icon: "hardhat", color: "cyan" },
    { key: "shift", label: "Shift", plural: "Shifts", count: 3, icon: "clock", color: "cyan" },
    {
        key: "certification",
        label: "Certification",
        plural: "Certifications",
        count: 22,
        icon: "badge",
        color: "cyan"
    }
];

const recordsByDomain: Record<DomainKey, string[]> = {
    serial: ["SN_TB100_001", "SN_TB100_002", "SN_TB100_003", "SN_TB200_011"],
    part: ["PN-A0F-10-001", "PN-A0F-10-002", "PN-B12-44-010"],
    characteristic: ["CHR-Pressure", "CHR-Torque", "CHR-Temperature"],
    nonConformance: ["NC-2024-003", "NC-2024-017", "NC-2024-024"],
    feature: ["FEAT-Blade-Root", "FEAT-Seal-Groove", "FEAT-Bore-A"],
    workOrder: ["WO-2024-0001", "WO-2024-0002", "WO-2024-0018"],
    operation: ["OP-Assembly-040", "OP-Test-080", "OP-Pack-120"],
    step: ["STEP-10", "STEP-20", "STEP-30"],
    workInstruction: ["WI-ASSY-010", "WI-TEST-080", "WI-PACK-120"],
    plant: ["PLT-Genoa-A", "PLT-Genoa-B", "PLT-Munich-01"],
    equipment: ["EQ-Line-A-Press", "EQ-Cell-02", "EQ-Test-Rig-4"],
    tool: ["TL-Torque-12", "TL-Caliper-04", "TL-Press-Head-2"],
    fixture: ["FXT-Assembly-A", "FXT-Inspection-2", "FXT-Rotation-5"],
    processParameter: ["PP-Speed", "PP-Pressure", "PP-Cure-Time"],
    group: ["GRP-Line-A", "GRP-Quality", "GRP-Maintenance"],
    operator: ["OPR-M.Rossi", "OPR-L.Bianchi", "OPR-A.Verdi"],
    shift: ["SHIFT-Morning", "SHIFT-Afternoon", "SHIFT-Night"],
    certification: ["CERT-Welding-A", "CERT-Assembly-B", "CERT-QA-Inspector"]
};

const mendixEntityNameByDomain: Record<DomainKey, string> = {
    serial: "OPEXD_MaterialTrackingUnit",
    part: "OPEXD_Material",
    characteristic: "OPEXD_CharacteristicSpecification",
    nonConformance: "OPEXD_NonConformance",
    feature: "OPEXD_FBMExApp_CharFeatures",
    workOrder: "OPEXD_WorkOrders",
    operation: "OPEXD_WorkOrderOperation",
    step: "OPEXD_WorkOrderStep",
    workInstruction: "WorkInstruction",
    plant: "Plant",
    equipment: "OPEXD_Equipment",
    tool: "OPEXD_Tool",
    fixture: "OPEXD_Fixtures",
    processParameter: "ProcessParameter",
    group: "OPEXD_Groups",
    operator: "OPEXD_ActiveUserOnMachine",
    shift: "Shift",
    certification: "OPEXD_Certifications"
};

const domainAliases: Record<DomainKey, string[]> = {
    serial: ["serial", "serialnumber", "materialtrackingunit", "opexdmaterialtrackingunit"],
    part: ["part", "partnumber", "material", "opexdmaterial"],
    characteristic: [
        "characteristic",
        "characteristicspecification",
        "characteristicrepresentation",
        "opexdcharacteristicspecification",
        "opexdcharacteristicrepresentation"
    ],
    nonConformance: ["nonconformance", "nonconf", "opexdnonconformance"],
    feature: ["feature", "features", "charfeatures", "fbmexappcharfeatures", "opexdfbmexappcharfeatures"],
    workOrder: ["workorder", "workorders", "opexdworkorders"],
    operation: ["operation", "workorderoperation", "opexdworkorderoperation"],
    step: ["step", "workorderstep", "opexdworkorderstep"],
    workInstruction: ["workinstruction", "workinstructions"],
    plant: ["plant", "plants"],
    equipment: ["equipment", "opexdequipment"],
    tool: ["tool", "tools", "opexdtool", "actualusedtool", "opexdactualusedtool"],
    fixture: ["fixture", "fixtures", "opexdfixtures"],
    processParameter: ["processparameter", "processparameters"],
    group: ["group", "groups", "opexdgroups"],
    operator: ["operator", "operators", "activeuseronmachine", "opexdactiveuseronmachine"],
    shift: ["shift", "shifts"],
    certification: ["certification", "certifications", "opexdcertifications"]
};

const baseRelations: RelationDefinition[] = [
    {
        key: "part",
        title: "Part Number",
        count: 48,
        description: "Find the part numbers connected to this record.",
        icon: "cube",
        color: "cyan"
    },
    {
        key: "serial",
        title: "Serial Number",
        count: 156,
        description: "View serial numbers associated with this production context.",
        icon: "bars",
        color: "cyan"
    },
    {
        key: "characteristic",
        title: "Characteristic",
        count: 64,
        description: "Review measured characteristics and process values.",
        icon: "spark",
        color: "cyan"
    },
    {
        key: "nonConformance",
        title: "Non Conf.",
        count: 9,
        description: "Inspect non conformities raised during production.",
        icon: "cone",
        color: "cyan"
    },
    {
        key: "feature",
        title: "Feature",
        count: 41,
        description: "Explore product features linked to this record.",
        icon: "cube",
        color: "cyan"
    },
    {
        key: "workOrder",
        title: "Work Order",
        count: 214,
        description: "Find all work orders involving this record.",
        icon: "document",
        color: "violet"
    },
    {
        key: "operation",
        title: "Operation",
        count: 82,
        description: "View operations executed for this production item.",
        icon: "settings",
        color: "violet"
    },
    {
        key: "step",
        title: "Step",
        count: 31,
        description: "Navigate process steps defined in the route.",
        icon: "stairs",
        color: "violet"
    },
    {
        key: "workInstruction",
        title: "Work Instr.",
        count: 16,
        description: "Open work instructions used during execution.",
        icon: "clipboard",
        color: "violet"
    },
    {
        key: "plant",
        title: "Plant",
        count: 4,
        description: "See the production plants related to this record.",
        icon: "factory",
        color: "cyan"
    },
    {
        key: "equipment",
        title: "Equipment",
        count: 35,
        description: "See equipment used during production.",
        icon: "flow",
        color: "cyan"
    },
    {
        key: "tool",
        title: "Tool",
        count: 27,
        description: "Find tools used or required by the process.",
        icon: "wrench",
        color: "cyan"
    },
    {
        key: "fixture",
        title: "Fixture",
        count: 13,
        description: "View fixtures used to position or inspect the item.",
        icon: "flow",
        color: "cyan"
    },
    {
        key: "processParameter",
        title: "Process Par.",
        count: 56,
        description: "Check process parameters recorded during execution.",
        icon: "network",
        color: "cyan"
    },
    {
        key: "group",
        title: "Group",
        count: 8,
        description: "Identify organizational groups involved in the flow.",
        icon: "users",
        color: "cyan"
    },
    {
        key: "operator",
        title: "Operator",
        count: 29,
        description: "Review operators who handled or validated the work.",
        icon: "hardhat",
        color: "cyan"
    },
    {
        key: "shift",
        title: "Shift",
        count: 3,
        description: "Locate the production shifts connected to the record.",
        icon: "clock",
        color: "cyan"
    },
    {
        key: "certification",
        title: "Certification",
        count: 22,
        description: "Review certifications required or applied to the work.",
        icon: "badge",
        color: "cyan"
    }
];

const entityBindingDescriptors: EntityBindingDescriptor[] = [
    {
        key: "part",
        sourceKey: "partNumberSource",
        actionKey: "partNumberOnClick",
        associationKey: "partNumberAssociation",
        displayAttributeKey: "partNumberDisplayAttribute"
    },
    {
        key: "serial",
        sourceKey: "serialNumberSource",
        actionKey: "serialNumberOnClick",
        associationKey: "serialNumberAssociation",
        displayAttributeKey: "serialNumberDisplayAttribute"
    },
    {
        key: "characteristic",
        sourceKey: "characteristicSource",
        actionKey: "characteristicOnClick",
        associationKey: "characteristicAssociation",
        displayAttributeKey: "characteristicDisplayAttribute"
    },
    {
        key: "nonConformance",
        sourceKey: "nonConformanceSource",
        actionKey: "nonConformanceOnClick",
        associationKey: "nonConformanceAssociation",
        displayAttributeKey: "nonConformanceDisplayAttribute"
    },
    {
        key: "feature",
        sourceKey: "featureSource",
        actionKey: "featureOnClick",
        associationKey: "featureAssociation",
        displayAttributeKey: "featureDisplayAttribute"
    },
    {
        key: "workOrder",
        sourceKey: "workOrderSource",
        actionKey: "workOrderOnClick",
        associationKey: "workOrderAssociation",
        displayAttributeKey: "workOrderDisplayAttribute"
    },
    {
        key: "operation",
        sourceKey: "operationSource",
        actionKey: "operationOnClick",
        associationKey: "operationAssociation",
        displayAttributeKey: "operationDisplayAttribute"
    },
    {
        key: "step",
        sourceKey: "stepSource",
        actionKey: "stepOnClick",
        associationKey: "stepAssociation",
        displayAttributeKey: "stepDisplayAttribute"
    },
    {
        key: "workInstruction",
        sourceKey: "workInstructionSource",
        actionKey: "workInstructionOnClick",
        associationKey: "workInstructionAssociation",
        displayAttributeKey: "workInstructionDisplayAttribute"
    },
    {
        key: "plant",
        sourceKey: "plantSource",
        actionKey: "plantOnClick",
        associationKey: "plantAssociation",
        displayAttributeKey: "plantDisplayAttribute"
    },
    {
        key: "equipment",
        sourceKey: "equipmentSource",
        actionKey: "equipmentOnClick",
        associationKey: "equipmentAssociation",
        displayAttributeKey: "equipmentDisplayAttribute"
    },
    {
        key: "tool",
        sourceKey: "toolSource",
        actionKey: "toolOnClick",
        associationKey: "toolAssociation",
        displayAttributeKey: "toolDisplayAttribute"
    },
    {
        key: "fixture",
        sourceKey: "fixtureSource",
        actionKey: "fixtureOnClick",
        associationKey: "fixtureAssociation",
        displayAttributeKey: "fixtureDisplayAttribute"
    },
    {
        key: "processParameter",
        sourceKey: "processParameterSource",
        actionKey: "processParameterOnClick",
        associationKey: "processParameterAssociation",
        displayAttributeKey: "processParameterDisplayAttribute"
    },
    {
        key: "group",
        sourceKey: "groupSource",
        actionKey: "groupOnClick",
        associationKey: "groupAssociation",
        displayAttributeKey: "groupDisplayAttribute"
    },
    {
        key: "operator",
        sourceKey: "operatorSource",
        actionKey: "operatorOnClick",
        associationKey: "operatorAssociation",
        displayAttributeKey: "operatorDisplayAttribute"
    },
    {
        key: "shift",
        sourceKey: "shiftSource",
        actionKey: "shiftOnClick",
        associationKey: "shiftAssociation",
        displayAttributeKey: "shiftDisplayAttribute"
    },
    {
        key: "certification",
        sourceKey: "certificationSource",
        actionKey: "certificationOnClick",
        associationKey: "certificationAssociation",
        displayAttributeKey: "certificationDisplayAttribute"
    }
];

const selectionBindingDescriptors: SelectionBindingDescriptor[] = [
    {
        key: "part",
        sourceKey: "partNumberSelectionSource",
        actionKey: "partNumberSelectionOnSelect",
        labelAttributeKey: "partNumberSelectionLabelAttribute",
        descriptionAttributeKey: "partNumberSelectionDescriptionAttribute",
        statusAttributeKey: "partNumberSelectionStatusAttribute",
        createdOnAttributeKey: "partNumberSelectionCreatedOnAttribute"
    },
    {
        key: "serial",
        sourceKey: "serialNumberSelectionSource",
        actionKey: "serialNumberSelectionOnSelect",
        labelAttributeKey: "serialNumberSelectionLabelAttribute",
        descriptionAttributeKey: "serialNumberSelectionDescriptionAttribute",
        statusAttributeKey: "serialNumberSelectionStatusAttribute",
        createdOnAttributeKey: "serialNumberSelectionCreatedOnAttribute"
    },
    {
        key: "characteristic",
        sourceKey: "characteristicSelectionSource",
        actionKey: "characteristicSelectionOnSelect",
        labelAttributeKey: "characteristicSelectionLabelAttribute",
        descriptionAttributeKey: "characteristicSelectionDescriptionAttribute",
        statusAttributeKey: "characteristicSelectionStatusAttribute",
        createdOnAttributeKey: "characteristicSelectionCreatedOnAttribute"
    },
    {
        key: "nonConformance",
        sourceKey: "nonConformanceSelectionSource",
        actionKey: "nonConformanceSelectionOnSelect",
        labelAttributeKey: "nonConformanceSelectionLabelAttribute",
        descriptionAttributeKey: "nonConformanceSelectionDescriptionAttribute",
        statusAttributeKey: "nonConformanceSelectionStatusAttribute",
        createdOnAttributeKey: "nonConformanceSelectionCreatedOnAttribute"
    },
    {
        key: "feature",
        sourceKey: "featureSelectionSource",
        actionKey: "featureSelectionOnSelect",
        labelAttributeKey: "featureSelectionLabelAttribute",
        descriptionAttributeKey: "featureSelectionDescriptionAttribute",
        statusAttributeKey: "featureSelectionStatusAttribute",
        createdOnAttributeKey: "featureSelectionCreatedOnAttribute"
    },
    {
        key: "workOrder",
        sourceKey: "workOrderSelectionSource",
        actionKey: "workOrderSelectionOnSelect",
        labelAttributeKey: "workOrderSelectionLabelAttribute",
        descriptionAttributeKey: "workOrderSelectionDescriptionAttribute",
        statusAttributeKey: "workOrderSelectionStatusAttribute",
        createdOnAttributeKey: "workOrderSelectionCreatedOnAttribute"
    },
    {
        key: "operation",
        sourceKey: "operationSelectionSource",
        actionKey: "operationSelectionOnSelect",
        labelAttributeKey: "operationSelectionLabelAttribute",
        descriptionAttributeKey: "operationSelectionDescriptionAttribute",
        statusAttributeKey: "operationSelectionStatusAttribute",
        createdOnAttributeKey: "operationSelectionCreatedOnAttribute"
    },
    {
        key: "step",
        sourceKey: "stepSelectionSource",
        actionKey: "stepSelectionOnSelect",
        labelAttributeKey: "stepSelectionLabelAttribute",
        descriptionAttributeKey: "stepSelectionDescriptionAttribute",
        statusAttributeKey: "stepSelectionStatusAttribute",
        createdOnAttributeKey: "stepSelectionCreatedOnAttribute"
    },
    {
        key: "workInstruction",
        sourceKey: "workInstructionSelectionSource",
        actionKey: "workInstructionSelectionOnSelect",
        labelAttributeKey: "workInstructionSelectionLabelAttribute",
        descriptionAttributeKey: "workInstructionSelectionDescriptionAttribute",
        statusAttributeKey: "workInstructionSelectionStatusAttribute",
        createdOnAttributeKey: "workInstructionSelectionCreatedOnAttribute"
    },
    {
        key: "plant",
        sourceKey: "plantSelectionSource",
        actionKey: "plantSelectionOnSelect",
        labelAttributeKey: "plantSelectionLabelAttribute",
        descriptionAttributeKey: "plantSelectionDescriptionAttribute",
        statusAttributeKey: "plantSelectionStatusAttribute",
        createdOnAttributeKey: "plantSelectionCreatedOnAttribute"
    },
    {
        key: "equipment",
        sourceKey: "equipmentSelectionSource",
        actionKey: "equipmentSelectionOnSelect",
        labelAttributeKey: "equipmentSelectionLabelAttribute",
        descriptionAttributeKey: "equipmentSelectionDescriptionAttribute",
        statusAttributeKey: "equipmentSelectionStatusAttribute",
        createdOnAttributeKey: "equipmentSelectionCreatedOnAttribute"
    },
    {
        key: "tool",
        sourceKey: "toolSelectionSource",
        actionKey: "toolSelectionOnSelect",
        labelAttributeKey: "toolSelectionLabelAttribute",
        descriptionAttributeKey: "toolSelectionDescriptionAttribute",
        statusAttributeKey: "toolSelectionStatusAttribute",
        createdOnAttributeKey: "toolSelectionCreatedOnAttribute"
    },
    {
        key: "fixture",
        sourceKey: "fixtureSelectionSource",
        actionKey: "fixtureSelectionOnSelect",
        labelAttributeKey: "fixtureSelectionLabelAttribute",
        descriptionAttributeKey: "fixtureSelectionDescriptionAttribute",
        statusAttributeKey: "fixtureSelectionStatusAttribute",
        createdOnAttributeKey: "fixtureSelectionCreatedOnAttribute"
    },
    {
        key: "processParameter",
        sourceKey: "processParameterSelectionSource",
        actionKey: "processParameterSelectionOnSelect",
        labelAttributeKey: "processParameterSelectionLabelAttribute",
        descriptionAttributeKey: "processParameterSelectionDescriptionAttribute",
        statusAttributeKey: "processParameterSelectionStatusAttribute",
        createdOnAttributeKey: "processParameterSelectionCreatedOnAttribute"
    },
    {
        key: "group",
        sourceKey: "groupSelectionSource",
        actionKey: "groupSelectionOnSelect",
        labelAttributeKey: "groupSelectionLabelAttribute",
        descriptionAttributeKey: "groupSelectionDescriptionAttribute",
        statusAttributeKey: "groupSelectionStatusAttribute",
        createdOnAttributeKey: "groupSelectionCreatedOnAttribute"
    },
    {
        key: "operator",
        sourceKey: "operatorSelectionSource",
        actionKey: "operatorSelectionOnSelect",
        labelAttributeKey: "operatorSelectionLabelAttribute",
        descriptionAttributeKey: "operatorSelectionDescriptionAttribute",
        statusAttributeKey: "operatorSelectionStatusAttribute",
        createdOnAttributeKey: "operatorSelectionCreatedOnAttribute"
    },
    {
        key: "shift",
        sourceKey: "shiftSelectionSource",
        actionKey: "shiftSelectionOnSelect",
        labelAttributeKey: "shiftSelectionLabelAttribute",
        descriptionAttributeKey: "shiftSelectionDescriptionAttribute",
        statusAttributeKey: "shiftSelectionStatusAttribute",
        createdOnAttributeKey: "shiftSelectionCreatedOnAttribute"
    },
    {
        key: "certification",
        sourceKey: "certificationSelectionSource",
        actionKey: "certificationSelectionOnSelect",
        labelAttributeKey: "certificationSelectionLabelAttribute",
        descriptionAttributeKey: "certificationSelectionDescriptionAttribute",
        statusAttributeKey: "certificationSelectionStatusAttribute",
        createdOnAttributeKey: "certificationSelectionCreatedOnAttribute"
    }
];

const historyTargetAssociationDescriptors: HistoryTargetAssociationDescriptor[] = [
    { key: "part", associationKey: "historyPartNumberAssociation" },
    { key: "serial", associationKey: "historySerialNumberAssociation" },
    { key: "characteristic", associationKey: "historyCharacteristicAssociation" },
    { key: "nonConformance", associationKey: "historyNonConformanceAssociation" },
    { key: "feature", associationKey: "historyFeatureAssociation" },
    { key: "workOrder", associationKey: "historyWorkOrderAssociation" },
    { key: "operation", associationKey: "historyOperationAssociation" },
    { key: "step", associationKey: "historyStepAssociation" },
    { key: "workInstruction", associationKey: "historyWorkInstructionAssociation" },
    { key: "plant", associationKey: "historyPlantAssociation" },
    { key: "equipment", associationKey: "historyEquipmentAssociation" },
    { key: "tool", associationKey: "historyToolAssociation" },
    { key: "fixture", associationKey: "historyFixtureAssociation" },
    { key: "processParameter", associationKey: "historyProcessParameterAssociation" },
    { key: "group", associationKey: "historyGroupAssociation" },
    { key: "operator", associationKey: "historyOperatorAssociation" },
    { key: "shift", associationKey: "historyShiftAssociation" },
    { key: "certification", associationKey: "historyCertificationAssociation" }
];

export function ProductionExplorer(props: ExplorerBindingProps = {}): ReactElement {
    const [localSelectedDomainKey, setLocalSelectedDomainKey] = useState<DomainKey>("serial");
    const [localSelectedRecord, setLocalSelectedRecord] = useState(recordsByDomain.serial[0]);
    const [localTargetDomainKey, setLocalTargetDomainKey] = useState<DomainKey>("workOrder");
    const [localHistory, setLocalHistory] = useState<NavigationStep[]>([]);
    const [localActiveHistoryStepId, setLocalActiveHistoryStepId] = useState<string>();
    const [isRecordMenuOpen, setIsRecordMenuOpen] = useState(false);
    const [recordSearch, setRecordSearch] = useState("");
    const previousSourceDomainKeyRef = useRef<DomainKey>();
    const pendingFirstRecordSourceKeyRef = useRef<DomainKey>();
    const relationScrollerRef = useRef<HTMLDivElement>(null);
    const historyScrollerRef = useRef<HTMLDivElement>(null);
    const recordMenuRef = useRef<HTMLDivElement>(null);
    const recordSearchRef = useRef<HTMLInputElement>(null);

    const isMendixStateBound = Boolean(
        props.currentSourceEntity ||
            props.currentSourceItem ||
            props.currentSourceItemGuid ||
            props.currentTargetEntity ||
            props.historySource
    );
    const currentSourceEntityValue = getEditableStringValue(props.currentSourceEntity);
    const currentSourceItemValue = getEditableStringValue(props.currentSourceItem);
    const currentSourceItemGuidValue = getEditableStringValue(props.currentSourceItemGuid);
    const currentTargetEntityValue = getEditableStringValue(props.currentTargetEntity);
    const selectedDomainKey = isMendixStateBound
        ? resolveDomainKeyFromText(currentSourceEntityValue, localSelectedDomainKey)
        : localSelectedDomainKey;
    const targetDomainKey = isMendixStateBound
        ? resolveDomainKeyFromText(currentTargetEntityValue, localTargetDomainKey)
        : localTargetDomainKey;
    const selectedDomain = getDomainDefinition(selectedDomainKey);
    const selectedDomainSource = getDomainSource(props, selectedDomainKey);
    const selectedDomainDisplayAttribute = getDomainDisplayAttribute(props, selectedDomainKey);
    const selectedRecordSource = getSelectionSource(props, selectedDomainKey) ?? selectedDomainSource;
    const selectedRecordOnSelectAction = getSelectionOnSelectAction(props, selectedDomainKey);
    const selectedRecordDisplayAttribute =
        getSelectionLabelAttribute(props, selectedDomainKey) ?? selectedDomainDisplayAttribute;
    const recordOptions = useMemo(
        () =>
            getRecordOptions(selectedRecordSource, selectedDomainKey, selectedRecordDisplayAttribute, {
                useFallbackRecords: !isMendixStateBound
            }),
        [isMendixStateBound, selectedDomainKey, selectedRecordDisplayAttribute, selectedRecordSource]
    );
    const selectedRecord = isMendixStateBound
        ? currentSourceItemValue || recordOptions[0]?.label || recordsByDomain[selectedDomainKey][0]
        : localSelectedRecord;
    const selectedRecordExistsInOptions = useMemo(
        () => Boolean(getSelectedRecordOption(recordOptions, selectedRecord, currentSourceItemGuidValue)),
        [currentSourceItemGuidValue, recordOptions, selectedRecord]
    );
    const currentSourceSelectionExistsInOptions = useMemo(
        () =>
            Boolean(
                (currentSourceItemValue || currentSourceItemGuidValue) &&
                    getSelectedRecordOption(
                        recordOptions,
                        currentSourceItemValue ?? currentSourceItemGuidValue ?? "",
                        currentSourceItemGuidValue
                    )
            ),
        [currentSourceItemGuidValue, currentSourceItemValue, recordOptions]
    );
    const availableRecords = useMemo(
        () =>
            recordOptions.length === 0 || selectedRecordExistsInOptions
                ? ensureSelectedRecordOption(recordOptions, selectedRecord, currentSourceItemGuidValue)
                : recordOptions,
        [currentSourceItemGuidValue, recordOptions, selectedRecord, selectedRecordExistsInOptions]
    );
    const selectedSourceItemGuid = useMemo(
        () => getRecordGuid(availableRecords, selectedRecord, currentSourceItemGuidValue),
        [availableRecords, currentSourceItemGuidValue, selectedRecord]
    );
    const selectedRecordOption = useMemo(
        () => getSelectedRecordOption(availableRecords, selectedRecord, selectedSourceItemGuid),
        [availableRecords, selectedRecord, selectedSourceItemGuid]
    );
    const selectedRecordItem = selectedRecordOption?.item;
    const selectedRecordDescription =
        getSelectionDescription(props, selectedDomainKey, selectedRecordItem) ??
        (isMendixStateBound ? "-" : "Turbine TB100 - Line A");
    const selectedRecordStatus =
        getSelectionStatus(props, selectedDomainKey, selectedRecordItem) ??
        (isMendixStateBound ? "-" : "In Production");
    const selectedRecordCreatedOn =
        getSelectionCreatedOn(props, selectedDomainKey, selectedRecordItem) ??
        (isMendixStateBound ? "-" : "May 12, 2024");
    const history = useMemo(() => getMendixHistorySteps(props) ?? localHistory, [localHistory, props]);
    const matchingHistoryStepId = isMendixStateBound
        ? getMatchingHistoryStepId(history, selectedDomainKey, selectedRecord, selectedSourceItemGuid, targetDomainKey)
        : undefined;
    const activeHistoryStepId = isMendixStateBound
        ? localActiveHistoryStepId ?? matchingHistoryStepId
        : localActiveHistoryStepId;

    const relations = useMemo<RuntimeRelationDefinition[]>(() => {
        return getRuntimeRelations(props, selectedDomainKey, selectedDomain);
    }, [props, selectedDomainKey, selectedDomain]);
    const targetRelation = relations.find(relation => relation.key === targetDomainKey);
    const targetDomain = getDomainDefinition(targetDomainKey);
    const targetResultSource = getSelectionSource(props, targetDomainKey) ?? targetRelation?.source;
    const targetResultDisplayAttribute =
        getSelectionLabelAttribute(props, targetDomainKey) ?? getDomainDisplayAttribute(props, targetDomainKey);
    const liveTargetCount = targetResultSource
        ? getSourceCountLabel(targetResultSource, targetRelation?.count ?? targetDomain.count)
        : targetRelation?.count ?? (isMendixStateBound ? 0 : targetDomain.count);
    const activeHistoryStep = useMemo(
        () =>
            history.find(step => step.id === activeHistoryStepId) ??
            history.find(step =>
                doesNavigationStepMatchSelection(
                    step,
                    selectedDomainKey,
                    selectedRecord,
                    selectedSourceItemGuid,
                    targetDomainKey
                )
            ),
        [activeHistoryStepId, history, selectedDomainKey, selectedRecord, selectedSourceItemGuid, targetDomainKey]
    );
    const liveResultRecords = useMemo(
        () =>
            getRecordLabels(targetResultSource, targetDomainKey, targetResultDisplayAttribute, {
                useFallbackRecords: !isMendixStateBound
            }),
        [isMendixStateBound, targetDomainKey, targetResultDisplayAttribute, targetResultSource]
    );
    const snapshotResultRecords = activeHistoryStep?.resultRecords.length ? activeHistoryStep.resultRecords : undefined;
    const resultRecords =
        liveResultRecords.length > 0
            ? liveResultRecords
            : snapshotResultRecords ?? (isMendixStateBound ? [] : liveResultRecords);
    const targetCount =
        liveResultRecords.length > 0 || targetRelation?.source
            ? liveTargetCount
            : snapshotResultRecords
            ? snapshotResultRecords.length
            : activeHistoryStep?.resultCount ?? liveTargetCount;
    const relationSlots = useMemo(() => (relations.length % 2 === 0 ? relations : [...relations, null]), [relations]);
    const filteredRecords = useMemo(() => {
        const normalizedSearch = recordSearch.trim().toLocaleLowerCase();

        if (!normalizedSearch) {
            return availableRecords;
        }

        return availableRecords.filter(record => record.label.toLocaleLowerCase().includes(normalizedSearch));
    }, [availableRecords, recordSearch]);
    const visibleRecords = filteredRecords;

    const updateHorizontalEdgeFade = useCallback((scroller: HTMLDivElement | null): void => {
        if (!scroller) {
            return;
        }

        const overflowRight = Math.max(0, scroller.scrollWidth - scroller.clientWidth - scroller.scrollLeft);
        const fadeDistance = 72;
        const leftFade = Math.min(scroller.scrollLeft / fadeDistance, 1);
        const rightFade = Math.min(overflowRight / fadeDistance, 1);

        scroller.style.setProperty("--slc-left-edge-opacity", (1 - leftFade).toFixed(3));
        scroller.style.setProperty("--slc-right-edge-opacity", (1 - rightFade).toFixed(3));
    }, []);

    const updateRelationEdgeFade = useCallback((): void => {
        updateHorizontalEdgeFade(relationScrollerRef.current);
    }, [updateHorizontalEdgeFade]);

    const updateVerticalEdgeFade = useCallback((scroller: HTMLDivElement | null): void => {
        if (!scroller) {
            return;
        }

        const overflowBottom = Math.max(0, scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop);
        const fadeDistance = 72;
        const topFade = Math.min(scroller.scrollTop / fadeDistance, 1);
        const bottomFade = Math.min(overflowBottom / fadeDistance, 1);

        scroller.style.setProperty("--slc-top-edge-opacity", (1 - topFade).toFixed(3));
        scroller.style.setProperty("--slc-bottom-edge-opacity", (1 - bottomFade).toFixed(3));
    }, []);

    const updateHistoryEdgeFade = useCallback((): void => {
        updateVerticalEdgeFade(historyScrollerRef.current);
    }, [updateVerticalEdgeFade]);

    useEffect(() => {
        const scroller = relationScrollerRef.current;
        if (!scroller) {
            return;
        }

        updateRelationEdgeFade();

        const resizeObserver =
            typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateRelationEdgeFade) : undefined;
        resizeObserver?.observe(scroller);

        window.addEventListener("resize", updateRelationEdgeFade);

        return () => {
            resizeObserver?.disconnect();
            window.removeEventListener("resize", updateRelationEdgeFade);
        };
    }, [relations.length, updateRelationEdgeFade]);

    useEffect(() => {
        const scroller = historyScrollerRef.current;
        if (!scroller) {
            return;
        }

        updateHistoryEdgeFade();

        const resizeObserver =
            typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateHistoryEdgeFade) : undefined;
        resizeObserver?.observe(scroller);

        window.addEventListener("resize", updateHistoryEdgeFade);

        return () => {
            resizeObserver?.disconnect();
            window.removeEventListener("resize", updateHistoryEdgeFade);
        };
    }, [history.length, updateHistoryEdgeFade]);

    useEffect(() => {
        const previousSourceDomainKey = previousSourceDomainKeyRef.current;

        if (!previousSourceDomainKey) {
            previousSourceDomainKeyRef.current = selectedDomainKey;
            return;
        }

        if (!isMendixStateBound) {
            previousSourceDomainKeyRef.current = selectedDomainKey;
            pendingFirstRecordSourceKeyRef.current = undefined;
            return;
        }

        if (previousSourceDomainKey !== selectedDomainKey) {
            previousSourceDomainKeyRef.current = selectedDomainKey;
            pendingFirstRecordSourceKeyRef.current = selectedDomainKey;
        }

        if (pendingFirstRecordSourceKeyRef.current !== selectedDomainKey) {
            return;
        }

        if (
            (currentSourceItemValue || currentSourceItemGuidValue) &&
            (localActiveHistoryStepId || currentSourceSelectionExistsInOptions)
        ) {
            pendingFirstRecordSourceKeyRef.current = undefined;
            return;
        }

        const firstRecord = recordOptions[0];

        if (!firstRecord) {
            return;
        }

        setEditableStringValue(props.currentSourceItem, firstRecord.label);
        setEditableStringValue(props.currentSourceItemGuid, firstRecord.guid);
        setLocalActiveHistoryStepId(undefined);
        setRecordSearch("");
        pendingFirstRecordSourceKeyRef.current = undefined;
    }, [
        isMendixStateBound,
        currentSourceItemGuidValue,
        currentSourceItemValue,
        currentSourceSelectionExistsInOptions,
        localActiveHistoryStepId,
        props.currentSourceItem,
        props.currentSourceItemGuid,
        recordOptions,
        selectedDomainKey
    ]);

    useEffect(() => {
        if (relations.length > 0 && !relations.some(relation => relation.key === targetDomainKey)) {
            const nextTargetKey = relations[0].key;

            if (isMendixStateBound) {
                setEditableStringValue(props.currentTargetEntity, getMendixEntityName(nextTargetKey));
            } else {
                setLocalTargetDomainKey(nextTargetKey);
            }
        }
    }, [isMendixStateBound, props.currentTargetEntity, relations, targetDomainKey]);

    useEffect(() => {
        if (!isRecordMenuOpen) {
            return;
        }

        function handleDocumentPointerDown(event: PointerEvent): void {
            if (!recordMenuRef.current?.contains(event.target as Node)) {
                setIsRecordMenuOpen(false);
            }
        }

        document.addEventListener("pointerdown", handleDocumentPointerDown);
        recordSearchRef.current?.focus();

        return () => {
            document.removeEventListener("pointerdown", handleDocumentPointerDown);
        };
    }, [isRecordMenuOpen]);

    function handleRelationWheel(event: WheelEvent<HTMLDivElement>): void {
        handleHorizontalScrollerWheel(event, relationScrollerRef.current);
    }

    function handleHistoryWheel(event: WheelEvent<HTMLDivElement>): void {
        const scroller = historyScrollerRef.current;
        if (!scroller) {
            return;
        }

        const canScroll = scroller.scrollHeight > scroller.clientHeight;
        if (!canScroll) {
            return;
        }

        const delta = Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
        const nextScrollTop = scroller.scrollTop + delta;
        const maxScrollTop = scroller.scrollHeight - scroller.clientHeight;
        const isScrollingUp = delta < 0;
        const isScrollingDown = delta > 0;
        const canConsumeWheel =
            (isScrollingUp && scroller.scrollTop > 0) || (isScrollingDown && scroller.scrollTop < maxScrollTop);

        if (!canConsumeWheel) {
            return;
        }

        event.preventDefault();
        scroller.scrollTop = Math.max(0, Math.min(maxScrollTop, nextScrollTop));
    }

    function handleHorizontalScrollerWheel(event: WheelEvent<HTMLDivElement>, scroller: HTMLDivElement | null): void {
        if (!scroller) {
            return;
        }

        const canScroll = scroller.scrollWidth > scroller.clientWidth;
        if (!canScroll) {
            return;
        }

        const delta = Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
        const nextScrollLeft = scroller.scrollLeft + delta;
        const maxScrollLeft = scroller.scrollWidth - scroller.clientWidth;
        const isScrollingLeft = delta < 0;
        const isScrollingRight = delta > 0;
        const canConsumeWheel =
            (isScrollingLeft && scroller.scrollLeft > 0) || (isScrollingRight && scroller.scrollLeft < maxScrollLeft);

        if (!canConsumeWheel) {
            return;
        }

        event.preventDefault();
        scroller.scrollLeft = Math.max(0, Math.min(maxScrollLeft, nextScrollLeft));
    }

    function handleRelationClick(relation: RuntimeRelationDefinition): void {
        if (isMendixStateBound) {
            setEditableStringValue(props.currentSourceEntity, getMendixEntityName(selectedDomainKey));
            setEditableStringValue(props.currentSourceItem, selectedRecord);
            setEditableStringValue(props.currentSourceItemGuid, selectedSourceItemGuid);
            setEditableStringValue(props.currentTargetEntity, getMendixEntityName(relation.key));
        } else {
            setLocalTargetDomainKey(relation.key);
        }

        setLocalActiveHistoryStepId(undefined);
        if (relation.item) {
            executeListAction(relation.onClick, relation.item);
        }

        if (props.autoExploreOnTargetSelect !== false && props.onExploreData) {
            window.setTimeout(() => {
                if (executeAction(props.onExploreData)) {
                    setIsRecordMenuOpen(false);
                    setRecordSearch("");
                }
            }, 0);
        }
    }

    function handleRecordSelect(record: RecordOption): void {
        if (isMendixStateBound) {
            setEditableStringValue(props.currentSourceEntity, getMendixEntityName(selectedDomainKey));
            setEditableStringValue(props.currentSourceItem, record.label);
            setEditableStringValue(props.currentSourceItemGuid, record.guid);
        } else {
            setLocalSelectedRecord(record.label);
        }

        if (record.item) {
            executeListAction(selectedRecordOnSelectAction, record.item);
        }

        setLocalActiveHistoryStepId(undefined);
        setIsRecordMenuOpen(false);
        setRecordSearch("");
    }

    function handleRefreshRecords(): void {
        selectedRecordSource?.reload();
        if (selectedRecordSource !== selectedDomainSource) {
            selectedDomainSource?.reload();
        }
        targetRelation?.source?.reload();
        if (targetResultSource !== targetRelation?.source) {
            targetResultSource?.reload();
        }
    }

    function handleExploreData(): void {
        if (!targetRelation) {
            return;
        }

        if (isMendixStateBound) {
            setEditableStringValue(props.currentSourceEntity, getMendixEntityName(selectedDomainKey));
            setEditableStringValue(props.currentSourceItem, selectedRecord);
            setEditableStringValue(props.currentSourceItemGuid, selectedSourceItemGuid);
            setEditableStringValue(props.currentTargetEntity, getMendixEntityName(targetDomainKey));
        }

        if (props.onExploreData) {
            if (executeAction(props.onExploreData)) {
                setLocalActiveHistoryStepId(undefined);
                setIsRecordMenuOpen(false);
                setRecordSearch("");
            }

            return;
        }

        const step: NavigationStep = {
            createdAt: Date.now(),
            id: createNavigationStepId(selectedDomainKey, selectedRecord, targetDomainKey),
            resultCount: targetCount,
            resultRecords,
            sourceDomainKey: selectedDomainKey,
            sourceEntityName: getMendixEntityName(selectedDomainKey),
            sourceItemGuid: selectedSourceItemGuid,
            sourceRecord: selectedRecord,
            targetDomainKey,
            targetEntityName: getMendixEntityName(targetDomainKey)
        };
        const nextSourceKey = targetDomainKey;
        const nextRecordOptions = getRecordOptions(
            getSelectionSource(props, nextSourceKey) ?? getDomainSource(props, nextSourceKey),
            nextSourceKey,
            getSelectionLabelAttribute(props, nextSourceKey) ?? getDomainDisplayAttribute(props, nextSourceKey),
            { useFallbackRecords: !isMendixStateBound }
        );
        const nextSelectedRecord = nextRecordOptions[0]?.label ?? resultRecords[0] ?? recordsByDomain[nextSourceKey][0];
        const nextSelectedRecordGuid = nextRecordOptions.find(option => option.label === nextSelectedRecord)?.guid;
        const nextRelations = getRuntimeRelations(props, nextSourceKey, getDomainDefinition(nextSourceKey));
        const nextTargetKey = nextRelations[0]?.key ?? getFallbackTargetKey(nextSourceKey);

        if (isMendixStateBound) {
            setEditableStringValue(props.currentSourceEntity, getMendixEntityName(nextSourceKey));
            setEditableStringValue(props.currentSourceItem, nextSelectedRecord);
            setEditableStringValue(props.currentSourceItemGuid, nextSelectedRecordGuid ?? nextSelectedRecord);
            setEditableStringValue(props.currentTargetEntity, getMendixEntityName(nextTargetKey));
        } else {
            setLocalHistory(currentHistory => addNavigationStep(currentHistory, step));
            setLocalSelectedDomainKey(nextSourceKey);
            setLocalSelectedRecord(nextSelectedRecord);
            setLocalTargetDomainKey(nextTargetKey);
        }

        setLocalActiveHistoryStepId(undefined);
        setIsRecordMenuOpen(false);
        setRecordSearch("");
    }

    function handleRestoreHistoryStep(step: NavigationStep): void {
        if (isMendixStateBound) {
            setEditableStringValue(
                props.currentSourceEntity,
                step.sourceEntityName ?? getMendixEntityName(step.sourceDomainKey)
            );
            setEditableStringValue(props.currentSourceItem, step.sourceRecord);
            setEditableStringValue(props.currentSourceItemGuid, step.sourceItemGuid ?? step.sourceRecord);
            setEditableStringValue(
                props.currentTargetEntity,
                step.targetEntityName ?? getMendixEntityName(step.targetDomainKey)
            );
        } else {
            setLocalSelectedDomainKey(step.sourceDomainKey);
            setLocalSelectedRecord(step.sourceRecord);
            setLocalTargetDomainKey(step.targetDomainKey);
        }

        executeHistoryStepSelectionActions(props, step);

        if (step.historyItem) {
            executeListAction(props.historyOnClick, step.historyItem);
        }

        setLocalActiveHistoryStepId(step.id);
        setIsRecordMenuOpen(false);
        setRecordSearch("");
    }

    function handleHistoryStepKeyDown(event: KeyboardEvent<HTMLElement>, step: NavigationStep): void {
        if (event.key !== "Enter" && event.key !== " ") {
            return;
        }

        event.preventDefault();
        handleRestoreHistoryStep(step);
    }

    function handleRemoveHistoryStep(step: NavigationStep): void {
        if (step.historyItem && props.historyOnDelete) {
            executeListAction(props.historyOnDelete, step.historyItem);
            return;
        }

        setLocalHistory(currentHistory => currentHistory.filter(historyStep => historyStep.id !== step.id));
        setLocalActiveHistoryStepId(currentStepId => (currentStepId === step.id ? undefined : currentStepId));
    }

    function handleClearHistory(): void {
        if (props.onClearHistory) {
            executeAction(props.onClearHistory);
            return;
        }

        setLocalHistory([]);
        setLocalActiveHistoryStepId(undefined);
    }

    const resolvedBackgroundImageUrl = resolveAssetUrl(backgroundImageUrl);
    const appStyle = {
        "--slc-background-image": `url("${resolvedBackgroundImageUrl}")`,
        backgroundColor: "#010917",
        backgroundImage: `linear-gradient(180deg, rgba(1, 9, 23, 0.1), rgba(1, 9, 23, 0.28)), url("${resolvedBackgroundImageUrl}")`,
        backgroundPosition: "center bottom",
        backgroundRepeat: "no-repeat",
        backgroundSize: "cover"
    } as CSSProperties;

    return (
        <div className="slc-app" style={appStyle} aria-label="Production data explorer">
            <main className="slc-workspace">
                <section className="slc-content">
                    <p className="slc-intro">
                        Explore your production data by starting from a point and discovering related information.
                    </p>

                    <section className="slc-dashboard-grid">
                        <section className="slc-steps" aria-label="Exploration steps">
                            <div className="slc-step-panel">
                                <StepHeader number="1" title="Start from" />
                                <p>Current navigation source.</p>
                                <div className="slc-source-card" aria-label={`Current source ${selectedDomain.label}`}>
                                    <Icon name={selectedDomain.icon} tone={selectedDomain.color} />
                                    <strong>{selectedDomain.label}</strong>
                                </div>
                            </div>

                            <div className="slc-step-divider">
                                <Icon name="chevron" />
                            </div>

                            <div className="slc-step-panel">
                                <StepHeader number="2" title="Select a record" />
                                <p>Choose a specific {selectedDomain.label}.</p>
                                <div className="slc-record-row">
                                    <div className="slc-record-select" ref={recordMenuRef}>
                                        <button
                                            aria-expanded={isRecordMenuOpen}
                                            aria-haspopup="listbox"
                                            className="slc-record-select-trigger"
                                            onClick={() => {
                                                setRecordSearch("");
                                                setIsRecordMenuOpen(isOpen => !isOpen);
                                            }}
                                            type="button"
                                        >
                                            <Icon name={selectedDomain.icon} tone={selectedDomain.color} />
                                            <strong>{selectedRecord}</strong>
                                            <Icon name="chevron" />
                                        </button>

                                        {isRecordMenuOpen && (
                                            <div className="slc-record-menu">
                                                <label className="slc-record-search">
                                                    <Icon name="search" />
                                                    <input
                                                        aria-label={`Search ${selectedDomain.label} records`}
                                                        onChange={event => setRecordSearch(event.target.value)}
                                                        placeholder={`Search ${selectedDomain.label}`}
                                                        ref={recordSearchRef}
                                                        type="search"
                                                        value={recordSearch}
                                                    />
                                                </label>

                                                <div
                                                    className="slc-record-results"
                                                    role="listbox"
                                                    aria-label={`Select ${selectedDomain.label} record`}
                                                >
                                                    {visibleRecords.map(record => (
                                                        <button
                                                            aria-selected={
                                                                record.label === selectedRecord ||
                                                                record.guid === selectedSourceItemGuid
                                                            }
                                                            className={
                                                                record.label === selectedRecord ||
                                                                record.guid === selectedSourceItemGuid
                                                                    ? "slc-record-option-active"
                                                                    : ""
                                                            }
                                                            key={record.guid}
                                                            onClick={() => handleRecordSelect(record)}
                                                            role="option"
                                                            type="button"
                                                        >
                                                            {record.label}
                                                        </button>
                                                    ))}

                                                    {visibleRecords.length === 0 && (
                                                        <div className="slc-record-empty">No records found</div>
                                                    )}
                                                </div>

                                                <div className="slc-record-menu-footer">
                                                    Showing {visibleRecords.length} of {availableRecords.length} records
                                                    {recordSearch.trim() &&
                                                        visibleRecords.length !== availableRecords.length && (
                                                            <span>Search filter active</span>
                                                        )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                    <button
                                        className="slc-icon-button"
                                        onClick={handleRefreshRecords}
                                        type="button"
                                        aria-label="Refresh records"
                                    >
                                        <Icon name="refresh" />
                                    </button>
                                </div>
                            </div>

                            <div className="slc-step-divider">
                                <Icon name="chevron" />
                            </div>

                            <div className="slc-step-panel slc-step-panel-wide">
                                <StepHeader number="3" title="Explore related data" />
                                <p>What do you want to explore about this {selectedDomain.label}?</p>
                                <div className="slc-progress-line">
                                    <span />
                                </div>
                            </div>
                        </section>

                        <section className="slc-explorer-grid">
                            <section className="slc-record-card" aria-label="Selected record summary">
                                <div className="slc-record-identity">
                                    <Icon name={selectedDomain.icon} tone={selectedDomain.color} />
                                    <div>
                                        <span>{selectedDomain.label}</span>
                                        <strong>{selectedRecord}</strong>
                                    </div>
                                    <em>Active</em>
                                </div>
                                <dl>
                                    <div>
                                        <dt>Description</dt>
                                        <dd>{selectedRecordDescription}</dd>
                                    </div>
                                    <div>
                                        <dt>Status</dt>
                                        <dd>
                                            <span className="slc-status-dot" />
                                            {selectedRecordStatus}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt>Created On</dt>
                                        <dd>{selectedRecordCreatedOn}</dd>
                                    </div>
                                </dl>
                                <button className="slc-inspect-button" type="button">
                                    Inspect {selectedDomain.label}
                                    <Icon name="external" />
                                </button>
                                <span className="slc-open-details">Open full details page</span>
                            </section>

                            <section className="slc-lower-grid">
                                <div className="slc-related-panel">
                                    <div className="slc-section-title">
                                        Showing data related to
                                        <span>{selectedDomain.label}</span>
                                        <strong>{selectedRecord}</strong>
                                    </div>

                                    <div
                                        className="slc-relation-carousel"
                                        ref={relationScrollerRef}
                                        onScroll={updateRelationEdgeFade}
                                        onWheel={handleRelationWheel}
                                    >
                                        {relationSlots.map((relation, index) =>
                                            relation ? (
                                                <button
                                                    className={`slc-relation-card${
                                                        relation.key === targetDomainKey
                                                            ? " slc-relation-card-active"
                                                            : ""
                                                    }`}
                                                    key={relation.key}
                                                    onClick={() => handleRelationClick(relation)}
                                                    aria-pressed={relation.key === targetDomainKey}
                                                    type="button"
                                                >
                                                    <Icon name={relation.icon} tone={relation.color} />
                                                    <strong>{relation.title}</strong>
                                                    <p>{relation.description}</p>
                                                    <div className="slc-relation-card-footer">
                                                        <Icon name="document" />
                                                        <span>
                                                            <b>{relation.count}</b>
                                                            records
                                                        </span>
                                                        <Icon name="arrow" />
                                                    </div>
                                                </button>
                                            ) : (
                                                <span
                                                    aria-hidden="true"
                                                    className="slc-relation-placeholder"
                                                    key={`relation-placeholder-${index}`}
                                                />
                                            )
                                        )}
                                    </div>

                                    <p className="slc-note">
                                        <span>i</span>
                                        These are the most relevant relationships for {selectedDomain.label}{" "}
                                        {selectedRecord}. Other connections may be available.
                                    </p>
                                </div>

                                <aside className="slc-current-panel" aria-label="Current selection">
                                    <div className="slc-current-heading">
                                        <Icon name="flow" />
                                        <div>
                                            <strong>Current selection</strong>
                                            <span>Review your path before exploring.</span>
                                        </div>
                                    </div>
                                    <div className="slc-path-card">
                                        <Icon name={selectedDomain.icon} tone={selectedDomain.color} />
                                        <div>
                                            <span>{selectedDomain.label}</span>
                                            <strong>{selectedRecord}</strong>
                                        </div>
                                    </div>
                                    <div className="slc-path-arrow">
                                        <Icon name="arrow" />
                                    </div>
                                    <div className="slc-path-card slc-path-card-target">
                                        <Icon name={targetDomain.icon} tone={targetDomain.color} />
                                        <div>
                                            <span>Related to</span>
                                            <strong>{targetDomain.plural}</strong>
                                        </div>
                                    </div>
                                    <button
                                        className="slc-primary-button"
                                        disabled={
                                            !targetRelation ||
                                            props.onExploreData?.isExecuting ||
                                            (Boolean(props.onExploreData) && !props.onExploreData?.canExecute)
                                        }
                                        onClick={handleExploreData}
                                        type="button"
                                    >
                                        Explore Data
                                        <Icon name="arrow" />
                                    </button>
                                </aside>
                            </section>
                        </section>

                        <aside className="slc-history-panel" aria-label="Selection history">
                            <div className="slc-history-heading">
                                <Icon name="history" />
                                <div>
                                    <strong>Selection History</strong>
                                    <span>Your recent explorations.</span>
                                </div>
                            </div>

                            <div
                                className="slc-history-list"
                                ref={historyScrollerRef}
                                onScroll={updateHistoryEdgeFade}
                                onWheel={handleHistoryWheel}
                            >
                                {history.length === 0 && (
                                    <div className="slc-history-empty">No explored steps in this session.</div>
                                )}

                                {history.map(step => {
                                    const sourceDomain = getDomainDefinition(step.sourceDomainKey);
                                    const stepTargetDomain = getDomainDefinition(step.targetDomainKey);

                                    return (
                                        <article
                                            className={`slc-history-card${
                                                step.id === activeHistoryStepId ? " slc-history-card-active" : ""
                                            }`}
                                            key={step.id}
                                            onClick={() => handleRestoreHistoryStep(step)}
                                            onKeyDown={event => handleHistoryStepKeyDown(event, step)}
                                            role="button"
                                            tabIndex={0}
                                            aria-pressed={step.id === activeHistoryStepId}
                                            aria-label={`Restore ${sourceDomain.label} ${step.sourceRecord} to ${stepTargetDomain.plural}`}
                                        >
                                            <button
                                                className="slc-history-delete"
                                                onClick={event => {
                                                    event.stopPropagation();
                                                    handleRemoveHistoryStep(step);
                                                }}
                                                type="button"
                                                aria-label={`Remove ${sourceDomain.label} ${step.sourceRecord}`}
                                            >
                                                <Icon name="trash" />
                                            </button>
                                            <div className="slc-history-restore">
                                                <div className="slc-history-row">
                                                    <Icon name={sourceDomain.icon} tone={sourceDomain.color} />
                                                    <div>
                                                        <span>{sourceDomain.label}</span>
                                                        <strong>{step.sourceRecord}</strong>
                                                    </div>
                                                </div>
                                                <div className="slc-history-row">
                                                    <Icon name={stepTargetDomain.icon} tone={stepTargetDomain.color} />
                                                    <div>
                                                        <span>Intersection</span>
                                                        <strong>{stepTargetDomain.plural}</strong>
                                                    </div>
                                                </div>
                                                <small>
                                                    {formatHistoryTime(step.createdAt)} -{" "}
                                                    {formatCountLabel(step.resultCount)} results
                                                </small>
                                                {step.resultRecords.length > 0 && (
                                                    <ul className="slc-history-target-items">
                                                        {step.resultRecords.slice(0, 3).map(record => (
                                                            <li key={`${step.id}-${record}`}>{record}</li>
                                                        ))}
                                                        {step.resultRecords.length > 3 && (
                                                            <li className="slc-history-target-more">
                                                                +{step.resultRecords.length - 3} more
                                                            </li>
                                                        )}
                                                    </ul>
                                                )}
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>

                            <button
                                className="slc-clear-button"
                                disabled={
                                    history.length === 0 ||
                                    props.onClearHistory?.isExecuting ||
                                    (Boolean(props.onClearHistory) && !props.onClearHistory?.canExecute)
                                }
                                onClick={handleClearHistory}
                                type="button"
                            >
                                <Icon name="trash" />
                                Clear History
                            </button>
                        </aside>
                    </section>
                </section>
            </main>
        </div>
    );
}

function getMendixHistorySteps(props: ExplorerBindingProps): NavigationStep[] | undefined {
    const items = props.historySource?.items;

    if (!props.historySource || !items) {
        return undefined;
    }

    return items
        .map((item, index) => {
            const sourceEntityName = getListAttributeStringValue(props.historySourceEntity, item);
            const targetEntityName = getListAttributeStringValue(props.historyTargetEntity, item);
            const sourceDomainKey = resolveDomainKeyFromText(sourceEntityName, "serial");
            const targetDomainKey = resolveDomainKeyFromText(targetEntityName, "workOrder");
            const resultRecords = getHistoryTargetRecordLabels(props, item, targetDomainKey);
            const sourceRecord =
                getListAttributeStringValue(props.historySourceItem, item) ??
                getListAttributeStringValue(props.historySourceItemGuid, item) ??
                `${getDomainDefinition(sourceDomainKey).label} ${index + 1}`;
            const numberInList = getListAttributeNumberValue(props.historyNumberInList, item);
            const createdAt = getListAttributeDateValue(props.historyCreatedOn, item)?.getTime() ?? Date.now() - index;

            return {
                createdAt,
                historyItem: item,
                id: item.id,
                numberInList,
                resultCount: resultRecords.length || getDomainDefinition(targetDomainKey).count,
                resultRecords,
                sourceDomainKey,
                sourceEntityName,
                sourceItemGuid: getListAttributeStringValue(props.historySourceItemGuid, item),
                sourceRecord,
                targetDomainKey,
                targetEntityName
            };
        })
        .sort(compareHistorySteps);
}

function getHistoryTargetRecordLabels(
    props: ExplorerBindingProps,
    historyItem: ObjectItem,
    targetDomainKey: DomainKey
): string[] {
    const descriptor = historyTargetAssociationDescriptors.find(item => item.key === targetDomainKey);
    const association = descriptor
        ? (props[descriptor.associationKey] as ListReferenceValue | ListReferenceSetValue | undefined)
        : undefined;
    const associatedItems = getListAssociatedObjectItems(association, historyItem);
    const displayAttribute =
        getSelectionLabelAttribute(props, targetDomainKey) ?? getDomainDisplayAttribute(props, targetDomainKey);

    return associatedItems.map(item => getListAttributeStringValue(displayAttribute, item) ?? item.id);
}

function getListAssociatedObjectItems(
    association: ListReferenceValue | ListReferenceSetValue | undefined,
    item: ObjectItem
): ObjectItem[] {
    const value = association?.get(item).value;

    if (Array.isArray(value)) {
        return value;
    }

    return value ? [value] : [];
}

function compareHistorySteps(left: NavigationStep, right: NavigationStep): number {
    if (typeof left.numberInList === "number" && typeof right.numberInList === "number") {
        const numberDifference = right.numberInList - left.numberInList;

        if (numberDifference !== 0) {
            return numberDifference;
        }
    } else if (typeof left.numberInList === "number") {
        return -1;
    } else if (typeof right.numberInList === "number") {
        return 1;
    }

    if (right.createdAt !== left.createdAt) {
        return right.createdAt - left.createdAt;
    }

    return right.id.localeCompare(left.id);
}

function getMatchingHistoryStepId(
    history: NavigationStep[],
    sourceDomainKey: DomainKey,
    sourceRecord: string,
    sourceItemGuid: string | undefined,
    targetDomainKey: DomainKey
): string | undefined {
    return history.find(step =>
        doesNavigationStepMatchSelection(step, sourceDomainKey, sourceRecord, sourceItemGuid, targetDomainKey)
    )?.id;
}

function doesNavigationStepMatchSelection(
    step: NavigationStep,
    sourceDomainKey: DomainKey,
    sourceRecord: string,
    sourceItemGuid: string | undefined,
    targetDomainKey: DomainKey
): boolean {
    if (step.sourceDomainKey !== sourceDomainKey || step.targetDomainKey !== targetDomainKey) {
        return false;
    }

    if (step.sourceItemGuid && sourceItemGuid) {
        return step.sourceItemGuid === sourceItemGuid;
    }

    return step.sourceRecord === sourceRecord;
}

function getDomainDefinition(key: DomainKey): DomainDefinition {
    return domains.find(domain => domain.key === key) ?? domains[0];
}

function getMendixEntityName(key: DomainKey): string {
    return mendixEntityNameByDomain[key];
}

function resolveDomainKeyFromText(value: string | undefined, fallback: DomainKey): DomainKey {
    const normalizedValue = normalizeEntityName(value);

    if (!normalizedValue) {
        return fallback;
    }

    return (
        domains.find(domain => {
            const aliases = domainAliases[domain.key];

            return aliases.some(alias => {
                const normalizedAlias = normalizeEntityName(alias);

                return normalizedValue === normalizedAlias || normalizedValue.endsWith(normalizedAlias);
            });
        })?.key ?? fallback
    );
}

function normalizeEntityName(value: string | undefined): string {
    return value?.toLocaleLowerCase().replace(/[^a-z0-9]/g, "") ?? "";
}

function getDomainSource(props: ExplorerBindingProps, key: DomainKey): ListValue | undefined {
    const descriptor = entityBindingDescriptors.find(item => item.key === key);

    return descriptor ? (props[descriptor.sourceKey] as ListValue | undefined) : undefined;
}

function getDomainDisplayAttribute(
    props: ExplorerBindingProps,
    key: DomainKey
): ListAttributeValue<string> | undefined {
    const descriptor = entityBindingDescriptors.find(item => item.key === key);

    return descriptor?.displayAttributeKey
        ? (props[descriptor.displayAttributeKey] as ListAttributeValue<string> | undefined)
        : undefined;
}

function getSelectionSource(props: ExplorerBindingProps, key: DomainKey): ListValue | undefined {
    const descriptor = selectionBindingDescriptors.find(item => item.key === key);

    return descriptor ? (props[descriptor.sourceKey] as ListValue | undefined) : undefined;
}

function getSelectionLabelAttribute(
    props: ExplorerBindingProps,
    key: DomainKey
): ListAttributeValue<string> | undefined {
    const descriptor = selectionBindingDescriptors.find(item => item.key === key);

    return descriptor ? (props[descriptor.labelAttributeKey] as ListAttributeValue<string> | undefined) : undefined;
}

function getSelectionOnSelectAction(props: ExplorerBindingProps, key: DomainKey): ListActionValue | undefined {
    const descriptor = selectionBindingDescriptors.find(item => item.key === key);

    return descriptor ? (props[descriptor.actionKey] as ListActionValue | undefined) : undefined;
}

function getEntityOnClickAction(props: ExplorerBindingProps, key: DomainKey): ListActionValue | undefined {
    const descriptor = entityBindingDescriptors.find(item => item.key === key);

    return descriptor ? (props[descriptor.actionKey] as ListActionValue | undefined) : undefined;
}

function executeHistoryStepSelectionActions(props: ExplorerBindingProps, step: NavigationStep): void {
    const sourceItem = getRecordItemForDomain(props, step.sourceDomainKey, step.sourceRecord, step.sourceItemGuid);

    if (sourceItem) {
        executeListAction(getSelectionOnSelectAction(props, step.sourceDomainKey), sourceItem);
    }

    const targetItem =
        getHistoryTargetActionItem(props, step) ??
        getRecordItemForDomain(props, step.targetDomainKey, step.resultRecords[0], undefined);

    if (targetItem) {
        executeListAction(getEntityOnClickAction(props, step.targetDomainKey), targetItem);
    }
}

function getRecordItemForDomain(
    props: ExplorerBindingProps,
    key: DomainKey,
    recordLabel: string | undefined,
    recordGuid: string | undefined
): ObjectItem | undefined {
    const source = getSelectionSource(props, key) ?? getDomainSource(props, key);
    const displayAttribute = getSelectionLabelAttribute(props, key) ?? getDomainDisplayAttribute(props, key);

    return getMatchingObjectItem(source?.items, displayAttribute, recordLabel, recordGuid);
}

function getHistoryTargetActionItem(props: ExplorerBindingProps, step: NavigationStep): ObjectItem | undefined {
    if (!step.historyItem) {
        return undefined;
    }

    const descriptor = historyTargetAssociationDescriptors.find(item => item.key === step.targetDomainKey);
    const association = descriptor
        ? (props[descriptor.associationKey] as ListReferenceValue | ListReferenceSetValue | undefined)
        : undefined;
    const associatedItems = getListAssociatedObjectItems(association, step.historyItem);
    const displayAttribute =
        getSelectionLabelAttribute(props, step.targetDomainKey) ??
        getDomainDisplayAttribute(props, step.targetDomainKey);

    return (
        getMatchingObjectItem(associatedItems, displayAttribute, step.resultRecords[0], undefined) ?? associatedItems[0]
    );
}

function getMatchingObjectItem(
    items: ObjectItem[] | undefined,
    displayAttribute: ListAttributeValue<string> | undefined,
    recordLabel: string | undefined,
    recordGuid: string | undefined
): ObjectItem | undefined {
    if (!items?.length) {
        return undefined;
    }

    return (
        items.find(item => {
            const label = getListAttributeStringValue(displayAttribute, item);

            return (
                Boolean(recordGuid && item.id === recordGuid) ||
                Boolean(recordLabel && (label === recordLabel || item.id === recordLabel))
            );
        }) ?? items[0]
    );
}

function getSelectionDescription(
    props: ExplorerBindingProps,
    key: DomainKey,
    item: ObjectItem | undefined
): string | undefined {
    const descriptor = selectionBindingDescriptors.find(selection => selection.key === key);

    return descriptor && item
        ? getListAttributeStringValue(props[descriptor.descriptionAttributeKey] as ListAttributeValue<string>, item)
        : undefined;
}

function getSelectionStatus(
    props: ExplorerBindingProps,
    key: DomainKey,
    item: ObjectItem | undefined
): string | undefined {
    const descriptor = selectionBindingDescriptors.find(selection => selection.key === key);

    return descriptor && item
        ? getListAttributeStringValue(props[descriptor.statusAttributeKey] as ListAttributeValue<string>, item)
        : undefined;
}

function getSelectionCreatedOn(
    props: ExplorerBindingProps,
    key: DomainKey,
    item: ObjectItem | undefined
): string | undefined {
    const descriptor = selectionBindingDescriptors.find(selection => selection.key === key);

    return descriptor && item
        ? getListAttributeDisplayValue(props[descriptor.createdOnAttributeKey] as ListAttributeValue, item)
        : undefined;
}

function getRuntimeRelations(
    props: ExplorerBindingProps,
    selectedDomainKey: DomainKey,
    selectedDomain: DomainDefinition
): RuntimeRelationDefinition[] {
    const hasBoundEntity = entityBindingDescriptors.some(
        descriptor => props[descriptor.sourceKey] || props[descriptor.actionKey] || props[descriptor.associationKey]
    );

    return baseRelations
        .filter(relation => relation.key !== selectedDomainKey)
        .map(relation => {
            const descriptor = entityBindingDescriptors.find(item => item.key === relation.key);
            const source = descriptor ? (props[descriptor.sourceKey] as ListValue | undefined) : undefined;
            const onClick = descriptor ? (props[descriptor.actionKey] as ListActionValue | undefined) : undefined;
            const association = descriptor ? props[descriptor.associationKey] : undefined;
            const isBound = Boolean(source || onClick || association);

            return {
                ...relation,
                count: getSourceCountLabel(source, relation.count),
                description: relation.description.replace("this record", `this ${selectedDomain.label}`),
                isBound,
                item: source?.items?.[0],
                onClick,
                source
            };
        })
        .filter(relation => !hasBoundEntity || relation.isBound);
}

function getRecordLabels(
    source: ListValue | undefined,
    fallbackDomainKey: DomainKey,
    displayAttribute?: ListAttributeValue<string>,
    options: RecordLabelOptions = {}
): string[] {
    return getRecordOptions(source, fallbackDomainKey, displayAttribute, options).map(record => record.label);
}

function getRecordOptions(
    source: ListValue | undefined,
    fallbackDomainKey: DomainKey,
    displayAttribute?: ListAttributeValue<string>,
    options: RecordLabelOptions = {}
): RecordOption[] {
    const sourceRecords = source?.items
        ?.map(item => ({
            guid: item.id,
            item,
            label: getListAttributeStringValue(displayAttribute, item) ?? item.id
        }))
        .filter(record => Boolean(record.label));

    if (sourceRecords?.length) {
        return dedupeRecordOptions(sourceRecords);
    }

    if (options.useFallbackRecords === false) {
        return [];
    }

    return recordsByDomain[fallbackDomainKey].map(record => ({ guid: record, label: record }));
}

function ensureSelectedRecordOption(
    options: RecordOption[],
    selectedRecord: string | undefined,
    selectedGuid: string | undefined
): RecordOption[] {
    if (!selectedRecord && !selectedGuid) {
        return options;
    }

    const hasSelection = options.some(
        option => option.label === selectedRecord || Boolean(selectedGuid && option.guid === selectedGuid)
    );

    if (hasSelection) {
        return options;
    }

    const label = selectedRecord ?? selectedGuid;

    return label ? [{ guid: selectedGuid ?? label, label }, ...options] : options;
}

function getRecordGuid(options: RecordOption[], selectedRecord: string, selectedGuid: string | undefined): string {
    const matchedRecord = options.find(
        option => option.label === selectedRecord || Boolean(selectedGuid && option.guid === selectedGuid)
    );

    return matchedRecord?.guid ?? selectedGuid ?? selectedRecord;
}

function getSelectedRecordOption(
    options: RecordOption[],
    selectedRecord: string,
    selectedGuid: string | undefined
): RecordOption | undefined {
    return options.find(
        option => option.label === selectedRecord || Boolean(selectedGuid && option.guid === selectedGuid)
    );
}

function dedupeRecordOptions(options: RecordOption[]): RecordOption[] {
    const seenKeys = new Set<string>();

    return options.filter(option => {
        const key = option.guid || option.label;

        if (seenKeys.has(key)) {
            return false;
        }

        seenKeys.add(key);

        return true;
    });
}

function getEditableStringValue(attribute: EditableValue<string> | undefined): string | undefined {
    const value = attribute?.value?.trim();

    return value || undefined;
}

function setEditableStringValue(attribute: EditableValue<string> | undefined, value: string | undefined): boolean {
    if (!attribute || attribute.readOnly || attribute.value === value) {
        return false;
    }

    attribute.setValue(value);
    return true;
}

function getListAttributeStringValue(
    attribute: ListAttributeValue<string> | undefined,
    item: ObjectItem
): string | undefined {
    const value = attribute?.get(item);
    const rawValue = value?.value?.trim();
    const displayValue = value?.displayValue?.trim();

    return rawValue || displayValue || undefined;
}

function getListAttributeDisplayValue(attribute: ListAttributeValue | undefined, item: ObjectItem): string | undefined {
    const value = attribute?.get(item);
    const displayValue = value?.displayValue?.trim();
    const rawValue = value?.value;

    if (displayValue) {
        return displayValue;
    }

    if (rawValue instanceof Date) {
        return new Intl.DateTimeFormat(undefined, {
            day: "numeric",
            month: "short",
            year: "numeric"
        }).format(rawValue);
    }

    if (rawValue === undefined || rawValue === null) {
        return undefined;
    }

    const stringValue = String(rawValue).trim();

    return stringValue || undefined;
}

function getListAttributeNumberValue(attribute: ListAttributeValue | undefined, item: ObjectItem): number | undefined {
    const value = attribute?.get(item);
    const rawValue = value?.value as unknown;
    const displayValue = value?.displayValue?.trim();

    if (typeof rawValue === "number") {
        return rawValue;
    }

    if (rawValue && typeof rawValue === "object" && "toNumber" in rawValue) {
        const numberValue = (rawValue as { toNumber: () => number }).toNumber();

        return Number.isFinite(numberValue) ? numberValue : undefined;
    }

    if (displayValue) {
        const parsedValue = Number(displayValue);

        return Number.isFinite(parsedValue) ? parsedValue : undefined;
    }

    return undefined;
}

function getListAttributeDateValue(attribute: ListAttributeValue | undefined, item: ObjectItem): Date | undefined {
    const rawValue = attribute?.get(item).value;

    return rawValue instanceof Date ? rawValue : undefined;
}

function executeAction(action: ActionValue | undefined): boolean {
    if (action?.canExecute && !action.isExecuting) {
        action.execute();
        return true;
    }

    return false;
}

function executeListAction(action: ListActionValue | undefined, item: ObjectItem): boolean {
    const resolvedAction = action?.get(item);

    if (resolvedAction?.canExecute && !resolvedAction.isExecuting) {
        resolvedAction.execute();
        return true;
    }

    return false;
}

function getFallbackTargetKey(sourceDomainKey: DomainKey): DomainKey {
    return baseRelations.find(relation => relation.key !== sourceDomainKey)?.key ?? "serial";
}

function createNavigationStepId(sourceDomainKey: DomainKey, sourceRecord: string, targetDomainKey: DomainKey): string {
    return `${sourceDomainKey}:${sourceRecord}:${targetDomainKey}:${Date.now()}`;
}

function getNavigationStepSignature(step: NavigationStep): string {
    return `${step.sourceDomainKey}:${step.sourceRecord}:${step.targetDomainKey}`;
}

function addNavigationStep(history: NavigationStep[], step: NavigationStep): NavigationStep[] {
    const stepSignature = getNavigationStepSignature(step);
    const dedupedHistory = history.filter(item => getNavigationStepSignature(item) !== stepSignature);

    return [step, ...dedupedHistory].slice(0, maxHistorySteps);
}

function formatHistoryTime(createdAt: number): string {
    const elapsedSeconds = Math.max(0, Math.floor((Date.now() - createdAt) / 1000));

    if (elapsedSeconds < 60) {
        return "Just now";
    }

    const elapsedMinutes = Math.floor(elapsedSeconds / 60);
    if (elapsedMinutes < 60) {
        return `${elapsedMinutes} min ago`;
    }

    const elapsedHours = Math.floor(elapsedMinutes / 60);
    if (elapsedHours < 24) {
        return `${elapsedHours} hr ago`;
    }

    return `${Math.floor(elapsedHours / 24)} d ago`;
}

function formatCountLabel(count: number | string): string {
    return typeof count === "number" ? count.toLocaleString() : count;
}

function resolveAssetUrl(source: string): string {
    if (/^(data:|https?:|\/)/.test(source)) {
        return source;
    }

    return `/${source.replace(/^\.\//, "")}`;
}

function getSourceCountLabel(source: ListValue | undefined, fallback: number | string): number | string {
    if (!source) {
        return fallback;
    }

    if (typeof source.totalCount === "number") {
        return source.totalCount;
    }

    const loadedCount = source.items?.length;

    if (typeof loadedCount === "number") {
        return source.hasMoreItems ? `${loadedCount}+` : loadedCount;
    }

    return fallback;
}

function StepHeader({ number, title }: { number: string; title: string }): ReactElement {
    return (
        <div className="slc-step-header">
            <span>{number}</span>
            <strong>{title}</strong>
        </div>
    );
}

function Icon({ name, tone = "cyan" }: { name: IconName; tone?: DomainTone }): ReactElement {
    const common = {
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 1.9,
        strokeLinecap: "round" as const,
        strokeLinejoin: "round" as const,
        "aria-hidden": true
    };

    return (
        <svg className={`slc-icon slc-icon-${tone}`} {...common}>
            {renderIconPath(name)}
        </svg>
    );
}

function renderIconPath(name: IconName): ReactElement {
    switch (name) {
        case "bars":
            return (
                <g>
                    <path d="M5 4v16" />
                    <path d="M9 4v16" />
                    <path d="M13 4v16" />
                    <path d="M17 4v16" />
                    <path d="M21 4v16" />
                </g>
            );
        case "cube":
            return (
                <g>
                    <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
                    <path d="m4.5 7.7 7.5 4.2 7.5-4.2" />
                    <path d="M12 12v8.5" />
                </g>
            );
        case "database":
            return (
                <g>
                    <ellipse cx="12" cy="5" rx="7" ry="3" />
                    <path d="M5 5v7c0 1.7 3.1 3 7 3s7-1.3 7-3V5" />
                    <path d="M5 12v7c0 1.7 3.1 3 7 3s7-1.3 7-3v-7" />
                </g>
            );
        case "network":
            return (
                <g>
                    <circle cx="6" cy="6" r="2" />
                    <circle cx="18" cy="18" r="2" />
                    <circle cx="6" cy="18" r="2" />
                    <path d="M7.5 7.5 16.5 16.5" />
                    <path d="M6 8v8" />
                </g>
            );
        case "factory":
            return (
                <g>
                    <path d="M3 21V9l5 3V8l5 4V7l8 5v9H3Z" />
                    <path d="M7 17h2" />
                    <path d="M13 17h2" />
                    <path d="M18 17h2" />
                </g>
            );
        case "gauge":
            return (
                <g>
                    <path d="M4 15a8 8 0 1 1 16 0" />
                    <path d="M12 15l4-5" />
                    <path d="M6 15h12" />
                    <path d="M8 10.5 6.5 9" />
                    <path d="M16 10.5 17.5 9" />
                </g>
            );
        case "settings":
            return (
                <g>
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19 12a7.8 7.8 0 0 0-.1-1.2l2-1.5-2-3.4-2.4 1a8.6 8.6 0 0 0-2-1.2L14 3h-4l-.5 2.7a8.6 8.6 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.5A7.8 7.8 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.5 2 3.4 2.4-1a8.6 8.6 0 0 0 2 1.2L10 21h4l.5-2.7a8.6 8.6 0 0 0 2-1.2l2.4 1 2-3.4-2-1.5c.1-.4.1-.8.1-1.2Z" />
                </g>
            );
        case "history":
            return (
                <g>
                    <path d="M3 12a9 9 0 1 0 3-6.7" />
                    <path d="M3 4v6h6" />
                    <path d="M12 7v5l3 2" />
                </g>
            );
        case "trash":
            return (
                <g>
                    <path d="M4 7h16" />
                    <path d="M10 11v6" />
                    <path d="M14 11v6" />
                    <path d="M6 7l1 14h10l1-14" />
                    <path d="M9 7V4h6v3" />
                </g>
            );
        case "refresh":
            return (
                <g>
                    <path d="M20 6v5h-5" />
                    <path d="M4 18v-5h5" />
                    <path d="M18.4 9A7 7 0 0 0 6 7.6" />
                    <path d="M5.6 15A7 7 0 0 0 18 16.4" />
                </g>
            );
        case "external":
            return (
                <g>
                    <path d="M14 4h6v6" />
                    <path d="M10 14 20 4" />
                    <path d="M20 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5" />
                </g>
            );
        case "document":
            return (
                <g>
                    <path d="M6 3h8l4 4v14H6V3Z" />
                    <path d="M14 3v5h5" />
                    <path d="M9 13h6" />
                    <path d="M9 17h6" />
                </g>
            );
        case "shield":
            return <path d="M12 3 5 6v5c0 4.4 2.8 8.4 7 10 4.2-1.6 7-5.6 7-10V6l-7-3Z" />;
        case "user":
            return (
                <g>
                    <circle cx="12" cy="8" r="3" />
                    <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
                </g>
            );
        case "spark":
            return (
                <g>
                    <path d="M12 3v18" />
                    <path d="M4 7l16 10" />
                    <path d="M20 7 4 17" />
                </g>
            );
        case "stairs":
            return <path d="M4 19h5v-4h5v-4h6V7" />;
        case "arrow":
            return (
                <g>
                    <path d="M5 12h14" />
                    <path d="m13 6 6 6-6 6" />
                </g>
            );
        case "eye":
            return (
                <g>
                    <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
                    <circle cx="12" cy="12" r="2.5" />
                </g>
            );
        case "home":
            return (
                <g>
                    <path d="M3 11 12 4l9 7" />
                    <path d="M5 10v10h5v-6h4v6h5V10" />
                </g>
            );
        case "menu":
            return (
                <g>
                    <path d="M4 7h16" />
                    <path d="M4 12h16" />
                    <path d="M4 17h16" />
                </g>
            );
        case "chevron":
            return <path d="m9 6 6 6-6 6" />;
        case "flow":
            return (
                <g>
                    <path d="M6 8v8" />
                    <path d="M18 8v8" />
                    <path d="M6 12h12" />
                    <rect x="3" y="4" width="6" height="4" rx="1" />
                    <rect x="15" y="4" width="6" height="4" rx="1" />
                    <rect x="3" y="16" width="6" height="4" rx="1" />
                    <rect x="15" y="16" width="6" height="4" rx="1" />
                </g>
            );
        case "search":
            return (
                <g>
                    <circle cx="11" cy="11" r="6" />
                    <path d="m16 16 5 5" />
                </g>
            );
        default:
            return <path d="M4 12h16" />;
    }
}
