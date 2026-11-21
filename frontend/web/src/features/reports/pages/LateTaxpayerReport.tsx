import ResourcePage from "@/components/resource/ResourcePage";

export default function LateTaxpayerReport() {
  return <ResourcePage title="Obligations en retard" endpoint="/api/reports/late-taxpayers" mode="list" basePath="/rapports/retards" collectionKey="data" exportUrl="/api/reports/late-taxpayers/export" />;
}
