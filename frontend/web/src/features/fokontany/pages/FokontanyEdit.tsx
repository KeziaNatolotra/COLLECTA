import ResourcePage from "@/components/resource/ResourcePage";

export default function FokontanyEdit() {
  return <ResourcePage title="Modification du fokontany" endpoint="/api/fokontany" mode="edit" basePath="/fokontany" />;
}
