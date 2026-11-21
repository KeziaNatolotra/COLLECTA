import ResourcePage from "@/components/resource/ResourcePage";

export default function QRCode() {
  return <ResourcePage title="Codes QR" endpoint="/api/qr-codes" mode="list" basePath="/qr" createPermission="qr.generate" />;
}