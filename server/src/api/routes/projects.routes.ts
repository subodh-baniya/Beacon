import { Router } from "express";
import { addMemberToProject, createProject, deleteProject, getProjectById, getProjectMembers, getProjectsByOwnerId, getProjectsForCurrentUser, getProjectMembersForCurrentUser, getProjectOverview, removeMemberFromProject, updateProject, updateProjectMemberRole} from "../controller/projects.controller.js";
import  authenticate  from "../../middleware/auth.middleware.js";

export const projectsRouter = Router();

projectsRouter.get("/", authenticate, getProjectsForCurrentUser);
projectsRouter.get("/:projectId/overview", authenticate, getProjectOverview);
projectsRouter.get("/:projectId/members", authenticate, getProjectMembersForCurrentUser);

projectsRouter.post("/create-project", authenticate, createProject);
projectsRouter.get("/get-project-by-id", authenticate, getProjectById);
projectsRouter.put("/update-project", authenticate, updateProject);
projectsRouter.delete("/delete-project", authenticate, deleteProject);
projectsRouter.post("/get-projects-by-owner-id", authenticate, getProjectsByOwnerId);
projectsRouter.post("/add-member-to-project", authenticate, addMemberToProject);
projectsRouter.post("/get-project-members", authenticate, getProjectMembers);
projectsRouter.delete("/remove-member-from-project", authenticate, removeMemberFromProject);   
projectsRouter.put("/update-project-member-role", authenticate, updateProjectMemberRole);
