import ResourcePage from "@/components/resource/ResourcePage";

export default function ZoneEdit() {
  return <ResourcePage title="Modification de la zone" endpoint="/api/zones" mode="edit" basePath="/zones" />;
}
