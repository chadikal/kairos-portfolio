// Isolate Latin brand/tool names without changing the translated wording.
export function BidiText({ children }: { children: string }) {
  const parts = children.split(
    /(Figma(?:\s*\/\s*Adobe XD)?|Adobe XD|KAIROS|FIGMA\s*\/\s*ADOBE XD|\bK\b|Bon Marché(?: POS)?|React|Electron|NestJS|PostgreSQL|Windows)/g,
  );
  return parts.map((part, index) =>
    index % 2 ? (
      <bdi dir="ltr" key={index}>
        {part}
      </bdi>
    ) : (
      part
    ),
  );
}
