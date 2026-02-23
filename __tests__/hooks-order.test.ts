import { describe, it, expect } from "vitest";
import * as fs from "fs";
import * as path from "path";

/**
 * Verify that React hooks (useState, useCallback, useMemo, useEffect, useRef)
 * are never declared after an early `return` statement inside component functions.
 * This prevents "Rendered more hooks than during the previous render" crashes.
 */
describe("React hooks ordering", () => {
  const screenFiles = [
    "app/(tabs)/index.tsx",
    "app/(tabs)/vehicle/index.tsx",
    "app/(tabs)/payments/index.tsx",
    "app/(tabs)/maintenance/index.tsx",
    "app/(tabs)/more/index.tsx",
    "app/(tabs)/more/documents.tsx",
  ];

  const hookPattern = /^\s+const\s+\[?\w+.*=\s+use(State|Callback|Memo|Effect|Ref)\(/;
  const earlyReturnPattern = /^\s+return\s*\(/;
  const functionEndPattern = /^(const styles|export default)/;

  for (const file of screenFiles) {
    it(`${file} should not have hooks after early returns`, () => {
      const filePath = path.resolve(__dirname, "..", file);
      const content = fs.readFileSync(filePath, "utf-8");
      const lines = content.split("\n");

      let insideComponent = false;
      let foundEarlyReturn = false;
      let returnDepth = 0;
      let braceDepth = 0;
      const violations: string[] = [];

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        // Detect component function start
        if (/^export default function \w+/.test(line)) {
          insideComponent = true;
          foundEarlyReturn = false;
          braceDepth = 0;
          continue;
        }

        if (!insideComponent) continue;

        // Track brace depth to know when we're back at top level of component
        const opens = (line.match(/{/g) || []).length;
        const closes = (line.match(/}/g) || []).length;
        braceDepth += opens - closes;

        // Only check at component's top level (braceDepth ~1)
        if (braceDepth <= 1) {
          // Detect early return (return with JSX)
          if (earlyReturnPattern.test(line) && i > 0) {
            // Check if this is inside an if block (look back for if statement)
            for (let j = i - 1; j >= Math.max(0, i - 5); j--) {
              if (/^\s+if\s*\(/.test(lines[j])) {
                foundEarlyReturn = true;
                break;
              }
            }
          }

          // After finding an early return, check for hook declarations
          if (foundEarlyReturn && hookPattern.test(line)) {
            violations.push(`Line ${i + 1}: ${line.trim()}`);
          }
        }

        // Stop at styles or next export
        if (functionEndPattern.test(line) && i > 10) {
          break;
        }
      }

      expect(violations).toEqual([]);
    });
  }
});
