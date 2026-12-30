export type ProjectShareCopy = {
  sectionTitle: string;
  description: string;
  emailLabel: string;
  emailPlaceholder: string;
};

export function getProjectShareCopy(
  isContractorProject: boolean
): ProjectShareCopy {
  if (isContractorProject) {
    return {
      sectionTitle: "Share with a homeowner",
      description:
        "Homeowners can review your scope, suggest changes and see your estimate.",
      emailLabel: "Send to a homeowner's email address",
      emailPlaceholder: "homeowner@example.com",
    };
  }

  return {
    sectionTitle: "Share with a contractor",
    description:
      "Contractors can review your scope, suggest changes and send you an estimate.",
    emailLabel: "Send to a contractor's email address",
    emailPlaceholder: "contractor@example.com",
  };
}
