"use client";

import { useId, useState } from "react";
import { CheckIcon, MinusIcon, PlusIcon } from "@/components/ui/icons";
import {
  colorPaletteOptions,
  garmentCategories,
  getCategoryById,
} from "@/lib/booking-options";
import { getCategorySpecificationConfig } from "@/lib/category-specifications";
import {
  DEFAULT_MEASUREMENT_TEMPLATES,
  computeMannequinProportions,
  getDefaultTemplateForCategory,
  getMeasurementTemplateById,
  getTemplateFieldValue,
  parseMeasurementNumeric,
  stepMeasurementValue,
} from "@/lib/measurement-studio";
import type {
  CelmiraDesignReference,
  CustomerMeasurements,
  DesignSourceType,
  GarmentCategoryId,
  GarmentSpecifications,
  MeasurementTemplateConfig,
  MeasurementTemplateField,
  ReferenceAttachment,
} from "@/lib/types/tailor";

const OUTLINE = "#3b2b25";
const COCOA = "#704f46";
const ROSE = "#c19a90";
const IVORY = "#fbf7f2";
const CREAM = "#f5ece3";
const MANNEQUIN_SKIN = "#ebd9ca";
const CX = 150;

function round(n: number): number {
  return Math.round(n * 10) / 10;
}

function hasDetail(value: string, disabledPrefix = "Tanpa"): boolean {
  return Boolean(value) && !value.startsWith(disabledPrefix);
}

function PillTag({
  x,
  y,
  text,
  active,
}: {
  x: number;
  y: number;
  text: string;
  active: boolean;
}) {
  const width = Math.max(46, text.length * 6.1 + 12);
  const height = 18;
  return (
    <g
      style={{ pointerEvents: "all" }}
      transform={`translate(${round(x - width / 2)}, ${round(y - height / 2)})`}
    >
      <rect
        fill={active ? OUTLINE : IVORY}
        height={height}
        pointerEvents="all"
        rx={9}
        stroke={active ? OUTLINE : COCOA}
        strokeOpacity={active ? 1 : 0.45}
        strokeWidth={1}
        width={width}
      />
      <text
        dominantBaseline="central"
        fill={active ? IVORY : OUTLINE}
        fontFamily="var(--font-sans)"
        fontSize="9.5"
        fontWeight={active ? 600 : 500}
        textAnchor="middle"
        x={width / 2}
        y={height / 2}
      >
        {text}
      </text>
    </g>
  );
}

export type GarmentMannequinSvgProps = {
  categoryId: GarmentCategoryId | "";
  specifications: GarmentSpecifications;
  measurements?: CustomerMeasurements;
  proportionMode?: "spec" | "measurement";
  showMeasurementOverlay?: boolean;
  activeMeasurementKey?: string | null;
  onSelectMeasurementField?: (fieldKey: string) => void;
  templateOverride?: MeasurementTemplateConfig;
  fieldsOverride?: MeasurementTemplateField[];
  className?: string;
};

function computeMannequinGeometry({
  categoryId,
  specifications,
  measurements,
  proportionMode = "spec",
  templateOverride,
}: {
  categoryId: GarmentCategoryId | "";
  specifications: GarmentSpecifications;
  measurements?: CustomerMeasurements;
  proportionMode?: "spec" | "measurement";
  templateOverride?: MeasurementTemplateConfig;
}) {
  const effectiveCategory: GarmentCategoryId = categoryId || "gamis";
  const templateId =
    measurements?.templateId ?? getDefaultTemplateForCategory(effectiveCategory);
  const template =
    templateOverride ??
    getMeasurementTemplateById(templateId, DEFAULT_MEASUREMENT_TEMPLATES);

  const values = measurements?.values ?? {
    bust: "",
    waist: "",
    hip: "",
    shoulderWidth: "",
    sleeveLength: "",
    garmentLength: "",
    neckCircumference: "",
  };
  const extraValues = measurements?.extraValues ?? {};
  const p = computeMannequinProportions(template.id, values, extraValues, [template]);

  const isShirt = effectiveCategory === "kemeja-pria" || effectiveCategory === "blazer";
  const isBlazer = effectiveCategory === "blazer";
  const isMukena = effectiveCategory === "mukena";
  const isFlowy =
    effectiveCategory === "gamis" || effectiveCategory === "busana-pernikahan";
  const isKebaya =
    effectiveCategory === "kebaya" ||
    effectiveCategory === "busana-wisuda" ||
    effectiveCategory === "busana-pernikahan";

  const shortLength =
    specifications.lengthOption.includes("Pinggul") ||
    specifications.lengthOption.includes("Tunik") ||
    specifications.lengthOption.includes("Reguler");
  const midLength = specifications.lengthOption.includes("Midi");

  const neckHalf = round(11 * p.neckScale);
  const shoulderY = 88;
  const shoulderHalf = round((isShirt ? 46 : 41) * p.shoulderScale);
  const bustY = 128;
  const bustHalf = round((isShirt ? 44 : 40) * p.bustScale);
  const waistY = 168;
  const waistHalf = round((isFlowy ? 35 : isShirt ? 38 : 29) * p.waistScale);
  const hipY = 210;
  const hipHalf = round((isFlowy ? 54 : 45) * p.hipScale);

  const hasNumericLength = Boolean(values.garmentLength?.trim());
  const specHemY = isShirt ? 258 : shortLength ? 248 : midLength ? 302 : 352;
  const measurementHemY = isMukena
    ? round(166 + p.lengthRatio * 140)
    : isShirt
      ? round(212 + p.lengthRatio * 74)
      : isKebaya
        ? round(226 + p.lengthRatio * 124)
        : round(256 + p.lengthRatio * 108);

  const hemY =
    proportionMode === "measurement" && hasNumericLength
      ? measurementHemY
      : specHemY;
  const backHemY = round(182 + p.backDropRatio * 145);

  const hemHalf = isMukena
    ? round(54 + p.shoulderScale * 20)
    : isFlowy
      ? round(Math.max(hipHalf + 14, 56 * p.hipScale + 12))
      : isShirt
        ? round(Math.max(waistHalf + 6, hipHalf * 0.96))
        : round(Math.max(waistHalf + 10, hipHalf * 1.05));

  const isShortSleeve = specifications.sleeveStyle.includes("Pendek");
  const isThreeQuarter = specifications.sleeveStyle.includes("3/4");
  const isPuffSleeve = specifications.sleeveStyle.includes("Puff");
  const isBalloonSleeve = specifications.sleeveStyle.includes("Balon");
  const isScallopSleeve = specifications.sleeveStyle.includes("Scallop");
  const isMukenaSleeve = specifications.sleeveStyle.includes("Mukena");
  const isTailoredSleeve = specifications.sleeveStyle.includes("Jas");

  const hasNumericSleeve = Boolean(values.sleeveLength?.trim());
  const specSleeveEndY = isShortSleeve
    ? shoulderY + 46
    : isThreeQuarter
      ? shoulderY + 92
      : isScallopSleeve || isMukenaSleeve
        ? shoulderY + 134
        : shoulderY + 124;
  const measurementSleeveEndY = round(shoulderY + 24 + p.sleeveRatio * 112);

  const sleeveEndY =
    proportionMode === "measurement" && hasNumericSleeve
      ? measurementSleeveEndY
      : specSleeveEndY;

  const sleeveOuterOffset = isBalloonSleeve
    ? 24
    : isPuffSleeve
      ? 22
      : isScallopSleeve || isMukenaSleeve
        ? 20
        : isTailoredSleeve
          ? 16
          : 15;
  const sleeveOuterX = round(shoulderHalf + sleeveOuterOffset);
  const sleeveCuffHalfX = isBalloonSleeve
    ? round(shoulderHalf + 8)
    : isScallopSleeve || isMukenaSleeve
      ? round(sleeveOuterX + 5)
      : round(shoulderHalf + 10);

  function getFieldPillCoords(field: MeasurementTemplateField): { x: number; y: number } {
    switch (field.mannequinAnchor) {
      case "face":
        return { x: CX + 80, y: 56 };
      case "neck":
        return { x: CX + 82, y: 62 };
      case "shoulder":
        return { x: Math.max(48, CX - shoulderHalf - 34), y: 62 };
      case "bust":
        return { x: CX, y: bustY - 10 };
      case "waist":
        return { x: CX, y: waistY - 10 };
      case "hip":
        return { x: CX, y: hipY + 15 };
      case "sleeve": {
        if (field.key === "armCircumference") {
          const outerX = CX - sleeveOuterX;
          return { x: Math.max(44, outerX - 24), y: shoulderY + 14 };
        }
        if (field.key === "wristCircumference") {
          const cuffOuterX = CX - sleeveOuterX - 2;
          return {
            x: Math.max(46, cuffOuterX - 18),
            y: Math.min(362, sleeveEndY + 22),
          };
        }
        const startY = shoulderY + 6;
        const endX = CX - sleeveOuterX - 6;
        return {
          x: Math.max(40, endX - 24),
          y: round((startY + sleeveEndY) / 2),
        };
      }
      case "back-length":
        return { x: 44, y: round((34 + backHemY) / 2) };
      case "length":
      default: {
        if (field.key === "skirtLength") {
          const bottomY = Math.min(368, hemY + 26);
          return { x: 224, y: Math.min(350, bottomY - 16) };
        }
        const topY = isMukena ? 76 : shoulderY;
        return { x: 256, y: round((topY + hemY) / 2) };
      }
    }
  }

  return {
    effectiveCategory,
    template,
    values,
    extraValues,
    p,
    isShirt,
    isBlazer,
    isMukena,
    isFlowy,
    isKebaya,
    shortLength,
    neckHalf,
    shoulderY,
    shoulderHalf,
    bustY,
    bustHalf,
    waistY,
    waistHalf,
    hipY,
    hipHalf,
    hemY,
    backHemY,
    hemHalf,
    isShortSleeve,
    isThreeQuarter,
    isPuffSleeve,
    isBalloonSleeve,
    isScallopSleeve,
    isMukenaSleeve,
    isTailoredSleeve,
    sleeveEndY,
    sleeveOuterX,
    sleeveCuffHalfX,
    getFieldPillCoords,
  };
}

