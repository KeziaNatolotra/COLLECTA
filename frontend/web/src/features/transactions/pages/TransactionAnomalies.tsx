import ResourcePage from "@/components/resource/ResourcePage";

export default function TransactionAnomalies() {
  return <ResourcePage title="Anomalies des transactions" endpoint={null} mode="list" basePath="/transactions/anomalies" />;
}