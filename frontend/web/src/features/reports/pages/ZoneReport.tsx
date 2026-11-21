import ResourcePage from "@/components/resource/ResourcePage";

export default function ZoneReport() {
  return <ResourcePage title="Rapport par zone" endpoint="/api/reports/zones" mode="list" basePath="/rapports/zones" collectionKey="data" exportUrl="/api/reports/zones/export" />;
}