export function GarmentMannequinSvg({
  categoryId,
  specifications,
  measurements,
  proportionMode = "spec",
  showMeasurementOverlay = false,
  activeMeasurementKey = null,
  onSelectMeasurementField,
  templateOverride,
  fieldsOverride,
  className = "h-full w-full select-none",
}: GarmentMannequinSvgProps) {
  const uid = useId().replace(/:/g, "");
  const {
    effectiveCategory,
    template,
    values,
    extraValues,
    p,
    isShirt,
    isBlazer,
    isMukena,
    isFlowy,
    isKebaya,
    shortLength,
    neckHalf,
    shoulderY,
    shoulderHalf,
    bustY,
    bustHalf,
    waistY,
    waistHalf,
    hipY,
    hipHalf,
    hemY,
    backHemY,
    hemHalf,
    isPuffSleeve,
    isBalloonSleeve,
    isScallopSleeve,
    isMukenaSleeve,
    isTailoredSleeve,
    sleeveEndY,
    sleeveOuterX,
    sleeveCuffHalfX,
  } = computeMannequinGeometry({
    categoryId,
    specifications,
    measurements,
    proportionMode,
    templateOverride,
  });

  const colorHex = /^#[0-9a-f]{3,8}$/i.test(specifications.colorHex)
    ? specifications.colorHex
    : "#d9bdb2";

  // Kain, motif (polos/garis/kotak/geometris/floral/brokat), lace, bordir, kancing, resleting
  const isBrokatFabric =
    specifications.fabric.includes("Brokat") || specifications.fabric.includes("Lace");
  const isSheerSheenFabric =
    specifications.fabric.includes("Satin") ||
    specifications.fabric.includes("Ceruti") ||
    specifications.fabric.includes("Silk");
  const motifText = (specifications.motif ?? "").toLowerCase();
  const isStripeMotif = motifText.includes("garis") || motifText.includes("stripe");
  const isPlaidMotif = motifText.includes("kotak") || motifText.includes("plaid");
  const isGeometricMotif = motifText.includes("geometris") || motifText.includes("dobby");
  const isFloralMotif = motifText.includes("floral");
  const isBrokatMotif = motifText.includes("brokat") || motifText.includes("bordir");
  const isMukenaOnePiece = specifications.sleeveStyle.toLowerCase().includes("terusan");

  const laceEnabled = hasDetail(specifications.laceDetail) || isBrokatFabric;
  const embroideryEnabled = hasDetail(specifications.embroideryDetail) || isFloralMotif;
  const isPearlEmbroidery = specifications.embroideryDetail.includes("payet");
  const buttonsEnabled = hasDetail(specifications.buttonStyle);
  const isPearlButtons = specifications.buttonStyle.includes("mutiara");
  const zipperEnabled = hasDetail(specifications.zipperStyle);

  const dressBodyPath = `M ${CX - neckHalf - 2} ${shoulderY - 6}
    L ${CX - shoulderHalf} ${shoulderY}
    C ${CX - shoulderHalf - 1} ${shoulderY + 20} ${CX - bustHalf - 2} ${bustY - 12} ${CX - bustHalf} ${bustY}
    C ${CX - bustHalf + 2} ${bustY + 16} ${CX - waistHalf - 3} ${waistY - 14} ${CX - waistHalf} ${waistY}
    C ${CX - waistHalf - 2} ${waistY + 18} ${CX - hipHalf} ${hipY - 14} ${CX - hipHalf} ${hipY}
    L ${CX - hemHalf} ${hemY}
    Q ${CX} ${hemY + (isFlowy ? 12 : 8)} ${CX + hemHalf} ${hemY}
    L ${CX + hipHalf} ${hipY}
    C ${CX + hipHalf} ${hipY - 14} ${CX + waistHalf + 2} ${waistY + 18} ${CX + waistHalf} ${waistY}
    C ${CX + waistHalf + 3} ${waistY - 14} ${CX + bustHalf - 2} ${bustY + 16} ${CX + bustHalf} ${bustY}
    C ${CX + bustHalf + 2} ${bustY - 12} ${CX + shoulderHalf + 1} ${shoulderY + 20} ${CX + shoulderHalf} ${shoulderY}
    L ${CX + neckHalf + 2} ${shoulderY - 6}
    Q ${CX} ${shoulderY + 7} ${CX - neckHalf - 2} ${shoulderY - 6} Z`;

  const shirtBodyPath = `M ${CX - neckHalf - 2} ${shoulderY - 6}
    L ${CX - shoulderHalf} ${shoulderY}
    L ${CX - bustHalf} ${bustY}
    L ${CX - waistHalf} ${waistY}
    L ${CX - hemHalf} ${hemY}
    Q ${CX} ${hemY + 7} ${CX + hemHalf} ${hemY}
    L ${CX + waistHalf} ${waistY}
    L ${CX + bustHalf} ${bustY}
    L ${CX + shoulderHalf} ${shoulderY}
    L ${CX + neckHalf + 2} ${shoulderY - 6}
    Q ${CX} ${shoulderY + 7} ${CX - neckHalf - 2} ${shoulderY - 6} Z`;

  const mukenaBodyPath = `M ${CX - 28} 68
    Q ${CX - 30} 26 ${CX} 24
    Q ${CX + 30} 26 ${CX + 28} 68
    C ${CX + shoulderHalf + 12} 102 ${CX + hemHalf} ${hemY - 30} ${CX + hemHalf - 4} ${hemY}
    Q ${CX} ${hemY + 14} ${CX - hemHalf + 4} ${hemY}
    C ${CX - hemHalf} ${hemY - 30} ${CX - shoulderHalf - 12} 102 ${CX - 28} 68 Z`;

  const activeBodyPath = isMukena
    ? mukenaBodyPath
    : isShirt
      ? shirtBodyPath
      : dressBodyPath;

  const brokatPatternId = `brokat-${uid}`;
  const floralPatternId = `floral-${uid}`;
  const stripePatternId = `stripe-${uid}`;
  const plaidPatternId = `plaid-${uid}`;
  const geometricPatternId = `geometric-${uid}`;
  const sheenGradientId = `sheen-${uid}`;
  const activeOverlayFields = fieldsOverride ?? template.fields;

  const fieldValueLabel = (field: MeasurementTemplateField) => {
    const raw = getTemplateFieldValue({ values, extraValues }, field).trim();
    return raw ? `${raw} cm` : "— cm";
  };

  function renderMeasurementIndicator(field: MeasurementTemplateField) {
    const active = activeMeasurementKey === field.key;
    const strokeColor = active ? OUTLINE : COCOA;
    const strokeOpacity = active ? 0.95 : 0.45;
    const strokeWidth = active ? 2 : 1.15;
    const dash = active ? undefined : "3 3";
    const valueText = fieldValueLabel(field);

    const handleClick = onSelectMeasurementField
      ? () => onSelectMeasurementField(field.key)
      : undefined;
    const interactiveProps = onSelectMeasurementField
      ? {
          role: "button" as const,
          tabIndex: 0,
          "aria-label": `Pilih panduan ${field.label}: ${valueText}`,
          onClick: handleClick,
          onKeyDown: (event: React.KeyboardEvent<SVGGElement>) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              handleClick?.();
            }
          },
          className: "cursor-pointer focus:outline-none",
        }
      : {};

    switch (field.mannequinAnchor) {
      case "face": {
        const rx = round(16 * p.neckScale);
        const ry = round(20 * p.neckScale);
        return (
          <g key={field.key} {...interactiveProps}>
            <ellipse
              cx={CX}
              cy={56}
              fill={active ? ROSE : "none"}
              fillOpacity={active ? 0.14 : 0}
              rx={rx}
              ry={ry}
              stroke={strokeColor}
              strokeDasharray={dash}
              strokeOpacity={strokeOpacity}
              strokeWidth={strokeWidth}
            />
            <line
              stroke={strokeColor}
              strokeOpacity={strokeOpacity}
              strokeWidth={1}
              x1={CX + rx}
              x2={CX + 56}
              y1={56}
              y2={56}
            />
            <PillTag active={active} text={valueText} x={CX + 80} y={56} />
          </g>
        );
      }

      case "neck": {
        const y = 76;
        return (
          <g key={field.key} {...interactiveProps}>
            <path
              d={`M ${CX - neckHalf - 3} ${y} Q ${CX} ${y + 9} ${CX + neckHalf + 3} ${y}`}
              fill="none"
              stroke={strokeColor}
              strokeDasharray={dash}
              strokeOpacity={strokeOpacity}
              strokeWidth={strokeWidth}
            />
            <line
              stroke={strokeColor}
              strokeOpacity={strokeOpacity}
              strokeWidth={1}
              x1={CX + neckHalf + 3}
              x2={CX + 56}
              y1={y}
              y2={62}
            />
            <PillTag active={active} text={valueText} x={CX + 82} y={62} />
          </g>
        );
      }

      case "shoulder": {
        const y = shoulderY - 5;
        const pillX = Math.max(48, CX - shoulderHalf - 34);
        return (
          <g key={field.key} {...interactiveProps}>
            <line
              stroke={strokeColor}
              strokeDasharray={dash}
              strokeOpacity={strokeOpacity}
              strokeWidth={strokeWidth}
              x1={CX - shoulderHalf}
              x2={CX + shoulderHalf}
              y1={y}
              y2={y}
            />
            <line
              stroke={strokeColor}
              strokeOpacity={strokeOpacity}
              strokeWidth={1}
              x1={CX - shoulderHalf}
              x2={pillX + 20}
              y1={y}
              y2={62}
            />
            <circle cx={CX - shoulderHalf} cy={y} fill={strokeColor} fillOpacity={strokeOpacity} r={active ? 3 : 2} />
            <circle cx={CX + shoulderHalf} cy={y} fill={strokeColor} fillOpacity={strokeOpacity} r={active ? 3 : 2} />
            <PillTag active={active} text={valueText} x={pillX} y={62} />
          </g>
        );
      }

      case "bust": {
        const y = bustY;
        return (
          <g key={field.key} {...interactiveProps}>
            <path
              d={`M ${CX - bustHalf} ${y} Q ${CX} ${y + 8} ${CX + bustHalf} ${y}`}
              fill="none"
              stroke={strokeColor}
              strokeDasharray={dash}
              strokeOpacity={strokeOpacity}
              strokeWidth={strokeWidth}
            />
            <circle cx={CX - bustHalf} cy={y} fill={strokeColor} fillOpacity={strokeOpacity} r={active ? 3 : 2} />
            <circle cx={CX + bustHalf} cy={y} fill={strokeColor} fillOpacity={strokeOpacity} r={active ? 3 : 2} />
            <PillTag active={active} text={valueText} x={CX} y={y - 10} />
          </g>
        );
      }

      case "waist": {
        const y = waistY;
        return (
          <g key={field.key} {...interactiveProps}>
            <path
              d={`M ${CX - waistHalf} ${y} Q ${CX} ${y + 7} ${CX + waistHalf} ${y}`}
              fill="none"
              stroke={strokeColor}
              strokeDasharray={dash}
              strokeOpacity={strokeOpacity}
              strokeWidth={strokeWidth}
            />
            <circle cx={CX - waistHalf} cy={y} fill={strokeColor} fillOpacity={strokeOpacity} r={active ? 3 : 2} />
            <circle cx={CX + waistHalf} cy={y} fill={strokeColor} fillOpacity={strokeOpacity} r={active ? 3 : 2} />
            <PillTag active={active} text={valueText} x={CX} y={y - 10} />
          </g>
        );
      }

      case "hip": {
        const y = hipY;
        return (
          <g key={field.key} {...interactiveProps}>
            <path
              d={`M ${CX - hipHalf} ${y} Q ${CX} ${y + 9} ${CX + hipHalf} ${y}`}
              fill="none"
              stroke={strokeColor}
              strokeDasharray={dash}
              strokeOpacity={strokeOpacity}
              strokeWidth={strokeWidth}
            />
            <circle cx={CX - hipHalf} cy={y} fill={strokeColor} fillOpacity={strokeOpacity} r={active ? 3 : 2} />
            <circle cx={CX + hipHalf} cy={y} fill={strokeColor} fillOpacity={strokeOpacity} r={active ? 3 : 2} />
            <PillTag active={active} text={valueText} x={CX} y={y + 15} />
          </g>
        );
      }

      case "sleeve": {
        if (field.key === "armCircumference") {
          const armY = shoulderY + 26;
          const innerX = CX - shoulderHalf - 2;
          const outerX = CX - sleeveOuterX;
          const pillX = Math.max(44, outerX - 24);
          return (
            <g key={field.key} {...interactiveProps}>
              <path
                d={`M ${outerX} ${armY} Q ${round((outerX + innerX) / 2)} ${armY + 5} ${innerX} ${armY}`}
                fill="none"
                stroke={strokeColor}
                strokeDasharray={dash}
                strokeOpacity={strokeOpacity}
                strokeWidth={strokeWidth}
              />
              <line
                stroke={strokeColor}
                strokeOpacity={strokeOpacity}
                strokeWidth={1}
                x1={outerX}
                x2={pillX + 18}
                y1={armY}
                y2={armY - 10}
              />
              <PillTag active={active} text={valueText} x={pillX} y={armY - 12} />
            </g>
          );
        }

        if (field.key === "wristCircumference") {
          const cuffInnerX = CX - sleeveCuffHalfX;
          const cuffOuterX = CX - sleeveOuterX - 2;
          const cuffY = sleeveEndY;
          const pillX = Math.max(46, cuffOuterX - 18);
          const pillY = Math.min(362, cuffY + 22);
          return (
            <g key={field.key} {...interactiveProps}>
              <line
                stroke={strokeColor}
                strokeDasharray={dash}
                strokeOpacity={strokeOpacity}
                strokeWidth={strokeWidth}
                x1={cuffOuterX}
                x2={cuffInnerX}
                y1={cuffY}
                y2={cuffY}
              />
              <line
                stroke={strokeColor}
                strokeOpacity={strokeOpacity}
                strokeWidth={1}
                x1={cuffOuterX}
                x2={pillX + 14}
                y1={cuffY}
                y2={pillY - 6}
              />
              <PillTag active={active} text={valueText} x={pillX} y={pillY} />
            </g>
          );
        }

        const startX = CX - shoulderHalf - 8;
        const startY = shoulderY + 6;
        const endX = CX - sleeveOuterX - 6;
        const endY = sleeveEndY;
        return (
          <g key={field.key} {...interactiveProps}>
            <line
              stroke={strokeColor}
              strokeDasharray={dash}
              strokeOpacity={strokeOpacity}
              strokeWidth={strokeWidth}
              x1={startX}
              x2={endX}
              y1={startY}
              y2={endY}
            />
            <circle cx={startX} cy={startY} fill={strokeColor} fillOpacity={strokeOpacity} r={active ? 3 : 2} />
            <circle cx={endX} cy={endY} fill={strokeColor} fillOpacity={strokeOpacity} r={active ? 3 : 2} />
            <PillTag
              active={active}
              text={valueText}
              x={Math.max(40, endX - 24)}
              y={round((startY + endY) / 2)}
            />
          </g>
        );
      }

      case "back-length": {
        const x = 44;
        const topY = 34;
        return (
          <g key={field.key} {...interactiveProps}>
            <line
              stroke={strokeColor}
              strokeDasharray={dash}
              strokeOpacity={strokeOpacity}
              strokeWidth={strokeWidth}
              x1={x}
              x2={x}
              y1={topY}
              y2={backHemY}
            />
            <line stroke={strokeColor} strokeOpacity={strokeOpacity} strokeWidth={1.2} x1={x - 5} x2={x + 5} y1={topY} y2={topY} />
            <line stroke={strokeColor} strokeOpacity={strokeOpacity} strokeWidth={1.2} x1={x - 5} x2={x + 5} y1={backHemY} y2={backHemY} />
            <PillTag active={active} text={valueText} x={x} y={round((topY + backHemY) / 2)} />
          </g>
        );
      }

      case "length":
      default: {
        if (field.key === "skirtLength") {
          const x = 224;
          const topY = waistY + 14;
          const bottomY = Math.min(368, hemY + 26);
          return (
            <g key={field.key} {...interactiveProps}>
              <line
                stroke={strokeColor}
                strokeDasharray={dash}
                strokeOpacity={strokeOpacity}
                strokeWidth={strokeWidth}
                x1={x}
                x2={x}
                y1={topY}
                y2={bottomY}
              />
              <line stroke={strokeColor} strokeOpacity={strokeOpacity} strokeWidth={1.2} x1={x - 5} x2={x + 5} y1={topY} y2={topY} />
              <line stroke={strokeColor} strokeOpacity={strokeOpacity} strokeWidth={1.2} x1={x - 5} x2={x + 5} y1={bottomY} y2={bottomY} />
              <PillTag active={active} text={valueText} x={x} y={Math.min(350, bottomY - 16)} />
            </g>
          );
        }

        const x = 256;
        const topY = isMukena ? 76 : shoulderY;
        return (
          <g key={field.key} {...interactiveProps}>
            <line
              stroke={strokeColor}
              strokeDasharray={dash}
              strokeOpacity={strokeOpacity}
              strokeWidth={strokeWidth}
              x1={x}
              x2={x}
              y1={topY}
              y2={hemY}
            />
            <line stroke={strokeColor} strokeOpacity={strokeOpacity} strokeWidth={1.2} x1={x - 5} x2={x + 5} y1={topY} y2={topY} />
            <line stroke={strokeColor} strokeOpacity={strokeOpacity} strokeWidth={1.2} x1={x - 5} x2={x + 5} y1={hemY} y2={hemY} />
            <PillTag active={active} text={valueText} x={x} y={round((topY + hemY) / 2)} />
          </g>
        );
      }
    }
  }

  return (
    <svg
      aria-label={`Visualisasi manekin busana ${getCategoryById(effectiveCategory)?.name ?? "Celmira"}`}
      className={className}
      fill="none"
      role="img"
      viewBox="0 0 300 400"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern
          height="18"
          id={brokatPatternId}
          patternUnits="userSpaceOnUse"
          width="18"
        >
          <circle
            cx="9"
            cy="9"
            fill="none"
            r="6"
            stroke="#ffffff"
            strokeOpacity="0.26"
            strokeWidth="0.9"
          />
          <circle cx="9" cy="9" fill="#ffffff" fillOpacity="0.22" r="1.5" />
          <path
            d="M 0 9 L 3 9 M 15 9 L 18 9 M 9 0 L 9 3 M 9 15 L 9 18"
            stroke="#ffffff"
            strokeOpacity="0.22"
            strokeWidth="0.8"
          />
        </pattern>

        <pattern
          height="22"
          id={floralPatternId}
          patternUnits="userSpaceOnUse"
          width="22"
        >
          <circle cx="11" cy="11" fill="#ffffff" fillOpacity="0.34" r="1.5" />
          <circle cx="11" cy="6.5" fill="#ffffff" fillOpacity="0.18" r="1.2" />
          <circle cx="15.5" cy="11" fill="#ffffff" fillOpacity="0.18" r="1.2" />
          <circle cx="11" cy="15.5" fill="#ffffff" fillOpacity="0.18" r="1.2" />
          <circle cx="6.5" cy="11" fill="#ffffff" fillOpacity="0.18" r="1.2" />
        </pattern>

        <pattern
          height="12"
          id={stripePatternId}
          patternUnits="userSpaceOnUse"
          width="10"
        >
          <line stroke="#ffffff" strokeOpacity="0.28" strokeWidth="1" x1="5" x2="5" y1="0" y2="12" />
        </pattern>

        <pattern
          height="14"
          id={plaidPatternId}
          patternUnits="userSpaceOnUse"
          width="14"
        >
          <line stroke="#ffffff" strokeOpacity="0.25" strokeWidth="1" x1="7" x2="7" y1="0" y2="14" />
          <line stroke="#ffffff" strokeOpacity="0.25" strokeWidth="1" x1="0" x2="14" y1="7" y2="7" />
        </pattern>

        <pattern
          height="16"
          id={geometricPatternId}
          patternUnits="userSpaceOnUse"
          width="16"
        >
          <path
            d="M 8 1 L 15 8 L 8 15 L 1 8 Z"
            fill="none"
            stroke="#ffffff"
            strokeOpacity="0.24"
            strokeWidth="0.9"
          />
        </pattern>

        <linearGradient id={sheenGradientId} x1="0%" x2="100%" y1="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.24" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.1" />
        </linearGradient>
      </defs>

      {/* Garis bantu vertikal halus & alas bayangan */}
      <line
        stroke={COCOA}
        strokeDasharray="2 6"
        strokeOpacity="0.14"
        strokeWidth="1"
        x1={CX}
        x2={CX}
        y1="16"
        y2="384"
      />
      <ellipse cx={CX} cy="382" fill={OUTLINE} fillOpacity="0.08" rx="74" ry="8" />

      {isMukena ? (
        <g>
          {/* Bawahan rok mukena bila dua bagian */}
          {!isMukenaOnePiece ? (
            <path
              d={`M ${CX - hemHalf + 12} ${Math.max(210, hemY - 30)}
                  L ${CX - hemHalf + 6} 366
                  Q ${CX} 375 ${CX + hemHalf - 6} 366
                  L ${CX + hemHalf - 12} ${Math.max(210, hemY - 30)} Z`}
              fill={colorHex}
              fillOpacity="0.88"
              stroke={OUTLINE}
              strokeOpacity="0.35"
              strokeWidth="1.2"
            />
          ) : null}

          {/* Lapisan belakang mukena */}
          <path
            d={`M ${CX - 34} 66
                Q ${CX - 38} 20 ${CX} 18
                Q ${CX + 38} 20 ${CX + 34} 66
                C ${CX + shoulderHalf + 24} 118 ${CX + hemHalf + 14} ${backHemY - 40} ${CX + hemHalf + 8} ${backHemY}
                Q ${CX} ${backHemY + 14} ${CX - hemHalf - 8} ${backHemY}
                C ${CX - hemHalf - 14} ${backHemY - 40} ${CX - shoulderHalf - 24} 118 ${CX - 34} 66 Z`}
            fill={colorHex}
            fillOpacity="0.72"
            stroke={OUTLINE}
            strokeOpacity="0.28"
            strokeWidth="1.2"
          />

          {/* Lapisan depan mukena */}
          <path
            d={activeBodyPath}
            fill={colorHex}
            stroke={OUTLINE}
            strokeOpacity="0.42"
            strokeWidth="1.4"
          />

          {(isBrokatFabric || isBrokatMotif) ? (
            <path d={activeBodyPath} fill={`url(#${brokatPatternId})`} />
          ) : null}
          {embroideryEnabled ? (
            <path d={activeBodyPath} fill={`url(#${floralPatternId})`} />
          ) : null}

          {isSheerSheenFabric ? (
            <path d={activeBodyPath} fill={`url(#${sheenGradientId})`} />
          ) : null}

          {/* Lipatan kain */}
          <path
            d={`M ${CX - 20} 104 Q ${CX - 28} ${(104 + hemY) / 2} ${CX - 32} ${hemY - 12}`}
            stroke={IVORY}
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <path
            d={`M ${CX + 20} 104 Q ${CX + 28} ${(104 + hemY) / 2} ${CX + 32} ${hemY - 12}`}
            stroke={IVORY}
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />

          {/* Bukaan wajah */}
          <ellipse
            cx={CX}
            cy={56}
            fill={MANNEQUIN_SKIN}
            rx={round(16 * p.neckScale)}
            ry={round(20 * p.neckScale)}
            stroke={OUTLINE}
            strokeOpacity="0.34"
            strokeWidth="1.2"
          />

          {laceEnabled ? (
            <g fill="none" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="1.2">
              <ellipse
                cx={CX}
                cy={56}
                rx={round(16 * p.neckScale + 3)}
                ry={round(20 * p.neckScale + 3)}
                strokeDasharray="2 3"
              />
              <path
                d={`M ${CX - hemHalf + 6} ${hemY} Q ${CX} ${hemY + 14} ${CX + hemHalf - 6} ${hemY}`}
                strokeDasharray="3 3"
              />
            </g>
          ) : null}
        </g>
      ) : (
        <g>
          {/* Kepala & leher mannequin */}
          <rect
            fill={MANNEQUIN_SKIN}
            height="18"
            rx="4"
            stroke={OUTLINE}
            strokeOpacity="0.24"
            strokeWidth="1.1"
            width={round(neckHalf * 2)}
            x={round(CX - neckHalf)}
            y="67"
          />
          <ellipse
            cx={CX}
            cy="48"
            fill={MANNEQUIN_SKIN}
            rx="16"
            ry="20"
            stroke={OUTLINE}
            strokeOpacity="0.25"
            strokeWidth="1.1"
          />

          {/* Siluet celana / bawahan netral bila kategori atasan/kemeja/blazer */}
          {isShirt || shortLength ? (
            <path
              d={`M ${CX - hipHalf + 4} ${hipY}
                  L ${CX - hipHalf + 12} 354
                  L ${CX - 6} 354
                  L ${CX} ${hipY + 34}
                  L ${CX + 6} 354
                  L ${CX + hipHalf - 12} 354
                  L ${CX + hipHalf - 4} ${hipY} Z`}
              fill={CREAM}
              stroke={COCOA}
              strokeDasharray="3 4"
              strokeOpacity="0.24"
              strokeWidth="1"
            />
          ) : null}

          {/* Lengan kiri & kanan */}
          <g stroke={OUTLINE} strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.36" strokeWidth={1.25}>
            <path
              d={
                isPuffSleeve
                  ? `M ${CX - shoulderHalf} ${shoulderY}
                     C ${CX - sleeveOuterX - 8} ${shoulderY - 6} ${CX - sleeveOuterX - 10} ${shoulderY + 34} ${CX - sleeveOuterX + 2} ${shoulderY + 46}
                     L ${CX - sleeveCuffHalfX} ${sleeveEndY}
                     L ${CX - shoulderHalf + 2} ${sleeveEndY}
                     Q ${CX - shoulderHalf - 2} ${shoulderY + 36} ${CX - shoulderHalf + 4} ${shoulderY + 14} Z`
                  : isBalloonSleeve
                    ? `M ${CX - shoulderHalf} ${shoulderY}
                       L ${CX - shoulderHalf - 14} ${shoulderY + 14}
                       Q ${CX - sleeveOuterX - 10} ${(shoulderY + sleeveEndY) / 2 + 12} ${CX - sleeveCuffHalfX} ${sleeveEndY - 8}
                       L ${CX - sleeveCuffHalfX + 2} ${sleeveEndY}
                       L ${CX - shoulderHalf + 3} ${sleeveEndY}
                       Q ${CX - shoulderHalf - 2} ${shoulderY + 36} ${CX - shoulderHalf + 4} ${shoulderY + 14} Z`
                    : `M ${CX - shoulderHalf} ${shoulderY}
                       L ${CX - sleeveOuterX} ${shoulderY + 12}
                       Q ${CX - sleeveOuterX - 4} ${(shoulderY + sleeveEndY) / 2} ${CX - sleeveCuffHalfX} ${sleeveEndY}
                       L ${CX - shoulderHalf + 2} ${sleeveEndY}
                       Q ${CX - shoulderHalf - 2} ${shoulderY + 38} ${CX - shoulderHalf + 4} ${shoulderY + 16} Z`
              }
              fill={colorHex}
            />
            <path
              d={
                isPuffSleeve
                  ? `M ${CX + shoulderHalf} ${shoulderY}
                     C ${CX + sleeveOuterX + 8} ${shoulderY - 6} ${CX + sleeveOuterX + 10} ${shoulderY + 34} ${CX + sleeveOuterX - 2} ${shoulderY + 46}
                     L ${CX + sleeveCuffHalfX} ${sleeveEndY}
                     L ${CX + shoulderHalf - 2} ${sleeveEndY}
                     Q ${CX + shoulderHalf + 2} ${shoulderY + 36} ${CX + shoulderHalf - 4} ${shoulderY + 14} Z`
                  : isBalloonSleeve
                    ? `M ${CX + shoulderHalf} ${shoulderY}
                       L ${CX + shoulderHalf + 14} ${shoulderY + 14}
                       Q ${CX + sleeveOuterX + 10} ${(shoulderY + sleeveEndY) / 2 + 12} ${CX + sleeveCuffHalfX} ${sleeveEndY - 8}
                       L ${CX + sleeveCuffHalfX - 2} ${sleeveEndY}
                       L ${CX + shoulderHalf - 3} ${sleeveEndY}
                       Q ${CX + shoulderHalf + 2} ${shoulderY + 36} ${CX + shoulderHalf - 4} ${shoulderY + 14} Z`
                    : `M ${CX + shoulderHalf} ${shoulderY}
                       L ${CX + sleeveOuterX} ${shoulderY + 12}
                       Q ${CX + sleeveOuterX + 4} ${(shoulderY + sleeveEndY) / 2} ${CX + sleeveCuffHalfX} ${sleeveEndY}
                       L ${CX + shoulderHalf - 2} ${sleeveEndY}
                       Q ${CX + shoulderHalf + 2} ${shoulderY + 38} ${CX + shoulderHalf - 4} ${shoulderY + 16} Z`
              }
              fill={colorHex}
            />
            {/* Manset / scallop lengan */}
            {isBalloonSleeve || isTailoredSleeve ? (
              <>
                <line stroke={OUTLINE} strokeOpacity="0.4" x1={CX - sleeveCuffHalfX} x2={CX - shoulderHalf + 2} y1={sleeveEndY - 7} y2={sleeveEndY - 7} />
                <line stroke={OUTLINE} strokeOpacity="0.4" x1={CX + sleeveCuffHalfX} x2={CX + shoulderHalf - 2} y1={sleeveEndY - 7} y2={sleeveEndY - 7} />
              </>
            ) : null}
            {isScallopSleeve || laceEnabled ? (
              <>
                <path
                  d={`M ${CX - sleeveCuffHalfX} ${sleeveEndY} Q ${CX - (sleeveCuffHalfX + shoulderHalf) / 2} ${sleeveEndY + 6} ${CX - shoulderHalf + 2} ${sleeveEndY}`}
                  stroke="#ffffff"
                  strokeOpacity="0.65"
                />
                <path
                  d={`M ${CX + sleeveCuffHalfX} ${sleeveEndY} Q ${CX + (sleeveCuffHalfX + shoulderHalf) / 2} ${sleeveEndY + 6} ${CX + shoulderHalf - 2} ${sleeveEndY}`}
                  stroke="#ffffff"
                  strokeOpacity="0.65"
                />
              </>
            ) : null}
          </g>

          {/* Badan busana utama */}
          <path
            d={activeBodyPath}
            fill={colorHex}
            stroke={OUTLINE}
            strokeOpacity="0.45"
            strokeWidth="1.45"
          />

          {/* Overlay motif kain / brokat / bordir / kilau satin */}
          {isBrokatFabric || isBrokatMotif ? (
            <path d={activeBodyPath} fill={`url(#${brokatPatternId})`} />
          ) : null}
          {isStripeMotif ? (
            <path d={activeBodyPath} fill={`url(#${stripePatternId})`} />
          ) : null}
          {isPlaidMotif ? (
            <path d={activeBodyPath} fill={`url(#${plaidPatternId})`} />
          ) : null}
          {isGeometricMotif ? (
            <path d={activeBodyPath} fill={`url(#${geometricPatternId})`} />
          ) : null}
          {embroideryEnabled ? (
            <path d={activeBodyPath} fill={`url(#${floralPatternId})`} />
          ) : null}
          {isSheerSheenFabric ? (
            <path d={activeBodyPath} fill={`url(#${sheenGradientId})`} />
          ) : null}

          {/* Lipatan kain halus */}
          <g stroke="#ffffff" strokeOpacity="0.2" strokeWidth="1.1">
            <path d={`M ${CX - waistHalf + 7} ${waistY + 12} Q ${CX - hipHalf * 0.55} ${hipY + 26} ${CX - hemHalf * 0.52} ${hemY - 12}`} />
            <path d={`M ${CX + waistHalf - 7} ${waistY + 12} Q ${CX + hipHalf * 0.55} ${hipY + 26} ${CX + hemHalf * 0.52} ${hemY - 12}`} />
          </g>

          {/* Kerah */}
          <g stroke={OUTLINE} strokeLinecap="round" strokeOpacity="0.52" strokeWidth="1.3">
            {specifications.collarStyle.includes("Shanghai") ? (
              <path d={`M ${CX - neckHalf - 1} ${shoulderY - 6} L ${CX - neckHalf - 1} ${shoulderY + 5} Q ${CX} ${shoulderY + 11} ${CX + neckHalf + 1} ${shoulderY + 5} L ${CX + neckHalf + 1} ${shoulderY - 6}`} />
            ) : specifications.collarStyle.includes("Kartini") ||
              specifications.collarStyle.includes("V-Neck") ? (
              <path d={`M ${CX - neckHalf - 1} ${shoulderY - 6} L ${CX} ${bustY - 8} L ${CX + neckHalf + 1} ${shoulderY - 6}`} />
            ) : specifications.collarStyle.includes("Bulat") ? (
              <path d={`M ${CX - neckHalf - 2} ${shoulderY - 6} Q ${CX} ${shoulderY + 16} ${CX + neckHalf + 2} ${shoulderY - 6}`} />
            ) : specifications.collarStyle.includes("Kemeja") ? (
              <>
                <path d={`M ${CX} ${shoulderY - 2} L ${CX - neckHalf - 3} ${shoulderY - 6} L ${CX - 6} ${shoulderY + 16} Z`} fill={colorHex} />
                <path d={`M ${CX} ${shoulderY - 2} L ${CX + neckHalf + 3} ${shoulderY - 6} L ${CX + 6} ${shoulderY + 16} Z`} fill={colorHex} />
              </>
            ) : specifications.collarStyle.includes("Lapel") ? (
              <>
                <path d={`M ${CX} ${shoulderY} L ${CX - neckHalf - 6} ${shoulderY - 6} L ${CX - 6} ${bustY + 10} Z`} fill={colorHex} fillOpacity="0.9" />
                <path d={`M ${CX} ${shoulderY} L ${CX + neckHalf + 6} ${shoulderY - 6} L ${CX + 6} ${bustY + 10} Z`} fill={colorHex} fillOpacity="0.9" />
                <path d={`M ${CX} ${bustY + 10} L ${CX} ${hemY - 8}`} strokeDasharray="3 4" />
              </>
            ) : (
              <path d={`M ${CX - neckHalf} ${shoulderY - 5} Q ${CX} ${shoulderY + 8} ${CX + neckHalf} ${shoulderY - 5}`} />
            )}
          </g>

          {/* Detail payet / bordir dada & pinggang */}
          {embroideryEnabled ? (
            <g fill={isPearlEmbroidery ? "#fffdf9" : "#ffffff"} fillOpacity={isPearlEmbroidery ? 0.72 : 0.45}>
              {[CX - 18, CX - 9, CX + 9, CX + 18].map((x) =>
                [shoulderY + 26, shoulderY + 42, shoulderY + 58].map((y) => (
                  <circle cx={x} cy={y} key={`${x}-${y}`} r={isPearlEmbroidery ? 2.1 : 1.5} />
                ))
              )}
            </g>
          ) : null}

          {/* Aksen pinggang kebaya */}
          {isKebaya ? (
            <path
              d={`M ${CX - waistHalf - 1} ${waistY + 4} Q ${CX} ${waistY + 12} ${CX + waistHalf + 1} ${waistY + 4}`}
              stroke={OUTLINE}
              strokeOpacity="0.34"
              strokeWidth="1.2"
            />
          ) : null}

          {/* Aksen blazer */}
          {isBlazer ? (
            <path
              d={`M ${CX} ${bustY + 10} L ${CX} ${hemY - 6}`}
              stroke={OUTLINE}
              strokeOpacity="0.4"
              strokeWidth="1.3"
            />
          ) : null}

          {/* Kancing */}
          {buttonsEnabled ? (
            <g
              fill={isPearlButtons ? "#fffcf7" : IVORY}
              stroke={OUTLINE}
              strokeOpacity="0.35"
              strokeWidth="0.7"
            >
              {[102, 122, 142, 162, 182].map((y) => (
                <circle cx={CX} cy={y} key={y} r={isPearlButtons ? 2.4 : 2} />
              ))}
            </g>
          ) : null}

          {/* Resleting */}
          {zipperEnabled ? (
            <path
              d={`M ${CX} ${shoulderY + 14} L ${CX} ${hemY - 14}`}
              stroke="#fbf7f2"
              strokeDasharray="2 4"
              strokeOpacity="0.58"
              strokeWidth="1.2"
            />
          ) : null}

          {/* Renda / Lace di ujung bawah busana */}
          {laceEnabled ? (
            <g fill="none" stroke="#ffffff" strokeOpacity="0.62" strokeWidth="1.2">
              <path d={`M ${CX - hemHalf + 4} ${hemY} Q ${CX} ${hemY + 12} ${CX + hemHalf - 4} ${hemY}`} />
              {Array.from({ length: 9 }).map((_, index) => {
                const x = CX - hemHalf + 8 + ((hemHalf * 2 - 16) / 8) * index;
                return <circle cx={x} cy={hemY + 4} key={index} r="2.4" />;
              })}
            </g>
          ) : null}
        </g>
      )}

      {/* Garis indikator ukuran interaktif (khusus Tahap 3) */}
      {showMeasurementOverlay ? (
        <g>{activeOverlayFields.map((field) => renderMeasurementIndicator(field))}</g>
      ) : null}
    </svg>
  );
}

