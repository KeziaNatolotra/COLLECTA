import ResourcePage from "@/components/resource/ResourcePage";

export default function ZoneCreate() {
  return <ResourcePage title="Zone" endpoint="/api/zones" mode="create" basePath="/zones" />;
}
