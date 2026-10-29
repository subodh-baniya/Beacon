import { ProjectService } from "../../modules/project/project.service.js";
import { apiResponse } from "../../utils/apiResponse.js";
import { asyncHandler } from "../../utils/asynchandler.js";

export const  createProject =  asyncHandler(async (req: any, res: any) => {
    const ownerId = req.user?.userId;
    if (!ownerId) {
        return apiResponse(res, 400, "Missing required field: ownerId");
    }
    const project = req.body;
    project.ownerId = ownerId;
    if (!project.name || !project.description || !project.ownerId) {
      return  apiResponse(res, 400, "Missing required fields: name, description, ownerId");
    }

    const newProject = await ProjectService.createProject(project);
    if (!newProject) {
        return apiResponse(res, 500, "Failed to create project");
    }
    return apiResponse(res, 201, "Project created successfully", newProject);

})

export const getProjectById = asyncHandler(async (req: any, res: any) => {
    const { id } = req.body;
    const project = await ProjectService.getProjectById(id);
    if (!project) {
        return apiResponse(res, 404, "Project not found");
    }
    return apiResponse(res, 200, "Project found", project);
});

export const updateProject = asyncHandler(async (req: any, res: any) => {
    const project = req.body; 
    const ownerId = req.user?.userId;  

     if (!project.id) { 
        return apiResponse(res, 400, "Missing required id");
    }

    const existingProject = await ProjectService.getProjectById(project.id);
    if (!existingProject) {
        return apiResponse(res, 404, "Project not found");
    }

    if(!project.name && !project.description) {
        return apiResponse(res, 400, "At least one field (name or description) must be provided for update");
    }

    if (!project.name) {
        project.name = existingProject.projects.name;
    }

    if (!project.description) {
        project.description = existingProject.projects.description;
    }

    const updatedProject = await ProjectService.updateProject(project, ownerId);
    if (!updatedProject) {
        return apiResponse(res, 404, "Project not found");
    }
    return apiResponse(res, 200, "Project updated successfully", updatedProject);
});

export const deleteProject = asyncHandler(async (req: any, res: any) => {
    const { id } = req.body;
    const ownerId = req.user?.userId;
    const deletedProject = await ProjectService.deleteProject(id, ownerId);
    if (!deletedProject) {
        return apiResponse(res, 404, "Project not found");
    }
    return apiResponse(res, 200, "Project deleted successfully", deletedProject);
})

export const getProjectsByOwnerId = asyncHandler(async (req: any, res: any) => {
    const {userId} = req.body;
    console.log('Owner ID:', userId);
    if (!userId) {
        return apiResponse(res, 400, "Missing required field: ownerId");
    }
    const projects = await ProjectService.getProjectsByOwnerId(userId);
    if (!projects) {
        return apiResponse(res, 404, "No projects found for the given ownerId");
    }
    return apiResponse(res, 200, "Projects found", projects);
});

export const addMemberToProject = asyncHandler(async (req: any, res: any) => {
    const projectMember = req.body;
    if (!projectMember.projectId || !projectMember.memberUserId || !projectMember.role) {
        return apiResponse(res, 400, "Missing required fields: projectId, memberUserId, role");
    }
    const newMember = await ProjectService.addMemberToProject(projectMember);
    if (!newMember) {
        return apiResponse(res, 500, "Failed to add member to project");
    }
    return apiResponse(res, 201, "Member added to project successfully", newMember);
});

export const getProjectMembers = asyncHandler(async (req: any, res: any) => {
    const { projectId } = req.body;
    if (!projectId) {
        return apiResponse(res, 400, "Missing required field: projectId");
    }
    const members = await ProjectService.getProjectMembers(projectId);
    if (!members) {
        return apiResponse(res, 404, "No members found for the given projectId");
    }
    return apiResponse(res, 200, "Members found", members);
});

export const removeMemberFromProject = asyncHandler(async (req: any, res: any) => {
    const { projectId, memberUserId } = req.body;
    if (!projectId || !memberUserId) {
        return apiResponse(res, 400, "Missing required fields: projectId, memberUserId");
    }
    const removedMember = await ProjectService.removeMemberFromProject(projectId, memberUserId);
    if (!removedMember) {
        return apiResponse(res, 404, "Member not found in the project");
    }
    return apiResponse(res, 200, "Member removed from project successfully", removedMember);
});

export const updateProjectMemberRole = asyncHandler(async (req: any, res: any) => {
    const { projectId, memberUserId, newRole } = req.body;
    const ownerId = req.user?.userId;
    if (!projectId || !memberUserId || !newRole) {
        return apiResponse(res, 400, "Missing required fields: projectId, memberUserId, newRole");
    }

    const existingProject = await ProjectService.getProjectById(projectId);
    if (!existingProject) {
        return apiResponse(res, 404, "Project not found");
    }
    if (existingProject.projects.ownerId !== ownerId) {
        return apiResponse(res, 403, "You are not authorized to update member roles for this project");
    }
    const updatedMember = await ProjectService.updateProjectMemberRole(projectId, memberUserId, newRole);
    if (!updatedMember) {
        return apiResponse(res, 404, "Member not found in the project");
    }
    return apiResponse(res, 200, "Member role updated successfully", updatedMember);
});