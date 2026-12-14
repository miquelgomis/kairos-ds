import { ogContentType, ogSize } from "../../../_og/card";
import { pageCard } from "../../../_og/page-card";

const card = pageCard("/docs/integrations/callhuman");
export const alt = card.alt;
export const size = ogSize;
export const contentType = ogContentType;
export default card.render;
