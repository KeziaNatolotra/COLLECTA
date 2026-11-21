import ResourcePage from "@/components/resource/ResourcePage";

export default function Emplacement() {
  return <ResourcePage title="Emplacements" endpoint="/api/emplacements" mode="list" basePath="/emplacements" />;
}
