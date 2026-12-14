import { ogContentType, ogSize, renderHome } from "./_og/card";

export const alt = "Kairos: design system parts for React, Next.js and Tailwind. The K mark, the kairos wordmark and the three family shapes.";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return renderHome();
}
