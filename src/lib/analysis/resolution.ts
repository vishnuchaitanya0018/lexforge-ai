/**
 * Rule-based engineering approaches for a detected wording conflict.
 * These are generic, generated suggestions — never legal requirements or conclusions.
 */
export type Approach = {
  id: string;
  name: string;
  how: string;
  tradeOff: string;
  effort: "Low" | "Medium" | "High";
};

export const approaches: Approach[] = [
  {
    id: "regional-config",
    name: "Jurisdiction-specific configuration",
    how: "Apply each quoted requirement only to users or operations in its own jurisdiction via per-region policy settings.",
    tradeOff:
      "Requires reliable jurisdiction detection and separate behaviour to test and maintain.",
    effort: "Medium",
  },
  {
    id: "segregation",
    name: "Regional data and process segregation",
    how: "Run separate storage or processing for each jurisdiction so each requirement governs only its own environment.",
    tradeOff:
      "Higher infrastructure cost; cross-border flows between environments must be reviewed.",
    effort: "High",
  },
  {
    id: "consent-gating",
    name: "Product scoping or feature gating",
    how: "Disable or limit the affected feature in one jurisdiction until the conflict is resolved.",
    tradeOff: "Reduces product availability; does not resolve the underlying conflict.",
    effort: "Low",
  },
  {
    id: "legal-review",
    name: "Escalate for qualified legal review",
    how: "Obtain advice on scope, exceptions, definitions and which requirement prevails before implementing.",
    tradeOff: "Slower, but required: opposite mandatory wording may not be solvable technically.",
    effort: "Low",
  },
];

export const workflowSteps = [
  "Detect conflict",
  "Review exact evidence",
  "Choose approach",
  "Legal review",
  "Implement controls",
  "Monitor amendments",
] as const;