export function SleeveIllustrationIcon({
  variant = "long",
  className = "h-8 w-8 shrink-0",
}: {
  variant?: string;
  className?: string;
}) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 36 36">
      <rect fill="#fbf7f2" height="34" rx="8" stroke="#704f46" strokeOpacity="0.22" width="34" x="1" y="1" />
      {variant === "short" ? (
        <path
          d="M 11 9 L 25 9 L 29 16 L 24 18 L 23 14 L 23 27 L 13 27 L 13 14 L 12 18 L 7 16 Z"
          fill="#d9bdb2"
          stroke="#3b2b25"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
      ) : variant === "three-quarter" ? (
        <path
          d="M 11 9 L 25 9 L 29 22 L 25 23 L 23 14 L 23 27 L 13 27 L 13 14 L 11 23 L 7 22 Z"
          fill="#d9bdb2"
          stroke="#3b2b25"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
      ) : variant === "puff" ? (
        <path
          d="M 12 9 L 24 9 C 29 7 31 14 27 17 L 26 27 L 23 27 L 23 15 L 23 27 L 13 27 L 13 15 L 13 27 L 10 27 L 9 17 C 5 14 7 7 12 9 Z"
          fill="#d9bdb2"
          stroke="#3b2b25"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
      ) : variant === "balloon" ? (
        <path
          d="M 12 9 L 24 9 L 28 15 Q 30 23 25 25 L 25 28 L 22 28 L 22 15 L 22 27 L 14 27 L 14 15 L 14 28 L 11 28 L 11 25 Q 6 23 8 15 Z"
          fill="#d9bdb2"
          stroke="#3b2b25"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
      ) : variant === "scallop" ? (
        <path
          d="M 11 9 L 25 9 L 29 26 Q 26 29 23 26 L 23 27 L 13 27 L 13 26 Q 10 29 7 26 Z"
          fill="#d9bdb2"
          stroke="#3b2b25"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
      ) : variant === "mukena-onepiece" ? (
        <path
          d="M 18 6 C 24 6 28 13 29 29 Q 18 32 7 29 C 8 13 12 6 18 6 Z"
          fill="#f3e9de"
          stroke="#3b2b25"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
      ) : variant === "mukena-twopiece" ? (
        <g>
          <path d="M 11 21 L 25 21 L 27 30 L 9 30 Z" fill="#eaded3" stroke="#3b2b25" strokeOpacity="0.45" strokeWidth="1.1" />
          <path d="M 18 6 C 23 6 27 12 28 22 Q 18 25 8 22 C 9 12 13 6 18 6 Z" fill="#f3e9de" stroke="#3b2b25" strokeOpacity="0.55" strokeWidth="1.2" />
        </g>
      ) : (
        <path
          d="M 11 9 L 25 9 L 29 27 L 24 27 L 23 15 L 23 27 L 13 27 L 13 15 L 12 27 L 7 27 Z"
          fill="#d9bdb2"
          stroke="#3b2b25"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
      )}
    </svg>
  );
}

