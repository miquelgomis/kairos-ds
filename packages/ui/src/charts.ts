/**
 * @kairos-ds/ui/charts: Charts drawn with Recharts.
 * Optional entry: install its peers first.
 *
 *   npm i recharts
 *
 * Kept out of the root entry so `@kairos-ds/ui` installs and bundles without them.
 */
export * from "./components/chart.tsx";
export * from "./components/bar-chart.tsx";
export * from "./components/line-chart.tsx";
export * from "./components/area-chart.tsx";
export * from "./components/radar-chart.tsx";
export * from "./components/scatter-chart.tsx";
export * from "./components/combo-chart.tsx";
export * from "./components/reviews-stats.tsx";
export * from "./components/status-response-time.tsx";
