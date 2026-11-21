import ResourcePage from "@/components/resource/ResourcePage";

export default function EmplacementEdit() {
  return <ResourcePage title="Modification de l'emplacement" endpoint="/api/emplacements" mode="edit" basePath="/emplacements" />;
}