type QuickChipId =
  | "category"
  | "color"
  | "fabric"
  | "motif"
  | "sleeve"
  | "collar"
  | "length";

type OrderMannequinPreviewProps = {
  stageBadge: string;
  title: string;
  subtitle?: string;
  categoryId: GarmentCategoryId | "";
  designSource?: DesignSourceType;
  selectedCelmiraDesign?: CelmiraDesignReference;
  uploadedPreviewAttachment?: ReferenceAttachment;
  specifications: GarmentSpecifications;
  measurements?: CustomerMeasurements;
  proportionMode?: "spec" | "measurement";
  showMeasurementOverlay?: boolean;
  hideDetailSummary?: boolean;
  activeMeasurementKey?: string | null;
  onSelectMeasurementField?: (fieldKey: string) => void;
  onUpdateMeasurementQuick?: (field: MeasurementTemplateField, value: string) => void;
  onSelectCategoryQuick?: (categoryId: GarmentCategoryId) => void;
  onUpdateSpecificationsQuick?: (patch: Partial<GarmentSpecifications>) => void;
  onChipFeatureFocus?: (specKey: string) => void;
  measurementFieldsOverride?: MeasurementTemplateField[];
  className?: string;
};

export function OrderMannequinPreview({
  stageBadge,
  title,
  subtitle,
  categoryId,
  designSource,
  selectedCelmiraDesign,
  uploadedPreviewAttachment,
  specifications,
  measurements,
  proportionMode = "spec",
  showMeasurementOverlay = false,
  hideDetailSummary = false,
  activeMeasurementKey = null,
  onSelectMeasurementField,
  onUpdateMeasurementQuick,
  onSelectCategoryQuick,
  onUpdateSpecificationsQuick,
  onChipFeatureFocus,
  measurementFieldsOverride,
  className = "order-1 lg:order-2 lg:sticky lg:top-24 lg:self-start",
}: OrderMannequinPreviewProps) {
  const [activeQuickChip, setActiveQuickChip] = useState<QuickChipId | null>(null);
  const [isQuickScaleOpen, setIsQuickScaleOpen] = useState(false);

  const category = getCategoryById(categoryId);
  const categoryConfig = getCategorySpecificationConfig(categoryId);
  const { details } = categoryConfig;
  const measurementFields = measurementFieldsOverride ?? categoryConfig.measurementFields;
  const activeMeasurementField =
    measurementFields.find((field) => field.key === activeMeasurementKey) ??
    measurementFields[0];
  const { getFieldPillCoords } = computeMannequinGeometry({
    categoryId,
    specifications,
    measurements,
    proportionMode,
  });
  const activePillCoords = activeMeasurementField
    ? getFieldPillCoords(activeMeasurementField)
    : null;
  const placePopoverAbove = Boolean(activePillCoords && activePillCoords.y > 268);
  const popoverHorizontalStyle: React.CSSProperties = !activePillCoords
    ? { left: "50%", transform: "translateX(-50%)" }
    : activePillCoords.x <= 95
      ? { left: "0.25rem" }
      : activePillCoords.x >= 205
        ? { right: "0.25rem" }
        : { left: "50%", transform: "translateX(-50%)" };
  const popoverVerticalStyle: React.CSSProperties = !activePillCoords
    ? {}
    : placePopoverAbove
      ? {
          bottom: `calc(${round(100 - ((activePillCoords.y - 10) / 400) * 100)}% + 5px)`,
        }
      : {
          top: `calc(${round(((activePillCoords.y + 10) / 400) * 100)}% + 5px)`,
        };

  const referenceThumbUrl =
    designSource === "custom-upload"
      ? uploadedPreviewAttachment?.url ?? uploadedPreviewAttachment?.previewDataUrl
      : designSource === "celmira"
        ? selectedCelmiraDesign?.imageSrc
        : uploadedPreviewAttachment?.url ??
          uploadedPreviewAttachment?.previewDataUrl ??
          selectedCelmiraDesign?.imageSrc;

  const canEditCategory = Boolean(onSelectCategoryQuick);
  const canEditSpecs = Boolean(onUpdateSpecificationsQuick);
  const canEditMeasurements = Boolean(onUpdateMeasurementQuick);

  function toggleChip(chipId: QuickChipId) {
    setIsQuickScaleOpen(false);
    setActiveQuickChip((prev) => (prev === chipId ? null : chipId));
    if (chipId !== "category") {
      onChipFeatureFocus?.(chipId);
    }
  }

  function handleSelectMeasurementFromSvg(fieldKey: string) {
    setActiveQuickChip(null);
    setIsQuickScaleOpen(true);
    onSelectMeasurementField?.(fieldKey);
  }

  function toggleMeasurementChip(fieldKey: string) {
    setActiveQuickChip(null);
    if (isQuickScaleOpen && activeMeasurementField?.key === fieldKey) {
      setIsQuickScaleOpen(false);
      return;
    }
    setIsQuickScaleOpen(true);
    onSelectMeasurementField?.(fieldKey);
  }

  const measurementValues = measurements?.values ?? {
    bust: "",
    waist: "",
    hip: "",
    shoulderWidth: "",
    sleeveLength: "",
    garmentLength: "",
    neckCircumference: "",
  };
  const measurementExtraValues = measurements?.extraValues ?? {};

  const effectiveQuickChip =
    activeQuickChip === "collar" && !details.supportsCollar ? null : activeQuickChip;

  const detailChips: Array<{
    id: QuickChipId;
    label: string;
    colorDot?: string;
    enabled: boolean;
  }> = [
    {
      id: "category",
      label: category?.name ?? "Kategori",
      enabled: canEditCategory,
    },
    {
      id: "color",
      label: specifications.colorName,
      colorDot: specifications.colorHex || "#d9bdb2",
      enabled: canEditSpecs,
    },
    {
      id: "sleeve",
      label: specifications.sleeveStyle,
      enabled: canEditSpecs,
    },
    ...(details.supportsCollar
      ? [
          {
            id: "collar" as const,
            label: specifications.collarStyle,
            enabled: canEditSpecs,
          },
        ]
      : []),
    {
      id: "fabric",
      label: specifications.fabric,
      enabled: canEditSpecs,
    },
    {
      id: "motif",
      label: specifications.motif || details.motifs[0]?.label || "Polos",
      enabled: canEditSpecs,
    },
    {
      id: "length",
      label: specifications.lengthOption,
      enabled: canEditSpecs,
    },
  ];

  return (
    <aside className={className}>
      <div className="rounded-[1.75rem] border border-cocoa/15 bg-cream/70 p-4 sm:p-6 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
        <div className="flex items-start justify-between gap-3 border-b border-cocoa/12 pb-3.5">
          <div className="min-w-0">
            <p className="text-[0.625rem] font-semibold uppercase tracking-[0.2em] text-cocoa">
              {stageBadge}
            </p>
            <h2 className="mt-1 font-[family-name:var(--font-display)] text-xl leading-snug text-espresso">
              {title}
            </h2>
            {subtitle ? <p className="mt-0.5 text-xs text-muted">{subtitle}</p> : null}
          </div>
          {!hideDetailSummary ? (
            <button
              aria-label={`Ubah warna ${specifications.colorName}`}
              className="mt-1 h-7 w-7 shrink-0 cursor-pointer rounded-full border border-cocoa/25 shadow-xs transition-transform hover:scale-105"
              onClick={() => canEditSpecs && toggleChip("color")}
              style={{ backgroundColor: specifications.colorHex || "#d9bdb2" }}
              title={`Klik untuk ubah warna (${specifications.colorName})`}
              type="button"
            />
          ) : null}
        </div>

        {/* Kanvas Manekin Interaktif + Popover Skala Tepat di Bawah Chip */}
        <div className="relative mx-auto mt-4 aspect-[3/4] w-full max-w-[24rem] rounded-2xl border border-cocoa/12 bg-ivory p-2.5 sm:p-3 lg:max-w-none lg:p-2.5">
          <div className="relative h-full w-full">
            <GarmentMannequinSvg
              activeMeasurementKey={activeMeasurementKey}
              categoryId={categoryId}
              fieldsOverride={measurementFieldsOverride}
              measurements={measurements}
              onSelectMeasurementField={
                showMeasurementOverlay
                  ? handleSelectMeasurementFromSvg
                  : onSelectMeasurementField
              }
              proportionMode={proportionMode}
              showMeasurementOverlay={showMeasurementOverlay}
              specifications={specifications}
            />

            {showMeasurementOverlay &&
            isQuickScaleOpen &&
            activeMeasurementField &&
            canEditMeasurements &&
            onUpdateMeasurementQuick ? (() => {
              const rawVal = getTemplateFieldValue(
                { values: measurementValues, extraValues: measurementExtraValues },
                activeMeasurementField
              ).trim();
              const numericVal = parseMeasurementNumeric(
                rawVal,
                activeMeasurementField.defaultValue
              );
              return (
                <div
                  className="absolute z-20 w-[13.5rem] rounded-2xl border border-espresso/30 bg-ivory/95 p-2.5 shadow-lg backdrop-blur-xs sm:w-[14.25rem]"
                  data-testid={`quick-scale-panel-${activeMeasurementField.key}`}
                  style={{ ...popoverHorizontalStyle, ...popoverVerticalStyle }}
                >
                  <div className="mb-2 flex items-center justify-between gap-2 border-b border-cocoa/12 pb-1.5">
                    <p className="truncate text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-cocoa">
                      {activeMeasurementField.label}
                    </p>
                    <button
                      aria-label="Tutup skala pengukuran"
                      className="cursor-pointer text-[0.625rem] font-medium text-muted hover:text-espresso"
                      onClick={() => setIsQuickScaleOpen(false)}
                      type="button"
                    >
                      Tutup
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      aria-label={`Kurangi ${activeMeasurementField.label}`}
                      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-cocoa/25 bg-cream/60 text-espresso transition-colors hover:border-espresso hover:bg-cream"
                      onClick={() =>
                        onUpdateMeasurementQuick(
                          activeMeasurementField,
                          stepMeasurementValue(rawVal, -1, activeMeasurementField)
                        )
                      }
                      type="button"
                    >
                      <MinusIcon className="h-3 w-3" />
                    </button>

                    <div className="flex flex-1 items-center gap-1 rounded-full border border-cocoa/22 bg-cream/45 px-2.5 py-0.5 focus-within:border-espresso">
                      <input
                        aria-label={`${activeMeasurementField.label} (cm)`}
                        className="w-full bg-transparent text-center text-xs font-semibold tabular-nums text-espresso focus:outline-none"
                        id={`quick-measure-${activeMeasurementField.key}`}
                        max={activeMeasurementField.max}
                        min={activeMeasurementField.min}
                        onChange={(event) =>
                          onUpdateMeasurementQuick(
                            activeMeasurementField,
                            event.target.value
                          )
                        }
                        placeholder={String(activeMeasurementField.defaultValue)}
                        step={activeMeasurementField.step}
                        type="number"
                        value={rawVal}
                      />
                      <span className="text-[0.6875rem] font-medium text-muted">cm</span>
                    </div>

                    <button
                      aria-label={`Tambah ${activeMeasurementField.label}`}
                      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-cocoa/25 bg-cream/60 text-espresso transition-colors hover:border-espresso hover:bg-cream"
                      onClick={() =>
                        onUpdateMeasurementQuick(
                          activeMeasurementField,
                          stepMeasurementValue(rawVal, 1, activeMeasurementField)
                        )
                      }
                      type="button"
                    >
                      <PlusIcon className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="mt-2">
                    <input
                      aria-label={`Skala slider ${activeMeasurementField.label}`}
                      className="h-1.5 w-full cursor-pointer accent-espresso"
                      max={activeMeasurementField.max}
                      min={activeMeasurementField.min}
                      onChange={(event) =>
                        onUpdateMeasurementQuick(
                          activeMeasurementField,
                          event.target.value
                        )
                      }
                      step={activeMeasurementField.step}
                      type="range"
                      value={Math.min(
                        activeMeasurementField.max,
                        Math.max(activeMeasurementField.min, numericVal)
                      )}
                    />
                    <div className="mt-0.5 flex items-center justify-between text-[0.5625rem] tabular-nums text-muted">
                      <span>{activeMeasurementField.min} cm</span>
                      <span>Std {activeMeasurementField.defaultValue} cm</span>
                      <span>{activeMeasurementField.max} cm</span>
                    </div>
                  </div>
                </div>
              );
            })() : null}
          </div>
        </div>

        {/* Chip Pintasan Bagian Ukuran (Tahap 3) */}
        {showMeasurementOverlay && measurementFields.length > 0 ? (
          <div className="mt-4">
            <p className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-cocoa">
              Klik Titik di Manekin untuk Skala Langsung
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {measurementFields.map((field) => {
                const rawVal = getTemplateFieldValue(
                  { values: measurementValues, extraValues: measurementExtraValues },
                  field
                ).trim();
                const isOpen =
                  isQuickScaleOpen && activeMeasurementField?.key === field.key;
                return (
                  <button
                    aria-expanded={isOpen}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[0.6875rem] transition-all ${
                      isOpen
                        ? "border-espresso bg-espresso font-medium text-ivory shadow-xs"
                        : activeMeasurementKey === field.key
                          ? "border-espresso/60 bg-blush/55 font-medium text-espresso"
                          : "border-cocoa/22 bg-ivory font-medium text-espresso hover:border-espresso/60 hover:bg-cream"
                    }`}
                    key={field.key}
                    onClick={() => toggleMeasurementChip(field.key)}
                    type="button"
                  >
                    <span>{field.shortLabel}:</span>
                    <span className="tabular-nums opacity-90">
                      {rawVal ? `${rawVal} cm` : "— cm"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Chip Interaktif: Klik untuk menampilkan & mengubah fiturnya langsung */}
        {!hideDetailSummary ? (
          <div className="mt-4">
            <div className="flex flex-wrap gap-1.5">
              {detailChips.map((chip) => {
                const isOpen = effectiveQuickChip === chip.id;
                return (
                  <button
                    aria-expanded={isOpen}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[0.6875rem] transition-all ${
                      isOpen
                        ? "border-espresso bg-espresso font-medium text-ivory shadow-xs"
                        : "border-cocoa/22 bg-ivory font-medium text-espresso hover:border-espresso/60 hover:bg-cream"
                    }`}
                    disabled={!chip.enabled}
                    key={chip.id}
                    onClick={() => toggleChip(chip.id)}
                    type="button"
                  >
                    {chip.colorDot ? (
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full border border-cocoa/25"
                        style={{ backgroundColor: chip.colorDot }}
                      />
                    ) : null}
                    <span>{chip.label}</span>
                    <span aria-hidden="true" className="text-[0.625rem] opacity-75">
                      {isOpen ? "▴" : "▾"}
                    </span>
                  </button>
                );
              })}
            </div>

            {effectiveQuickChip ? (
              <div className="mt-3 rounded-2xl border border-espresso/20 bg-ivory p-3.5 shadow-xs">
                <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-cocoa/10 pb-2">
                  <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
                    {effectiveQuickChip === "category"
                      ? "Ganti Kategori Busana"
                      : effectiveQuickChip === "color"
                        ? "Pilih Warna Utama"
                        : effectiveQuickChip === "fabric"
                          ? "Pilih Kain / Material"
                          : effectiveQuickChip === "motif"
                            ? "Pilih Motif Busana"
                            : effectiveQuickChip === "sleeve"
                              ? `Pilih ${details.sleeveSectionLabel}`
                              : effectiveQuickChip === "collar"
                                ? "Pilih Model Kerah"
                                : "Pilih Panjang Busana"}
                  </p>
                  <button
                    className="cursor-pointer text-[0.6875rem] font-medium text-muted hover:text-espresso"
                    onClick={() => setActiveQuickChip(null)}
                    type="button"
                  >
                    Tutup
                  </button>
                </div>

                {effectiveQuickChip === "category" && onSelectCategoryQuick ? (
                  <div className="grid grid-cols-2 gap-1.5">
                    {garmentCategories.map((cat) => {
                      const active = categoryId === cat.id;
                      return (
                        <button
                          aria-pressed={active}
                          className={`flex cursor-pointer items-center justify-between gap-1.5 rounded-xl border px-2.5 py-2 text-left text-xs transition-colors ${
                            active
                              ? "border-espresso bg-espresso text-ivory"
                              : "border-cocoa/15 bg-cream/40 text-espresso hover:border-cocoa/45"
                          }`}
                          key={cat.id}
                          onClick={() => onSelectCategoryQuick(cat.id)}
                          type="button"
                        >
                          <span className="truncate font-medium">{cat.name}</span>
                          {active ? <CheckIcon className="h-3 w-3 shrink-0" /> : null}
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                {effectiveQuickChip === "color" && onUpdateSpecificationsQuick ? (
                  <div className="flex flex-col gap-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {colorPaletteOptions.map((swatch) => {
                        const active =
                          specifications.colorName.toLowerCase() === swatch.name.toLowerCase();
                        return (
                          <button
                            aria-pressed={active}
                            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.6875rem] transition-all ${
                              active
                                ? "border-espresso bg-espresso text-ivory"
                                : "border-cocoa/20 bg-cream/35 text-espresso hover:border-cocoa/50"
                            }`}
                            key={swatch.name}
                            onClick={() =>
                              onUpdateSpecificationsQuick({
                                colorName: swatch.name,
                                colorHex: swatch.hex,
                              })
                            }
                            type="button"
                          >
                            <span
                              className="h-3 w-3 rounded-full border border-cocoa/25"
                              style={{ backgroundColor: swatch.hex }}
                            />
                            {swatch.name}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        aria-label="Warna kustom"
                        className="h-8 flex-1 rounded-lg border border-cocoa/20 bg-ivory px-2.5 text-xs text-espresso focus:border-espresso focus:outline-none"
                        onChange={(e) =>
                          onUpdateSpecificationsQuick({ colorName: e.target.value })
                        }
                        placeholder="Nama warna lain"
                        type="text"
                        value={specifications.colorName}
                      />
                      <input
                        aria-label="Pilih warna swatch"
                        className="h-8 w-10 cursor-pointer rounded border border-cocoa/20 bg-transparent p-0.5"
                        onChange={(e) =>
                          onUpdateSpecificationsQuick({ colorHex: e.target.value })
                        }
                        type="color"
                        value={specifications.colorHex || "#d9bdb2"}
                      />
                    </div>
                  </div>
                ) : null}

                {effectiveQuickChip === "fabric" && onUpdateSpecificationsQuick ? (
                  <div className="flex flex-col gap-1.5">
                    {details.fabrics.map((opt) => {
                      const active = specifications.fabric === opt.value;
                      return (
                        <button
                          aria-pressed={active}
                          className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                            active
                              ? "border-espresso bg-espresso text-ivory"
                              : "border-cocoa/15 bg-cream/35 text-espresso hover:border-cocoa/45"
                          }`}
                          key={opt.value}
                          onClick={() => onUpdateSpecificationsQuick({ fabric: opt.value })}
                          type="button"
                        >
                          <span className="font-medium">{opt.label}</span>
                          {active ? <CheckIcon className="h-3 w-3 shrink-0" /> : null}
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                {effectiveQuickChip === "motif" && onUpdateSpecificationsQuick ? (
                  <div className="grid grid-cols-2 gap-1.5">
                    {details.motifs.map((opt) => {
                      const active = (specifications.motif ?? "") === opt.value;
                      return (
                        <button
                          aria-pressed={active}
                          className={`flex cursor-pointer items-center justify-between gap-1.5 rounded-xl border px-2.5 py-2 text-left text-xs transition-colors ${
                            active
                              ? "border-espresso bg-espresso text-ivory"
                              : "border-cocoa/15 bg-cream/35 text-espresso hover:border-cocoa/45"
                          }`}
                          key={opt.value}
                          onClick={() => onUpdateSpecificationsQuick({ motif: opt.value })}
                          type="button"
                        >
                          <span className="truncate font-medium">{opt.label}</span>
                          {active ? <CheckIcon className="h-3 w-3 shrink-0" /> : null}
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                {effectiveQuickChip === "sleeve" && onUpdateSpecificationsQuick ? (
                  <div className="flex flex-col gap-1.5">
                    {details.sleeves.map((opt) => {
                      const active = specifications.sleeveStyle === opt.value;
                      return (
                        <button
                          aria-pressed={active}
                          className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-2 text-left text-xs transition-colors ${
                            active
                              ? "border-espresso bg-espresso text-ivory"
                              : "border-cocoa/15 bg-cream/35 text-espresso hover:border-cocoa/45"
                          }`}
                          key={opt.value}
                          onClick={() => onUpdateSpecificationsQuick({ sleeveStyle: opt.value })}
                          type="button"
                        >
                          <SleeveIllustrationIcon className="h-7 w-7 shrink-0" variant={opt.visualKey} />
                          <span className="min-w-0 flex-1 font-medium">{opt.label}</span>
                          {active ? <CheckIcon className="h-3 w-3 shrink-0" /> : null}
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                {effectiveQuickChip === "collar" &&
                details.supportsCollar &&
                onUpdateSpecificationsQuick ? (
                  <div className="flex flex-col gap-1.5">
                    {details.collars.map((opt) => {
                      const active = specifications.collarStyle === opt.value;
                      return (
                        <button
                          aria-pressed={active}
                          className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                            active
                              ? "border-espresso bg-espresso text-ivory"
                              : "border-cocoa/15 bg-cream/35 text-espresso hover:border-cocoa/45"
                          }`}
                          key={opt.value}
                          onClick={() => onUpdateSpecificationsQuick({ collarStyle: opt.value })}
                          type="button"
                        >
                          <span className="font-medium">{opt.label}</span>
                          {active ? <CheckIcon className="h-3 w-3 shrink-0" /> : null}
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                {effectiveQuickChip === "length" && onUpdateSpecificationsQuick ? (
                  <div className="flex flex-col gap-1.5">
                    {details.lengths.map((opt) => {
                      const active = specifications.lengthOption === opt.value;
                      return (
                        <button
                          aria-pressed={active}
                          className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                            active
                              ? "border-espresso bg-espresso text-ivory"
                              : "border-cocoa/15 bg-cream/35 text-espresso hover:border-cocoa/45"
                          }`}
                          key={opt.value}
                          onClick={() => onUpdateSpecificationsQuick({ lengthOption: opt.value })}
                          type="button"
                        >
                          <span className="font-medium">{opt.label}</span>
                          {active ? <CheckIcon className="h-3 w-3 shrink-0" /> : null}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : (
          <div className="mt-4">
            <div className="flex flex-wrap gap-1.5">
              <button
                aria-expanded={effectiveQuickChip === "category"}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[0.6875rem] font-medium transition-all ${
                  effectiveQuickChip === "category"
                    ? "border-espresso bg-espresso text-ivory"
                    : "border-cocoa/22 bg-ivory text-espresso hover:border-espresso/60 hover:bg-cream"
                }`}
                disabled={!canEditCategory}
                onClick={() => toggleChip("category")}
                type="button"
              >
                <span>Kategori: {category?.name ?? "-"}</span>
                <span aria-hidden="true" className="text-[0.625rem] opacity-75">
                  {effectiveQuickChip === "category" ? "▴" : "▾"}
                </span>
              </button>
            </div>

            {effectiveQuickChip === "category" && onSelectCategoryQuick ? (
              <div className="mt-3 rounded-2xl border border-espresso/20 bg-ivory p-3.5 shadow-xs">
                <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-cocoa/10 pb-2">
                  <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
                    Pilih Kategori Busana
                  </p>
                  <button
                    className="cursor-pointer text-[0.6875rem] font-medium text-muted hover:text-espresso"
                    onClick={() => setActiveQuickChip(null)}
                    type="button"
                  >
                    Tutup
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {garmentCategories.map((cat) => {
                    const active = categoryId === cat.id;
                    return (
                      <button
                        aria-pressed={active}
                        className={`flex cursor-pointer items-center justify-between gap-1.5 rounded-xl border px-2.5 py-2 text-left text-xs transition-colors ${
                          active
                            ? "border-espresso bg-espresso text-ivory"
                            : "border-cocoa/15 bg-cream/40 text-espresso hover:border-cocoa/45"
                        }`}
                        key={cat.id}
                        onClick={() => onSelectCategoryQuick(cat.id)}
                        type="button"
                      >
                        <span className="truncate font-medium">{cat.name}</span>
                        {active ? <CheckIcon className="h-3 w-3 shrink-0" /> : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        )}

        {/* Thumbnail referensi desain / unggahan pelanggan jika tersedia */}
        {referenceThumbUrl ? (
          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-cocoa/15 bg-ivory p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              alt={
                designSource === "custom-upload"
                  ? uploadedPreviewAttachment?.name ?? "Desain unggahan pelanggan"
                  : selectedCelmiraDesign?.title ?? "Referensi desain"
              }
              className="h-14 w-14 shrink-0 rounded-xl border border-cocoa/12 object-cover object-top"
              src={referenceThumbUrl}
            />
            <div className="min-w-0">
              <p className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-cocoa">
                {designSource === "custom-upload" ? "Referensi Unggahan Anda" : "Acuan Foto Celmira"}
              </p>
              <p className="truncate text-xs font-medium text-espresso">
                {designSource === "custom-upload"
                  ? uploadedPreviewAttachment?.name
                  : selectedCelmiraDesign?.title}
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
