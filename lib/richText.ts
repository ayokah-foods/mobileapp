const allowedTags = new Set([
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "ul",
  "ol",
  "li",
]);

const blockedTags = new Set([
  "script",
  "style",
  "iframe",
  "object",
  "embed",
  "svg",
  "math",
  "template",
]);

function copySafeNodes(nodes: NodeListOf<ChildNode>, target: Document): Node[] {
  return Array.from(nodes).flatMap((node): Node[] => {
    if (node.nodeType === Node.TEXT_NODE) {
      return [target.createTextNode(node.textContent ?? "")];
    }
    if (!(node instanceof Element)) return [];

    const tag = node.tagName.toLowerCase();
    if (blockedTags.has(tag)) return [];

    const safeChildren = copySafeNodes(node.childNodes, target);
    if (tag === "div") {
      const paragraph = target.createElement("p");
      paragraph.append(...safeChildren);
      return [paragraph];
    }
    if (!allowedTags.has(tag)) return safeChildren;

    const safeElement = target.createElement(tag);
    safeElement.append(...safeChildren);
    return [safeElement];
  });
}

export function sanitizeRichText(value: string): string {
  const parsed = new DOMParser().parseFromString(value, "text/html");
  const container = document.createElement("div");
  container.append(...copySafeNodes(parsed.body.childNodes, document));
  return container.innerHTML;
}
