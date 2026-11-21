import ResourcePage from "@/components/resource/ResourcePage";

export default function TaxReport() {
  return <ResourcePage title="Rapport des taxes" endpoint="/api/reports/taxes" mode="list" basePath="/rapports/taxes" collectionKey="data" exportUrl="/api/reports/taxes/export" />;
}
