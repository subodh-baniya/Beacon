import { Router } from "express";
import { addMemberToProject, createProject, deleteProject, getProjectById, getProjectMembers, getProjectsByOwnerId, removeMemberFromProject, updateProject, updateProjectMemberRole} from "../controller/projects.controller.js";
import  authenticate  from "../../middleware/auth.middleware.js";

export const projectsRouter = Router();

projectsRouter.post("/create-project", authenticate, createProject);
projectsRouter.get("/get-project-by-id", getProjectById);
projectsRouter.put("/update-project", authenticate, updateProject);
projectsRouter.delete("/delete-project", authenticate, deleteProject);
projectsRouter.post("/get-projects-by-owner-id", getProjectsByOwnerId);
projectsRouter.post("/add-member-to-project", authenticate, addMemberToProject);
projectsRouter.post("/get-project-members", getProjectMembers);
projectsRouter.delete("/remove-member-from-project", authenticate, removeMemberFromProject);   
projectsRouter.put("/update-project-member-role", authenticate, updateProjectMemberRole);
