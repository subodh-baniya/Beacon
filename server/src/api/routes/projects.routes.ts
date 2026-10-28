import { Router } from "express";
import { addMemberToProject, createProject, deleteProject, getProjectById, getProjectMembers, getProjectsByOwnerId, removeMemberFromProject, updateProject} from "../controller/projects.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";

export const projectsRouter = Router();

projectsRouter.post("/create-project", authenticate, createProject);
projectsRouter.get("/get-project-by-id", authenticate, getProjectById);
projectsRouter.put("/update-project", authenticate, updateProject);
projectsRouter.delete("/delete-project", authenticate, deleteProject);
projectsRouter.get("/get-projects-by-owner-id", authenticate, getProjectsByOwnerId);
projectsRouter.post("/add-member-to-project", authenticate, addMemberToProject);
projectsRouter.get("/get-project-members", authenticate, getProjectMembers);
projectsRouter.delete("/remove-member-from-project", authenticate, removeMemberFromProject);   
