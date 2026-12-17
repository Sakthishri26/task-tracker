
import { api } from "@/lib/api";

export const downloadHealthReportPdf = async (
  projectId?: string
): Promise<void> => {
  try {
    const response = await api.get(
      "/projects/health-report/pdf",
      {
        params: projectId ? { projectId } : {},
        responseType: "blob",
      }
    );

    const blob = new Blob(
      [response.data],
      { type: "application/pdf" }
    );

    const url = window.URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = projectId
      ? `project-health-${projectId}.pdf`
      : "project-health-report.pdf";

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

    window.setTimeout(() => window.URL.revokeObjectURL(url), 0);

  } catch (error) {
    console.error("PDF download failed:", error);
    throw error;
  }
};
