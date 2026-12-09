// Sites = blocks of each project (from the project.sites count). No new dummy data:
// stage/health from the project, workers and open issues from existing data.
import type { Site } from "@/types";
import { projects } from "./projects";
import { getProjectStages, getProjectTeam } from "./project-details";
import { issues } from "./issues";
import { presentCount } from "./workforce";

// Each block's progress differs slightly from the project (deterministic)
const offsets = [4, -6, 8, -3, 1];
const clamp = (v: number) => Math.min(Math.max(Math.round(v), 5), 98);

export const sites: Site[] = projects.flatMap((p) => {
  const stages = getProjectStages(p);
  const engineer = getProjectTeam(p)[2].name;
  const workers = presentCount(p.id);

  return Array.from({ length: p.sites }, (_, k) => {
    const letter = "ABCDE"[k];
    const stageProgress = clamp(p.stageProgress + offsets[k]);
    return {
      id: `${p.id}-${letter.toLowerCase()}`,
      name: `Block ${letter}`,
      projectId: p.id,
      projectName: p.name,
      area: p.area,
      stage: p.stage,
      stageProgress,
      progress: clamp(p.progress + offsets[k] / 4),
      health: p.health,
      engineer,
      // Workers split equally (the total equals the project's present workers)
      workersToday: Math.floor(workers / p.sites) + (k < workers % p.sites ? 1 : 0),
      openIssues: issues.filter((i) => i.projectId === p.id && i.status === "open" && i.location.startsWith(`Block ${letter},`)).length,
      stages: stages.map((s) => ({
        name: s.name,
        color: s.color,
        status: s.status,
        progress: s.status === "in-progress" ? stageProgress : s.progress,
        plannedEnd: s.plannedEnd,
      })),
    };
  });
});
