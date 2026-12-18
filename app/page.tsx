import { Banner } from "./banner";
import { TechStacks } from "./tech-stacks";
// import { Agent } from "./agent";
import { OPanel } from "./opanel";
import { ProjectsTable } from "./projects-table";
import { Comments } from "@/components/comments";
import Calcium from "./calcium";

export default function Home() {
  return (
    <div className="page-padding pb-10 flex flex-col gap-20 overflow-y-auto overflow-x-hidden [&_span]:font-light">
      {/* Header */}
      <Banner />

      {/* Tech Stacks */}
      <TechStacks />

      {/* AI Agent Section */}
      {/* <Agent /> */}

      {/* OPanel Section */}
      <OPanel />

      {/* Calcium Section */}
      <Calcium />

      {/* Projects */}
      <ProjectsTable />

      <Comments thread="homepage" title="留言板" />
    </div>
  );
}
