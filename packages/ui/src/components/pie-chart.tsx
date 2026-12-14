"use client";

import { DonutChart, type DonutChartProps } from "./donut-chart.tsx";

export interface PieChartProps<T extends object> extends Omit<DonutChartProps<T>, "variant" | "centerLabel" | "centerValue"> {}

/**
 * A pie: parts of one whole with no hole. Same API as DonutChart; hover or
 * arrow keys bring a slice forward with its amount and share.
 */
export function PieChart<T extends object>({ height = 220, ...props }: PieChartProps<T>) {
  return <DonutChart variant="pie" height={height} data-slot="pie-chart" {...props} />;
}
