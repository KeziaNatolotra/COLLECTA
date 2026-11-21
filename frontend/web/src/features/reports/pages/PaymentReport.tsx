import ResourcePage from "@/components/resource/ResourcePage";

export default function PaymentReport() {
  return (
    <ResourcePage
      title="Paiements et transactions Mobile Money"
      endpoint="/api/reports/payments"
      mode="list"
      basePath="/rapports/paiements"
      collectionKey="data"
      exportUrl="/api/reports/payments/export"
    />
  );
}
