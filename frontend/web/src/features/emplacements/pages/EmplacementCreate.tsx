import ResourcePage from "@/components/resource/ResourcePage";

export default function EmplacementCreate() {
  return <ResourcePage title="Emplacement" endpoint="/api/emplacements" mode="create" basePath="/emplacements" />;
}
