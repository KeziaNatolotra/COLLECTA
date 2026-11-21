import ResourcePage from "@/components/resource/ResourcePage";

export default function AgentReport() {
  return <ResourcePage title="Rapport des agents" endpoint="/api/reports/agents" mode="list" basePath="/rapports/agents" collectionKey="data" exportUrl="/api/reports/agents/export" />;
}
