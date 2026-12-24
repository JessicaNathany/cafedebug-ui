import sanitizeHtml from "sanitize-html";

import { publicHttpsUrl, recordDroppedField, type DroppedOptionalFields } from "../public-catalog-schema";

export function sanitizeShowNotes(value: unknown, dropped: DroppedOptionalFields): string | undefined {
  if (value == null || (typeof value === "string" && !value.trim())) return;
  if (typeof value !== "string") {
    recordDroppedField(dropped, "description");
    return;
  }

  const html = sanitizeHtml(value, {
    allowedTags: ["p", "br", "ul", "ol", "li", "strong", "b", "em", "i", "h2", "h3", "h4", "h5", "h6", "a"],
    allowedAttributes: { a: ["href", "rel", "target"] },
    allowedSchemes: ["https"],
    allowProtocolRelative: false,
    transformTags: {
      a: (_tagName, attributes) => {
        const href = publicHttpsUrl(attributes.href);
        return href
          ? { tagName: "a", attribs: { href, rel: "noopener noreferrer", target: "_blank" } }
          : { tagName: "span", attribs: {} };
      }
    }
  }).trim();

  if (html.replace(/<[^>]*>/g, "").replace(/&nbsp;|&#160;|\u00a0/gi, "").trim()) return html;
  recordDroppedField(dropped, "description");
}
