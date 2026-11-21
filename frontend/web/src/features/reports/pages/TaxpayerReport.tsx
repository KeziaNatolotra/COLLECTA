import ResourcePage from "@/components/resource/ResourcePage";

export default function TaxpayerReport() {
  return <ResourcePage title="Rapport des contribuables" endpoint="/api/reports/taxpayers" mode="list" basePath="/rapports/contribuables" collectionKey="data" exportUrl="/api/reports/taxpayers/export" />;
}
