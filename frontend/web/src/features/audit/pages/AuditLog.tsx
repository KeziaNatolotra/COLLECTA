import ResourcePage from "@/components/resource/ResourcePage";

export default function AuditLog() {
  return <ResourcePage title="Journal d'audit" endpoint="/api/audit" mode="list" basePath="/audit" collectionKey="data" />;
}
