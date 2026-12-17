"use client";

import { useEffect, useId, useRef, useState } from "react";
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

function describeHexColorName(hex: string): string {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return `Warna (${hex.toUpperCase()})`;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  let name = "Netral";
  if (d < 0.08) {
    name = l < 0.2 ? "Hitam" : l > 0.85 ? "Putih" : l > 0.55 ? "Abu Muda" : "Abu-abu";
  } else {
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h = 0;
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
    if (s < 0.22 && l > 0.65) name = "Krem";
    else if (h < 15 || h >= 345) name = l < 0.35 ? "Merah Tua" : l > 0.7 ? "Merah Muda" : "Merah";
    else if (h < 40) name = l < 0.4 ? "Cokelat" : l > 0.75 ? "Peach" : "Oranye";
    else if (h < 68) name = l > 0.75 ? "Krem" : "Kuning";
    else if (h < 155) name = l < 0.35 ? "Hijau Tua" : l > 0.7 ? "Hijau Muda" : "Hijau";
    else if (h < 200) name = "Tosca";
    else if (h < 255) name = l < 0.32 ? "Biru Tua" : l > 0.7 ? "Biru Muda" : "Biru";
    else if (h < 305) name = l < 0.35 ? "Ungu Tua" : "Ungu";
    else name = "Pink";
  }
  return `${name} (${hex.toUpperCase()})`;
}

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
  const isWisuda = effectiveCategory === "busana-wisuda";
  const isPernikahan = effectiveCategory === "busana-pernikahan";
  const isFlowy =
    effectiveCategory === "gamis" || effectiveCategory === "busana-pernikahan";
  const isKebaya =
    effectiveCategory === "kebaya" ||
    effectiveCategory === "busana-wisuda" ||
    effectiveCategory === "busana-pernikahan";

  const isShort = specifications.lengthOption.includes("Pinggul") ||
    specifications.lengthOption.includes("Tunik") ||
    specifications.lengthOption.includes("Reguler");
  const isKebayaBase = effectiveCategory === "kebaya";
  const shortLength = isShort || (isKebayaBase && !specifications.lengthOption.includes("Maxi"));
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
  const specHemY = isBlazer
    ? 246
    : isShirt
      ? 236
      : shortLength
        ? 248
        : midLength
          ? 302
          : 352;
  const measurementHemY = isMukena
    ? round(166 + p.lengthRatio * 140)
    : isShirt
      ? round(212 + p.lengthRatio * 74)
      : isKebaya
        ? round(218 + p.lengthRatio * 68)
        : round(256 + p.lengthRatio * 108);

  const hemY =
    proportionMode === "measurement" && hasNumericLength
      ? measurementHemY
      : specHemY;
  const backHemY = round(182 + p.backDropRatio * 145);

  const hemHalf = isMukena
    ? round(54 + p.shoulderScale * 20)
    : isPernikahan
      ? round(Math.max(hipHalf + 28, 72 * p.hipScale + 14))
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
    isWisuda,
    isPernikahan,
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
    isWisuda,
    isPernikahan,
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
    : "#ffffff";

  // Kain, motif (polos/garis/kotak/geometris/floral/brokat), lace, bordir, kancing, resleting
  const isBrokatFabric = specifications.fabric.includes("Brokat");
  const isLaceFabric =
    specifications.fabric.includes("Lace") && !specifications.fabric.includes("Brokat");
  const isSheerSheenFabric =
    specifications.fabric.includes("Satin") ||
    specifications.fabric.includes("Ceruti") ||
    specifications.fabric.includes("Silk");
  const motifText = (specifications.motif ?? "").toLowerCase();
  const isStripeMotif = motifText.includes("garis") || motifText.includes("stripe");
  const isPlaidMotif = motifText.includes("kotak") || motifText.includes("plaid");
  const isGeometricMotif = motifText.includes("geometris") || motifText.includes("dobby");
  const isFloralMotif = motifText.includes("floral");
  const isBrokatMotif = motifText.includes("brokat");
  const isBordirMotif = motifText.includes("bordir") && !motifText.includes("brokat");
  const isMukenaOnePiece = specifications.sleeveStyle.toLowerCase().includes("terusan");

  const laceEnabled = hasDetail(specifications.laceDetail) || isBrokatFabric;
  const embroideryEnabled =
    hasDetail(specifications.embroideryDetail) || isBordirMotif;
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
    C ${CX - bustHalf + 2} ${bustY + 18} ${CX - waistHalf - 1} ${waistY - 12} ${CX - waistHalf} ${waistY}
    L ${CX - hemHalf} ${hemY - 4}
    Q ${CX} ${hemY + 10} ${CX + hemHalf} ${hemY - 4}
    L ${CX + waistHalf} ${waistY}
    C ${CX + waistHalf + 1} ${waistY - 12} ${CX + bustHalf - 2} ${bustY + 18} ${CX + bustHalf} ${bustY}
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
  const multiColorGradientId = `multicolor-${uid}`;
  const activeOverlayFields = fieldsOverride ?? template.fields;
  const activeColors =
    specifications.selectedColors && specifications.selectedColors.length > 0
      ? specifications.selectedColors
      : [{ name: specifications.colorName, hex: colorHex }];
  const garmentFill =
    activeColors.length > 1 ? `url(#${multiColorGradientId})` : colorHex;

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
      style={{ filter: "drop-shadow(0 6px 12px rgba(59, 43, 37, 0.12))" }}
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
          <circle cx="11" cy="11" fill={COCOA} fillOpacity="0.5" r="1.6" />
          <circle cx="11" cy="6.5" fill={OUTLINE} fillOpacity="0.28" r="1.4" />
          <circle cx="15.5" cy="11" fill={OUTLINE} fillOpacity="0.28" r="1.4" />
          <circle cx="11" cy="15.5" fill={OUTLINE} fillOpacity="0.28" r="1.4" />
          <circle cx="6.5" cy="11" fill={OUTLINE} fillOpacity="0.28" r="1.4" />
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
        {activeColors.length > 1 ? (
          <linearGradient id={multiColorGradientId} x1="0" x2="0" y1="0" y2="1">
            {activeColors.map((col, idx) => (
              <stop
                key={`${col.name}-${idx}`}
                offset={`${Math.round((idx / (activeColors.length - 1)) * 100)}%`}
                stopColor={/^#[0-9a-f]{3,8}$/i.test(col.hex) ? col.hex : colorHex}
              />
            ))}
          </linearGradient>
        ) : null}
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
              fill={garmentFill}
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
            fill={garmentFill}
            fillOpacity="0.72"
            stroke={OUTLINE}
            strokeOpacity="0.28"
            strokeWidth="1.2"
          />

          {/* Lapisan depan mukena */}
          <path
            d={activeBodyPath}
            fill={garmentFill}
            stroke={OUTLINE}
            strokeOpacity="0.42"
            strokeWidth="1.4"
          />

          {(isBrokatFabric || isBrokatMotif) ? (
            <path d={activeBodyPath} fill={`url(#${brokatPatternId})`} />
          ) : null}
          {isFloralMotif ? (
            <path d={activeBodyPath} fill={`url(#${floralPatternId})`} />
          ) : null}
          {embroideryEnabled ? (() => {
            const embText = specifications.embroideryDetail.toLowerCase();
            const showOnSleeves = embText.includes("lengan");
            const showOnHem = embText.includes("bawah");
            const showPayet = embText.includes("payet");
            const showBordir =
              (embText.includes("bordir") || isBordirMotif) &&
              (embText.includes("kombinasi") || !embText.includes("payet"));
            return (
              <g>
                {showBordir ? (
                  <g
                    fill="none"
                    stroke={COCOA}
                    strokeLinecap="round"
                    strokeOpacity="0.6"
                    strokeWidth="1.25"
                  >
                    {showOnSleeves ? (
                      <>
                        <path
                          d={`M ${CX - sleeveOuterX + 4} ${shoulderY + 26} Q ${CX - sleeveOuterX + 2} ${(shoulderY + sleeveEndY) / 2} ${CX - sleeveCuffHalfX + 4} ${sleeveEndY - 12}`}
                          strokeDasharray="2 3"
                        />
                        <path
                          d={`M ${CX + sleeveOuterX - 4} ${shoulderY + 26} Q ${CX + sleeveOuterX - 2} ${(shoulderY + sleeveEndY) / 2} ${CX + sleeveCuffHalfX - 4} ${sleeveEndY - 12}`}
                          strokeDasharray="2 3"
                        />
                      </>
                    ) : showOnHem ? (
                      <path
                        d={`M ${CX - hemHalf + 10} ${hemY - 10} Q ${CX} ${hemY - 4} ${CX + hemHalf - 10} ${hemY - 10}`}
                        strokeDasharray="3 3"
                      />
                    ) : (
                      <>
                        <path
                          d={`M ${CX - 10} ${shoulderY + 14} Q ${CX - 6} ${bustY + 18} ${CX - 8} ${waistY + 6}`}
                          strokeDasharray="2 3"
                        />
                        <path
                          d={`M ${CX + 10} ${shoulderY + 14} Q ${CX + 6} ${bustY + 18} ${CX + 8} ${waistY + 6}`}
                          strokeDasharray="2 3"
                        />
                      </>
                    )}
                  </g>
                ) : null}
                {showPayet ? (
                  <g fill="#fff8e7" stroke={COCOA} strokeOpacity="0.45" strokeWidth="0.6">
                    {[
                      [CX - 16, bustY - 12],
                      [CX + 16, bustY - 12],
                      [CX - 10, bustY + 4],
                      [CX + 10, bustY + 4],
                      [CX, bustY - 4],
                      [CX - 14, waistY - 10],
                      [CX + 14, waistY - 10],
                    ].map(([px, py], i) => (
                      <circle cx={px} cy={py} key={i} r={1.8} />
                    ))}
                  </g>
                ) : null}
              </g>
            );
          })() : null}

          {isLaceFabric ? (
            <path d={activeBodyPath} fill={`url(#${floralPatternId})`} fillOpacity="0.75" />
          ) : null}
          {isSheerSheenFabric ? (
            <path d={activeBodyPath} fill={`url(#${sheenGradientId})`} fillOpacity="1" />
          ) : null}
          {specifications.fabric.includes("Tulle") ? (
            <path d={activeBodyPath} fill={`url(#${geometricPatternId})`} fillOpacity="0.45" />
          ) : null}
          {specifications.fabric.includes("Organza") ? (
            <>
              <path d={activeBodyPath} fill="#f7f2ec" fillOpacity="0.6" />
              <path d={activeBodyPath} fill={`url(#${stripePatternId})`} fillOpacity="0.25" />
            </>
          ) : null}
          {specifications.fabric.includes("Furing") ? (
            <path d={activeBodyPath} fill="#d6cdc4" fillOpacity="0.45" />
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
              fill={garmentFill}
            />
            {isBrokatMotif || isBrokatFabric ? (
              <>
                <path
                  d={
                    isPuffSleeve
                      ? `M ${CX - shoulderHalf} ${shoulderY} C ${CX - shoulderHalf - 22} ${shoulderY - 8} ${CX - sleeveOuterX - 10} ${shoulderY + 26} ${CX - sleeveCuffHalfX} ${sleeveEndY} L ${CX - shoulderHalf + 2} ${sleeveEndY} Q ${CX - shoulderHalf - 2} ${shoulderY + 34} ${CX - shoulderHalf + 4} ${shoulderY + 14} Z`
                      : `M ${CX - shoulderHalf} ${shoulderY} L ${CX - sleeveOuterX} ${shoulderY + 12} Q ${CX - sleeveOuterX - 4} ${(shoulderY + sleeveEndY) / 2} ${CX - sleeveCuffHalfX} ${sleeveEndY} L ${CX - shoulderHalf + 2} ${sleeveEndY} Q ${CX - shoulderHalf - 2} ${shoulderY + 38} ${CX - shoulderHalf + 4} ${shoulderY + 16} Z`
                  }
                  fill={`url(#${brokatPatternId})`}
                  stroke="none"
                />
                <path
                  d={
                    isPuffSleeve
                      ? `M ${CX + shoulderHalf} ${shoulderY} C ${CX + shoulderHalf + 22} ${shoulderY - 8} ${CX + sleeveOuterX + 10} ${shoulderY + 26} ${CX + sleeveCuffHalfX} ${sleeveEndY} L ${CX + shoulderHalf - 2} ${sleeveEndY} Q ${CX + shoulderHalf + 2} ${shoulderY + 34} ${CX + shoulderHalf - 4} ${shoulderY + 14} Z`
                      : `M ${CX + shoulderHalf} ${shoulderY} L ${CX + sleeveOuterX} ${shoulderY + 12} Q ${CX + sleeveOuterX + 4} ${(shoulderY + sleeveEndY) / 2} ${CX + sleeveCuffHalfX} ${sleeveEndY} L ${CX + shoulderHalf - 2} ${sleeveEndY} Q ${CX + shoulderHalf + 2} ${shoulderY + 38} ${CX + shoulderHalf - 4} ${shoulderY + 16} Z`
                  }
                  fill={`url(#${brokatPatternId})`}
                  stroke="none"
                />
              </>
            ) : null}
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
              fill={garmentFill}
            />
            {isBrokatMotif || isBrokatFabric ? (
              <>
                <path
                  d={
                    isPuffSleeve
                      ? `M ${CX - shoulderHalf} ${shoulderY} C ${CX - shoulderHalf - 22} ${shoulderY - 8} ${CX - sleeveOuterX - 10} ${shoulderY + 26} ${CX - sleeveCuffHalfX} ${sleeveEndY} L ${CX - shoulderHalf + 2} ${sleeveEndY} Q ${CX - shoulderHalf - 2} ${shoulderY + 34} ${CX - shoulderHalf + 4} ${shoulderY + 14} Z`
                      : `M ${CX - shoulderHalf} ${shoulderY} L ${CX - sleeveOuterX} ${shoulderY + 12} Q ${CX - sleeveOuterX - 4} ${(shoulderY + sleeveEndY) / 2} ${CX - sleeveCuffHalfX} ${sleeveEndY} L ${CX - shoulderHalf + 2} ${sleeveEndY} Q ${CX - shoulderHalf - 2} ${shoulderY + 38} ${CX - shoulderHalf + 4} ${shoulderY + 16} Z`
                  }
                  fill={`url(#${brokatPatternId})`}
                  stroke="none"
                />
                <path
                  d={
                    isPuffSleeve
                      ? `M ${CX + shoulderHalf} ${shoulderY} C ${CX + shoulderHalf + 22} ${shoulderY - 8} ${CX + sleeveOuterX + 10} ${shoulderY + 26} ${CX + sleeveCuffHalfX} ${sleeveEndY} L ${CX + shoulderHalf - 2} ${sleeveEndY} Q ${CX + shoulderHalf + 2} ${shoulderY + 34} ${CX + shoulderHalf - 4} ${shoulderY + 14} Z`
                      : `M ${CX + shoulderHalf} ${shoulderY} L ${CX + sleeveOuterX} ${shoulderY + 12} Q ${CX + sleeveOuterX + 4} ${(shoulderY + sleeveEndY) / 2} ${CX + sleeveCuffHalfX} ${sleeveEndY} L ${CX + shoulderHalf - 2} ${sleeveEndY} Q ${CX + shoulderHalf + 2} ${shoulderY + 38} ${CX + shoulderHalf - 4} ${shoulderY + 16} Z`
                  }
                  fill={`url(#${brokatPatternId})`}
                  stroke="none"
                />
              </>
            ) : null}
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
            fill={garmentFill}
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
          {isFloralMotif ? (
            <path d={activeBodyPath} fill={`url(#${floralPatternId})`} />
          ) : null}
          {embroideryEnabled ? (() => {
            const embText = specifications.embroideryDetail.toLowerCase();
            const showOnSleeves = embText.includes("lengan");
            const showOnHem = embText.includes("bawah");
            const showPayet = embText.includes("payet");
            const showBordir =
              (embText.includes("bordir") || isBordirMotif) &&
              (embText.includes("kombinasi") || !embText.includes("payet"));
            return (
              <g>
                {showBordir ? (
                  <g
                    fill="none"
                    stroke={COCOA}
                    strokeLinecap="round"
                    strokeOpacity="0.6"
                    strokeWidth="1.25"
                  >
                    {showOnSleeves ? (
                      <>
                        <path
                          d={`M ${CX - sleeveOuterX + 4} ${shoulderY + 26} Q ${CX - sleeveOuterX + 2} ${(shoulderY + sleeveEndY) / 2} ${CX - sleeveCuffHalfX + 4} ${sleeveEndY - 12}`}
                          strokeDasharray="2 3"
                        />
                        <path
                          d={`M ${CX + sleeveOuterX - 4} ${shoulderY + 26} Q ${CX + sleeveOuterX - 2} ${(shoulderY + sleeveEndY) / 2} ${CX + sleeveCuffHalfX - 4} ${sleeveEndY - 12}`}
                          strokeDasharray="2 3"
                        />
                      </>
                    ) : showOnHem ? (
                      <path
                        d={`M ${CX - hemHalf + 10} ${hemY - 10} Q ${CX} ${hemY - 4} ${CX + hemHalf - 10} ${hemY - 10}`}
                        strokeDasharray="3 3"
                      />
                    ) : (
                      <>
                        <path
                          d={`M ${CX - 10} ${shoulderY + 14} Q ${CX - 6} ${bustY + 18} ${CX - 8} ${waistY + 6}`}
                          strokeDasharray="2 3"
                        />
                        <path
                          d={`M ${CX + 10} ${shoulderY + 14} Q ${CX + 6} ${bustY + 18} ${CX + 8} ${waistY + 6}`}
                          strokeDasharray="2 3"
                        />
                      </>
                    )}
                  </g>
                ) : null}
                {showPayet ? (
                  <g fill="#fff8e7" stroke={COCOA} strokeOpacity="0.45" strokeWidth="0.6">
                    {[
                      [CX - 16, bustY - 12],
                      [CX + 16, bustY - 12],
                      [CX - 10, bustY + 4],
                      [CX + 10, bustY + 4],
                      [CX, bustY - 4],
                      [CX - 14, waistY - 10],
                      [CX + 14, waistY - 10],
                    ].map(([px, py], i) => (
                      <circle cx={px} cy={py} key={i} r={1.8} />
                    ))}
                  </g>
                ) : null}
              </g>
            );
          })() : null}
          {isLaceFabric ? (
            <path d={activeBodyPath} fill={`url(#${floralPatternId})`} fillOpacity="0.75" />
          ) : null}
          {isSheerSheenFabric ? (
            <path d={activeBodyPath} fill={`url(#${sheenGradientId})`} fillOpacity="1" />
          ) : null}
          {specifications.fabric.includes("Tulle") ? (
            <path d={activeBodyPath} fill={`url(#${geometricPatternId})`} fillOpacity="0.45" />
          ) : null}
          {specifications.fabric.includes("Organza") ? (
            <>
              <path d={activeBodyPath} fill="#f7f2ec" fillOpacity="0.6" />
              <path d={activeBodyPath} fill={`url(#${stripePatternId})`} fillOpacity="0.25" />
            </>
          ) : null}
          {specifications.fabric.includes("Furing") ? (
            <path d={activeBodyPath} fill="#d6cdc4" fillOpacity="0.45" />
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
                <path d={`M ${CX} ${shoulderY - 2} L ${CX - neckHalf - 3} ${shoulderY - 6} L ${CX - 6} ${shoulderY + 16} Z`} fill={garmentFill} />
                <path d={`M ${CX} ${shoulderY - 2} L ${CX + neckHalf + 3} ${shoulderY - 6} L ${CX + 6} ${shoulderY + 16} Z`} fill={garmentFill} />
              </>
            ) : specifications.collarStyle.includes("Lapel") ? (
              <>
                <path d={`M ${CX} ${shoulderY} L ${CX - neckHalf - 6} ${shoulderY - 6} L ${CX - 6} ${bustY + 10} Z`} fill={garmentFill} fillOpacity="0.9" />
                <path d={`M ${CX} ${shoulderY} L ${CX + neckHalf + 6} ${shoulderY - 6} L ${CX + 6} ${bustY + 10} Z`} fill={garmentFill} fillOpacity="0.9" />
                <path d={`M ${CX} ${bustY + 10} L ${CX} ${hemY - 8}`} strokeDasharray="3 4" />
              </>
            ) : (
              <path d={`M ${CX - neckHalf} ${shoulderY - 5} Q ${CX} ${shoulderY + 8} ${CX + neckHalf} ${shoulderY - 5}`} />
            )}
          </g>

          {isBlazer ? (
            <g stroke={OUTLINE} strokeLinejoin="round" strokeOpacity="0.45" strokeWidth="1.25">
              <path d={`M ${CX} ${bustY + 10} L ${CX} ${hemY - 6}`} />
              <path
                d={`M ${CX - neckHalf - 2} ${shoulderY - 5} L ${CX - neckHalf - 9} ${shoulderY + 14} L ${CX - 4} ${shoulderY + 18} L ${CX} ${bustY + 10}`}
                fill="none"
              />
              <path
                d={`M ${CX + neckHalf + 2} ${shoulderY - 5} L ${CX + neckHalf + 9} ${shoulderY + 14} L ${CX + 4} ${shoulderY + 18} L ${CX} ${bustY + 10}`}
                fill="none"
              />
              <rect fill="none" height="4" rx="1" width="16" x={CX - 30} y={waistY + 16} />
              <rect fill="none" height="4" rx="1" width="16" x={CX + 14} y={waistY + 16} />
            </g>
          ) : null}

          {/* Plaket kemeja pria */}
          {isShirt && !isBlazer ? (
            <g stroke={OUTLINE} strokeOpacity="0.42" strokeWidth="1">
              <line x1={CX - 2.5} x2={CX - 2.5} y1={shoulderY + 14} y2={hemY - 4} />
              <line x1={CX + 2.5} x2={CX + 2.5} y1={shoulderY + 14} y2={hemY - 4} />
            </g>
          ) : null}

          {/* Aksen toga / samir wisuda */}
          {isWisuda ? (
            <g fill={IVORY} fillOpacity="0.22" stroke={IVORY} strokeOpacity="0.65" strokeWidth="1.2">
              <path
                d={`M ${CX - neckHalf - 8} ${shoulderY - 4} L ${CX - 6} ${bustY + 26} L ${CX} ${bustY + 34} L ${CX + 6} ${bustY + 26} L ${CX + neckHalf + 8} ${shoulderY - 4} L ${CX + neckHalf + 1} ${shoulderY - 6} L ${CX} ${bustY + 14} L ${CX - neckHalf - 1} ${shoulderY - 6} Z`}
              />
            </g>
          ) : null}

          {/* Aksen busana pernikahan (siluet ekor/layer anggun) */}
          {isPernikahan ? (
            <path
              d={`M ${CX - waistHalf} ${waistY + 4} Q ${CX} ${waistY + 14} ${CX + waistHalf} ${waistY + 4}`}
              fill="none"
              stroke="#ffffff"
              strokeOpacity="0.62"
              strokeWidth="1.4"
            />
          ) : null}

          {/* Kancing */}
          {buttonsEnabled ? (
            <g>
              {[102, 122, 142, 162, 182].map((y) =>
                specifications.buttonStyle.includes("senada") ? (
                  <g key={y}>
                    <circle
                      cx={CX}
                      cy={y}
                      fill={colorHex}
                      r={3.2}
                      stroke={OUTLINE}
                      strokeOpacity="0.55"
                      strokeWidth="1"
                    />
                    <circle
                      cx={CX}
                      cy={y}
                      fill="none"
                      r={1.7}
                      stroke="#ffffff"
                      strokeOpacity="0.55"
                      strokeWidth="0.7"
                    />
                  </g>
                ) : isPearlButtons ? (
                  <g key={y}>
                    <circle
                      cx={CX}
                      cy={y}
                      fill="#fff8e7"
                      r={3.8}
                      stroke={COCOA}
                      strokeOpacity="0.85"
                      strokeWidth="1.2"
                    />
                    <path
                      d={`M ${CX} ${y - 2.2} L ${CX} ${y + 2.2} M ${CX - 2.2} ${y} L ${CX + 2.2} ${y}`}
                      stroke={COCOA}
                      strokeOpacity="0.5"
                      strokeWidth="0.7"
                    />
                    <circle cx={CX - 1} cy={y - 1} fill="#ffffff" r={1.2} />
                  </g>
                ) : (
                  <circle
                    cx={CX}
                    cy={y}
                    fill={IVORY}
                    key={y}
                    r={2.2}
                    stroke={OUTLINE}
                    strokeOpacity="0.45"
                    strokeWidth="0.8"
                  />
                )
              )}
            </g>
          ) : null}

          {/* Resleting */}
          {zipperEnabled ? (
            specifications.zipperStyle.toLowerCase().includes("samping") ? (
              <path
                d={`M ${CX - waistHalf} ${bustY} L ${CX - hipHalf} ${hipY}`}
                stroke={OUTLINE}
                strokeDasharray="2 3"
                strokeOpacity="0.4"
                strokeWidth="1.1"
              />
            ) : specifications.zipperStyle.toLowerCase().includes("belakang") ? (
              <path
                d={`M ${CX} ${shoulderY - 4} L ${CX} ${bustY - 6}`}
                stroke={OUTLINE}
                strokeDasharray="2 3"
                strokeOpacity="0.38"
                strokeWidth="1.1"
              />
            ) : (
              <path
                d={`M ${CX} ${shoulderY + 14} L ${CX} ${hemY - 14}`}
                stroke={OUTLINE}
                strokeDasharray="2 3"
                strokeOpacity="0.48"
                strokeWidth="1.2"
              />
            )
          ) : null}

          {/* Renda / Lace di ujung bawah busana (Minimalis vs Penuh) */}
          {laceEnabled ? (
            specifications.laceDetail.toLowerCase().includes("tipis") ? (
              <g fill="none" stroke={OUTLINE} strokeOpacity="0.48" strokeWidth="1.2">
                <path
                  d={`M ${CX - bustHalf + 8} ${bustY - 6} Q ${CX} ${bustY + 2} ${CX + bustHalf - 8} ${bustY - 6}`}
                  strokeDasharray="2 3"
                />
              </g>
            ) : specifications.laceDetail.toLowerCase().includes("manset") ? (
              <g fill="#ffffff" stroke={OUTLINE} strokeOpacity="0.58" strokeWidth="1.1">
                <path
                  d={`M ${CX - sleeveCuffHalfX} ${sleeveEndY} Q ${CX - (sleeveCuffHalfX + shoulderHalf) / 2} ${sleeveEndY + 7} ${CX - shoulderHalf + 2} ${sleeveEndY}`}
                />
                <path
                  d={`M ${CX + sleeveCuffHalfX} ${sleeveEndY} Q ${CX + (sleeveCuffHalfX + shoulderHalf) / 2} ${sleeveEndY + 7} ${CX + shoulderHalf - 2} ${sleeveEndY}`}
                />
              </g>
            ) : specifications.laceDetail.toLowerCase().includes("penuh") ? (
              <g fill="none" stroke={OUTLINE} strokeOpacity="0.52" strokeWidth="1.2">
                <path
                  d={`M ${CX - 8} ${shoulderY + 12} L ${CX - 8} ${hemY - 6}`}
                  strokeDasharray="2 2"
                />
                <path
                  d={`M ${CX + 8} ${shoulderY + 12} L ${CX + 8} ${hemY - 6}`}
                  strokeDasharray="2 2"
                />
              </g>
            ) : (
              <g fill="none" stroke="#ffffff" strokeOpacity="0.62" strokeWidth="1.2">
                <path d={`M ${CX - hemHalf + 4} ${hemY} Q ${CX} ${hemY + 12} ${CX + hemHalf - 4} ${hemY}`} />
                {Array.from({ length: 9 }).map((_, index) => {
                  const x = CX - hemHalf + 8 + ((hemHalf * 2 - 16) / 8) * index;
                  return <circle cx={x} cy={hemY + 4} key={index} r="2.4" />;
                })}
              </g>
            )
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

export function CollarIllustrationIcon({
  collarValue,
  className = "h-7 w-7",
}: {
  collarValue: string;
  className?: string;
}) {
  const isShanghai = collarValue.includes("Shanghai");
  const isVNeck = collarValue.includes("Kartini") || collarValue.includes("V-Neck");
  const isClassic = collarValue.includes("Klasik");
  const isLapel = collarValue.includes("Lapel");
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="#3b2b25"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.3}
      viewBox="0 0 36 36"
    >
      <rect fill="#fbf7f2" height="34" rx="8" stroke="#704f46" strokeOpacity="0.25" strokeWidth="1" width="34" x="1" y="1" />
      {/* Garis bahu & badan atas */}
      <path d="M7 15l6-3M29 15l-6-3M7 15v13M29 15v13" strokeOpacity="0.45" />
      {isShanghai ? (
        <>
          <path d="M13 10h10v4H13z" fill="#ebd9ca" fillOpacity="0.7" />
          <path d="M18 14v14" strokeDasharray="2 2" strokeOpacity="0.4" />
        </>
      ) : isVNeck ? (
        <>
          <path d="M13 11l5 10 5-10" fill="#ebd9ca" fillOpacity="0.55" />
          <path d="M18 21v7" strokeOpacity="0.45" />
        </>
      ) : isClassic ? (
        <>
          <path d="M13 10l5 4 5-4-2 5-3-1.5L15 15z" fill="#ebd9ca" fillOpacity="0.7" />
          <path d="M18 14v14" strokeOpacity="0.45" />
        </>
      ) : isLapel ? (
        <>
          <path d="M13 11l5 11 5-11" fill="#ebd9ca" fillOpacity="0.4" />
          <path d="M13 11l-3 5 4 2 4 4M23 11l3 5-4 2-4 4" fill="#d9bdb2" fillOpacity="0.55" />
        </>
      ) : (
        <path d="M13 12q5 6 10 0" fill="#ebd9ca" fillOpacity="0.55" />
      )}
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
          fill="#ffffff"
          stroke="#3b2b25"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
      ) : variant === "three-quarter" ? (
        <path
          d="M 11 9 L 25 9 L 29 22 L 25 23 L 23 14 L 23 27 L 13 27 L 13 14 L 11 23 L 7 22 Z"
          fill="#ffffff"
          stroke="#3b2b25"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
      ) : variant === "puff" ? (
        <path
          d="M 12 9 L 24 9 C 29 7 31 14 27 17 L 26 27 L 23 27 L 23 15 L 23 27 L 13 27 L 13 15 L 13 27 L 10 27 L 9 17 C 5 14 7 7 12 9 Z"
          fill="#ffffff"
          stroke="#3b2b25"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
      ) : variant === "balloon" ? (
        <path
          d="M 12 9 L 24 9 L 28 15 Q 30 23 25 25 L 25 28 L 22 28 L 22 15 L 22 27 L 14 27 L 14 15 L 14 28 L 11 28 L 11 25 Q 6 23 8 15 Z"
          fill="#ffffff"
          stroke="#3b2b25"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
      ) : variant === "scallop" ? (
        <path
          d="M 11 9 L 25 9 L 29 26 Q 26 29 23 26 L 23 27 L 13 27 L 13 26 Q 10 29 7 26 Z"
          fill="#ffffff"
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
          fill="#ffffff"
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
  lockedSpecKeys?: Array<"fabric" | "color" | "motif" | "sleeve" | "collar" | "length">;
  measurementFieldsOverride?: MeasurementTemplateField[];
  className?: string;
  floatQuickChipUp?: boolean;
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
  lockedSpecKeys = [],
  measurementFieldsOverride,
  className = "order-1 lg:order-2 lg:sticky lg:top-6 lg:self-start",
  floatQuickChipUp = false,
}: OrderMannequinPreviewProps) {
  const [activeQuickChip, setActiveQuickChip] = useState<QuickChipId | null>(null);
  const [isQuickScaleOpen, setIsQuickScaleOpen] = useState(false);
  const [isCustomColorOpen, setIsCustomColorOpen] = useState(false);
  const [customColorHex, setCustomColorHex] = useState("#b98d82");
  const chipsWrapperRef = useRef<HTMLDivElement | null>(null);
  const scaleContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isQuickScaleOpen) return;
    function handleOutsideScaleClick(event: MouseEvent) {
      if (
        scaleContainerRef.current &&
        !scaleContainerRef.current.contains(event.target as Node)
      ) {
        setIsQuickScaleOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideScaleClick);
    return () => document.removeEventListener("mousedown", handleOutsideScaleClick);
  }, [isQuickScaleOpen]);

  useEffect(() => {
    if (!activeQuickChip) return;
    function handleOutsideClick(event: MouseEvent) {
      if (
        chipsWrapperRef.current &&
        !chipsWrapperRef.current.contains(event.target as Node)
      ) {
        setActiveQuickChip(null);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [activeQuickChip]);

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
    ? { left: "72%" }
    : activePillCoords.x <= 125
      ? { right: "72%" }
      : { left: "72%" };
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
    if (isQuickScaleOpen && activeMeasurementField?.key === fieldKey) {
      setIsQuickScaleOpen(false);
      return;
    }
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

  const readOnlyFinishingChips: Array<{ id: string; label: string }> = [
    ...(details.supportsLace && hasDetail(specifications.laceDetail)
      ? [{ id: "lace", label: specifications.laceDetail }]
      : []),
    ...(details.supportsEmbroidery && hasDetail(specifications.embroideryDetail)
      ? [{ id: "embroidery", label: specifications.embroideryDetail }]
      : []),
    ...(details.supportsButtons && hasDetail(specifications.buttonStyle)
      ? [{ id: "buttons", label: specifications.buttonStyle }]
      : []),
    ...(details.supportsZipper && hasDetail(specifications.zipperStyle)
      ? [{ id: "zipper", label: specifications.zipperStyle }]
      : []),
  ];

  const detailChips: Array<{
    id: QuickChipId;
    label: string;
    colorDot?: string;
    colorDots?: string[];
    colorItems?: Array<{ name: string; hex: string }>;
    enabled: boolean;
  }> = [
    {
      id: "category",
      label: category?.name ?? "Kategori",
      enabled: false,
    },
    {
      id: "fabric",
      label:
        (specifications.fabric === "Kain dari Pelanggan" || specifications.fabric === "Lainnya") &&
        specifications.customFabricNote?.trim()
          ? specifications.customFabricNote.trim()
          : specifications.fabric || "Kain",
      enabled: canEditSpecs && !lockedSpecKeys.includes("fabric"),
    },
    {
      id: "color",
      label: specifications.colorName || "Warna",
      colorDot: specifications.colorName ? specifications.colorHex || "#ffffff" : undefined,
      colorDots:
        specifications.selectedColors && specifications.selectedColors.length > 0
          ? specifications.selectedColors.map((c) => c.hex)
          : specifications.colorName
            ? [specifications.colorHex || "#ffffff"]
            : undefined,
      colorItems:
        specifications.selectedColors && specifications.selectedColors.length > 0
          ? specifications.selectedColors
          : specifications.colorName
            ? [{ name: specifications.colorName, hex: specifications.colorHex || "#ffffff" }]
            : undefined,
      enabled: canEditSpecs && !lockedSpecKeys.includes("color"),
    },
    {
      id: "motif",
      label:
        specifications.motif === "Lainnya" && specifications.customMotifNote?.trim()
          ? specifications.customMotifNote.trim()
          : specifications.motif || "Motif",
      enabled: canEditSpecs && !lockedSpecKeys.includes("motif"),
    },
    ...(details.supportsCollar
      ? [
          {
            id: "collar" as const,
            label:
              specifications.collarStyle === "Lainnya" && specifications.customCollarNote?.trim()
                ? specifications.customCollarNote.trim()
                : specifications.collarStyle || "Model Kerah",
            enabled: canEditSpecs && !lockedSpecKeys.includes("collar"),
          },
        ]
      : []),
    {
      id: "sleeve",
      label:
        specifications.sleeveStyle === "Lainnya" && specifications.customSleeveNote?.trim()
          ? specifications.customSleeveNote.trim()
          : specifications.sleeveStyle || "Model Lengan",
      enabled: canEditSpecs && !lockedSpecKeys.includes("sleeve"),
    },
  ];

  return (
    <aside className={className}>
      <div className="rounded-[1.75rem] border border-cocoa/15 bg-cream/70 p-4 sm:p-6">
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
        </div>

        {/* Kanvas Manekin Interaktif + Panel Skala di Luar Manekin */}
        <div ref={scaleContainerRef}>
        <div className="relative mx-auto mt-4 aspect-[3/4] w-full max-w-[24rem] rounded-2xl border border-cocoa/12 bg-ivory p-2.5 sm:p-3 lg:max-w-none lg:p-2.5">
          {/* Indikator Lingkaran Warna di Pojok Visualisasi */}
          {!hideDetailSummary ? (() => {
            const indicatorColors =
              specifications.selectedColors && specifications.selectedColors.length > 0
                ? specifications.selectedColors
                : specifications.colorHex || specifications.colorName
                  ? [{ name: specifications.colorName, hex: specifications.colorHex || "#ffffff" }]
                  : [];
            if (indicatorColors.length === 0) return null;
            return (
              <div
                aria-label="Indikator warna terpilih"
                className="pointer-events-none absolute left-2.5 top-2.5 z-10 flex max-w-[85%] flex-wrap gap-1"
              >
                {indicatorColors.map((col, idx) => (
                  <span
                    className="inline-flex items-center gap-1 rounded-full border border-cocoa/15 bg-ivory/90 px-2 py-0.5 text-[0.5625rem] font-medium text-espresso shadow-2xs backdrop-blur-xs"
                    key={`${col.name}-${idx}`}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full border border-cocoa/25"
                      style={{ backgroundColor: col.hex }}
                    />
                    <span>{col.name}</span>
                  </span>
                ))}
              </div>
            );
          })() : null}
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
                    <span className="text-[0.625rem] tabular-nums text-muted">
                      {activeMeasurementField.min}–{activeMeasurementField.max} cm
                    </span>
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
                      <span>{activeMeasurementField.max} cm</span>
                    </div>
                  </div>
                </div>
              );
            })() : null}
          </div>
        </div>
        </div>

        {/* Deretan Chip Spesifikasi */}
        {!hideDetailSummary ? (
          <div className="relative mt-4" ref={chipsWrapperRef}>
            <div className="flex flex-wrap gap-1.5">
              {detailChips.map((chip) => {
                if (chip.id === "category" || !chip.enabled) {
                  return (
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full border border-cocoa/22 bg-ivory px-3 py-1 text-[0.6875rem] font-medium text-espresso"
                      key={chip.id}
                    >
                      {chip.colorItems && chip.colorItems.length > 0 ? (
                        <span className="flex flex-wrap items-center gap-1">
                          {chip.colorItems.map((col, i) => (
                            <span className="inline-flex items-center gap-1" key={`${col.hex}-${i}`}>
                              {i > 0 ? <span className="opacity-70">+</span> : null}
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full border border-cocoa/25"
                                style={{ backgroundColor: col.hex }}
                              />
                              <span>{col.name}</span>
                            </span>
                          ))}
                        </span>
                      ) : (
                        <span>{chip.label}</span>
                      )}
                    </span>
                  );
                }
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
                    {chip.colorItems && chip.colorItems.length > 0 ? (
                      <span className="flex flex-wrap items-center gap-1">
                        {chip.colorItems.map((col, i) => (
                          <span className="inline-flex items-center gap-1" key={`${col.hex}-${i}`}>
                            {i > 0 ? <span className="opacity-70">+</span> : null}
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full border border-cocoa/25"
                              style={{ backgroundColor: col.hex }}
                            />
                            <span>{col.name}</span>
                          </span>
                        ))}
                      </span>
                    ) : (
                      <span>{chip.label}</span>
                    )}
                    {chip.enabled ? (
                      <span aria-hidden="true" className="text-[0.625rem] opacity-75">
                        {isOpen ? "▴" : "▾"}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            {effectiveQuickChip ? (
              <div
                className={
                  floatQuickChipUp
                    ? "absolute bottom-full left-0 right-0 z-30 mb-2 rounded-2xl border border-espresso/20 bg-ivory p-3.5 shadow-lg"
                    : "mt-3 rounded-2xl border border-espresso/20 bg-ivory p-3.5 shadow-xs"
                }
              >
                <div className="mb-2.5 border-b border-cocoa/10 pb-2">
                  <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-cocoa">
                    {effectiveQuickChip === "color" ? (
                      <>
                        Pilih Warna{" "}
                        <span className="font-normal normal-case tracking-normal text-muted">
                          (Bisa Lebih dari Satu)
                        </span>
                      </>
                    ) : effectiveQuickChip === "fabric"
                        ? "Pilih Kain"
                        : effectiveQuickChip === "motif"
                          ? "Pilih Motif"
                          : effectiveQuickChip === "sleeve"
                            ? `Pilih ${details.sleeveSectionLabel}`
                            : effectiveQuickChip === "collar"
                              ? "Pilih Model Kerah"
                              : "Pilih Panjang"}
                  </p>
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

                {effectiveQuickChip === "color" && onUpdateSpecificationsQuick ? (() => {
                  const currentColors = (
                    specifications.selectedColors && specifications.selectedColors.length > 0
                      ? specifications.selectedColors
                      : specifications.colorName || specifications.colorHex
                        ? [{ name: specifications.colorName, hex: specifications.colorHex || "#d9bdb2" }]
                        : []
                  ).filter((c) => Boolean(c.name.trim()));
                  return (
                  <div className="flex flex-col gap-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {colorPaletteOptions.map((swatch) => {
                        const active = currentColors.some(
                          (c) => c.name.toLowerCase() === swatch.name.toLowerCase()
                        );
                        return (
                          <button
                            aria-pressed={active}
                            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.6875rem] transition-all ${
                              active
                                ? "border-espresso bg-espresso text-ivory"
                                : "border-cocoa/20 bg-cream/35 text-espresso hover:border-cocoa/50"
                            }`}
                            key={swatch.name}
                            onClick={() => {
                              const exists = currentColors.some(
                                (c) => c.name.toLowerCase() === swatch.name.toLowerCase()
                              );
                              const nextColors = exists
                                ? currentColors.filter(
                                    (c) => c.name.toLowerCase() !== swatch.name.toLowerCase()
                                  )
                                : [...currentColors, { name: swatch.name, hex: swatch.hex }];
                              onUpdateSpecificationsQuick({
                                selectedColors: nextColors,
                                colorName: nextColors.map((c) => c.name).join(" + "),
                                colorHex: nextColors[0]?.hex ?? "",
                              });
                            }}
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
                      {/* Custom colors added by user appear as toggleable swatch pills */}
                      {currentColors
                        .filter(
                          (col) =>
                            Boolean(col.name.trim()) &&
                            col.name !== "Sesuai Referensi" &&
                            !colorPaletteOptions.some(
                              (preset) =>
                                preset.name.toLowerCase() === col.name.toLowerCase()
                            )
                        )
                        .map((customCol) => (
                          <button
                            aria-pressed={true}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-espresso bg-espresso px-2.5 py-1 text-[0.6875rem] text-ivory transition-all"
                            key={`${customCol.name}-${customCol.hex}`}
                            onClick={() => {
                              const nextColors = currentColors.filter(
                                (c) =>
                                  !(
                                    c.name === customCol.name &&
                                    c.hex === customCol.hex
                                  )
                              );
                              onUpdateSpecificationsQuick({
                                selectedColors: nextColors,
                                colorName: nextColors.map((c) => c.name).join(" + "),
                                colorHex: nextColors[0]?.hex ?? "",
                              });
                            }}
                            title="Klik untuk hapus warna"
                            type="button"
                          >
                            <span
                              className="h-3 w-3 rounded-full border border-ivory/40"
                              style={{ backgroundColor: customCol.hex }}
                            />
                            <span>{customCol.name}</span>
                            <span aria-hidden="true" className="text-[0.65rem] opacity-80">
                              ×
                            </span>
                          </button>
                        ))}
                      <button
                        aria-expanded={isCustomColorOpen}
                        aria-label="Tambah warna dari palet"
                        className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border transition-all ${
                          isCustomColorOpen
                            ? "border-espresso bg-espresso text-ivory"
                            : "border-cocoa/30 bg-ivory text-espresso hover:border-espresso hover:bg-cream"
                        }`}
                        onClick={() => setIsCustomColorOpen((prev) => !prev)}
                        title="Tambah warna sendiri"
                        type="button"
                      >
                        <PlusIcon className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="text-[0.6875rem] text-muted">
                      Dipilih:{" "}
                      <span className="font-medium text-espresso">
                        {currentColors.map((c) => c.name).join(" + ")}
                      </span>
                    </p>
                    {currentColors.length > 1 ? (
                      <p className="text-[0.6875rem] leading-relaxed text-muted">
                        Visualisasi gradasi hanya menggambarkan perpaduan warna yang dipilih,
                        sedangkan penempatan masing-masing warna akan ditentukan saat konsultasi.
                      </p>
                    ) : null}
                    {isCustomColorOpen ? (
                      <div className="flex flex-col gap-2 rounded-xl border border-cocoa/15 bg-cream/35 p-2.5">
                        <div className="flex items-center gap-2">
                          <input
                            aria-label="Spektrum warna"
                            className="h-8 w-10 cursor-pointer rounded border border-cocoa/20 bg-transparent p-0.5"
                            onChange={(e) => setCustomColorHex(e.target.value)}
                            type="color"
                            value={customColorHex}
                          />
                          <input
                            aria-label="Kode HEX"
                            className="h-8 flex-1 rounded-lg border border-cocoa/20 bg-ivory px-2.5 text-xs font-mono text-espresso focus:border-espresso focus:outline-none"
                            onChange={(e) => setCustomColorHex(e.target.value)}
                            placeholder="#HEX"
                            type="text"
                            value={customColorHex}
                          />
                          <span className="text-[0.6875rem] text-muted">
                            {describeHexColorName(customColorHex)}
                          </span>
                        </div>
                        <button
                          className="w-full cursor-pointer rounded-lg bg-espresso px-3 py-1.5 text-xs font-medium text-ivory transition-colors hover:bg-cocoa"
                          onClick={() => {
                            const label = describeHexColorName(customColorHex);
                            const nextColors = [
                              ...currentColors.filter((c) => c.name !== "Sesuai Referensi"),
                              { name: label, hex: customColorHex },
                            ];
                            onUpdateSpecificationsQuick({
                              selectedColors: nextColors,
                              colorName: nextColors.map((c) => c.name).join(" + "),
                              colorHex: nextColors[0]?.hex ?? customColorHex,
                            });
                            setIsCustomColorOpen(false);
                          }}
                          type="button"
                        >
                          Tambahkan Warna
                        </button>
                      </div>
                    ) : null}
                  </div>
                  );
                })() : null}

                {effectiveQuickChip === "fabric" && onUpdateSpecificationsQuick ? (
                  <div className="flex flex-col gap-1.5">
                    {details.fabrics.map((opt) => {
                      const active = specifications.fabric === opt.value;
                      const hasSubInput =
                        opt.value === "Lainnya" || opt.value === "Kain dari Pelanggan";
                      return (
                        <div className="flex flex-col gap-1.5" key={opt.value}>
                          <button
                            aria-pressed={active}
                            className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                              active
                                ? "border-espresso bg-espresso text-ivory"
                                : "border-cocoa/15 bg-cream/35 text-espresso hover:border-cocoa/45"
                            }`}
                            onClick={() => {
                              const nextVal = active ? "" : opt.value;
                              onUpdateSpecificationsQuick({ fabric: nextVal });
                              if (!hasSubInput || active) {
                                setActiveQuickChip(null);
                              }
                            }}
                            type="button"
                          >
                            <span className="font-medium">{opt.label}</span>
                            <span className="flex items-center gap-1">
                              {hasSubInput ? (
                                <span aria-hidden="true" className="text-[0.625rem] opacity-75">
                                  {active ? "▴" : "▾"}
                                </span>
                              ) : null}
                              {active ? <CheckIcon className="h-3 w-3 shrink-0" /> : null}
                            </span>
                          </button>

                          {active && opt.value === "Kain dari Pelanggan" ? (
                            <div className="rounded-xl border border-cocoa/15 bg-cream/35 p-2.5">
                              <label className="block text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-cocoa">
                                Catatan Kain dari Pelanggan (Opsional)
                              </label>
                              <div className="relative mt-1.5">
                                <input
                                  className="w-full rounded-lg border border-cocoa/25 bg-ivory py-1.5 pl-2.5 pr-9 text-xs text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
                                  onChange={(e) =>
                                    onUpdateSpecificationsQuick({
                                      customFabricNote: e.target.value,
                                    })
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      setActiveQuickChip(null);
                                    }
                                  }}
                                  placeholder="Contoh: 2,5 meter kain brokat pribadi"
                                  type="text"
                                  value={specifications.customFabricNote}
                                />
                                <button
                                  aria-label="Simpan catatan kain"
                                  className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-sm font-medium text-cocoa transition-colors hover:text-espresso"
                                  onClick={() => setActiveQuickChip(null)}
                                  title="Simpan catatan"
                                  type="button"
                                >
                                  →
                                </button>
                              </div>
                            </div>
                          ) : null}

                          {active && opt.value === "Lainnya" ? (
                            <div className="rounded-xl border border-cocoa/15 bg-cream/35 p-2.5">
                              <label className="block text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-cocoa">
                                Catatan Kain yang Diinginkan
                              </label>
                              <div className="relative mt-1.5">
                                <input
                                  className="w-full rounded-lg border border-cocoa/25 bg-ivory py-1.5 pl-2.5 pr-9 text-xs text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
                                  onChange={(e) =>
                                    onUpdateSpecificationsQuick({
                                      customFabricNote: e.target.value,
                                    })
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      setActiveQuickChip(null);
                                    }
                                  }}
                                  placeholder="Contoh: Sifon silk atau batik tulis"
                                  type="text"
                                  value={specifications.customFabricNote}
                                />
                                <button
                                  aria-label="Simpan catatan kain"
                                  className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-sm font-medium text-cocoa transition-colors hover:text-espresso"
                                  onClick={() => setActiveQuickChip(null)}
                                  title="Simpan catatan"
                                  type="button"
                                >
                                  →
                                </button>
                              </div>
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ) : null}

                {effectiveQuickChip === "motif" && onUpdateSpecificationsQuick ? (
                  <div className="flex flex-col gap-2">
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
                            onClick={() => {
                              const nextVal = active ? "" : opt.value;
                              onUpdateSpecificationsQuick({ motif: nextVal });
                              if (opt.value !== "Lainnya" || active) {
                                setActiveQuickChip(null);
                              }
                            }}
                            type="button"
                          >
                            <span className="truncate font-medium">{opt.label}</span>
                            <span className="flex shrink-0 items-center gap-1.5">
                              {opt.value === "Lainnya" ? (
                                <span aria-hidden="true" className="text-[0.625rem] opacity-75">
                                  {active ? "▴" : "▾"}
                                </span>
                              ) : null}
                              {active ? <CheckIcon className="h-3 w-3 shrink-0" /> : null}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {specifications.motif === "Lainnya" ? (
                      <div className="rounded-xl border border-cocoa/15 bg-cream/35 p-2.5">
                        <label className="block text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-cocoa">
                          Catatan Motif yang Diinginkan
                        </label>
                        <div className="relative mt-1.5">
                          <input
                            aria-label="Motif kustom"
                            className="w-full rounded-lg border border-cocoa/25 bg-ivory py-1.5 pl-2.5 pr-9 text-xs text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
                            onChange={(e) =>
                              onUpdateSpecificationsQuick({
                                customMotifNote: e.target.value,
                              })
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                setActiveQuickChip(null);
                              }
                            }}
                            placeholder="Contoh: Motif parang atau batik tulis"
                            type="text"
                            value={specifications.customMotifNote ?? ""}
                          />
                          <button
                            aria-label="Simpan catatan motif"
                            className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-sm font-medium text-cocoa transition-colors hover:text-espresso"
                            onClick={() => setActiveQuickChip(null)}
                            title="Simpan catatan"
                            type="button"
                          >
                            →
                          </button>
                        </div>
                      </div>
                    ) : null}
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
                          onClick={() => {
                            onUpdateSpecificationsQuick({ sleeveStyle: opt.value });
                            if (opt.value !== "Lainnya") {
                              setActiveQuickChip(null);
                            }
                          }}
                          type="button"
                        >
                          <SleeveIllustrationIcon className="h-7 w-7 shrink-0" variant={opt.visualKey} />
                          <span className="min-w-0 flex-1 font-medium">{opt.label}</span>
                          {opt.value === "Lainnya" ? (
                            <span aria-hidden="true" className="text-[0.625rem] opacity-75">
                              {active ? "▴" : "▾"}
                            </span>
                          ) : null}
                          {active ? <CheckIcon className="h-3 w-3 shrink-0" /> : null}
                        </button>
                      );
                    })}
                    {specifications.sleeveStyle === "Lainnya" ? (
                      <div className="rounded-xl border border-cocoa/15 bg-cream/35 p-2.5">
                        <label className="block text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-cocoa">
                          Catatan Model Lengan yang Diinginkan
                        </label>
                        <div className="relative mt-1.5">
                          <input
                            className="w-full rounded-lg border border-cocoa/25 bg-ivory py-1.5 pl-2.5 pr-9 text-xs text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
                            onChange={(e) =>
                              onUpdateSpecificationsQuick({
                                customSleeveNote: e.target.value,
                              })
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                setActiveQuickChip(null);
                              }
                            }}
                            placeholder="Contoh: Lengan lonceng bertingkat"
                            type="text"
                            value={specifications.customSleeveNote ?? ""}
                          />
                          <button
                            aria-label="Simpan catatan model lengan"
                            className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-sm font-medium text-cocoa transition-colors hover:text-espresso"
                            onClick={() => setActiveQuickChip(null)}
                            title="Simpan catatan"
                            type="button"
                          >
                            →
                          </button>
                        </div>
                      </div>
                    ) : null}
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
                          className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-2 text-left text-xs transition-colors ${
                            active
                              ? "border-espresso bg-espresso text-ivory"
                              : "border-cocoa/15 bg-cream/35 text-espresso hover:border-cocoa/45"
                          }`}
                          key={opt.value}
                          onClick={() => {
                            onUpdateSpecificationsQuick({ collarStyle: opt.value });
                            if (opt.value !== "Lainnya") {
                              setActiveQuickChip(null);
                            }
                          }}
                          type="button"
                        >
                          <CollarIllustrationIcon className="h-7 w-7 shrink-0" collarValue={opt.value} />
                          <span className="min-w-0 flex-1 font-medium">{opt.label}</span>
                          {opt.value === "Lainnya" ? (
                            <span aria-hidden="true" className="text-[0.625rem] opacity-75">
                              {active ? "▴" : "▾"}
                            </span>
                          ) : null}
                          {active ? <CheckIcon className="h-3 w-3 shrink-0" /> : null}
                        </button>
                      );
                    })}
                    {specifications.collarStyle === "Lainnya" ? (
                      <div className="rounded-xl border border-cocoa/15 bg-cream/35 p-2.5">
                        <label className="block text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-cocoa">
                          Catatan Model Kerah yang Diinginkan
                        </label>
                        <div className="relative mt-1.5">
                          <input
                            className="w-full rounded-lg border border-cocoa/25 bg-ivory py-1.5 pl-2.5 pr-9 text-xs text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
                            onChange={(e) =>
                              onUpdateSpecificationsQuick({
                                customCollarNote: e.target.value,
                              })
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                setActiveQuickChip(null);
                              }
                            }}
                            placeholder="Contoh: Kerah sweetheart atau peterpan"
                            type="text"
                            value={specifications.customCollarNote ?? ""}
                          />
                          <button
                            aria-label="Simpan catatan model kerah"
                            className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-sm font-medium text-cocoa transition-colors hover:text-espresso"
                            onClick={() => setActiveQuickChip(null)}
                            title="Simpan catatan"
                            type="button"
                          >
                            →
                          </button>
                        </div>
                      </div>
                    ) : null}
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
                          onClick={() => {
                            const nextVal = active ? "" : opt.value;
                            onUpdateSpecificationsQuick({ lengthOption: nextVal });
                            if (opt.value !== "Lainnya" || active) {
                              setActiveQuickChip(null);
                            }
                          }}
                          type="button"
                        >
                          <span className="font-medium">{opt.label}</span>
                          <span className="flex items-center gap-1">
                            {opt.value === "Lainnya" ? (
                              <span aria-hidden="true" className="text-[0.625rem] opacity-75">
                                {active ? "▴" : "▾"}
                              </span>
                            ) : null}
                            {active ? <CheckIcon className="h-3 w-3 shrink-0" /> : null}
                          </span>
                        </button>
                      );
                    })}
                    {specifications.lengthOption === "Lainnya" ? (
                      <div className="rounded-xl border border-cocoa/15 bg-cream/35 p-2.5">
                        <label className="block text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-cocoa">
                          Catatan Panjang yang Diinginkan
                        </label>
                        <input
                          className="mt-1.5 w-full rounded-lg border border-cocoa/25 bg-ivory px-2.5 py-1.5 text-xs text-espresso placeholder:text-muted/60 focus:border-espresso focus:outline-none"
                          onChange={(e) =>
                            onUpdateSpecificationsQuick({
                              customLengthNote: e.target.value,
                            })
                          }
                          placeholder="Contoh: Panjang 138 cm atau selutut"
                          type="text"
                          value={specifications.customLengthNote ?? ""}
                        />
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : (
          <div className="mt-4">
            <div className="flex flex-wrap gap-1.5">
              <span className="inline-flex items-center rounded-full border border-cocoa/22 bg-ivory px-3 py-1 text-[0.6875rem] font-medium text-espresso">
                {category?.name ?? "-"}
              </span>
            </div>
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
