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
    const userId = req.user?.userId;
    if (!id || !userId) return apiResponse(res, 400, "Project ID is required");
    const project = await ProjectService.getProjectById(id);
    if (!project) return apiResponse(res, 404, "Project not found");
    const members = await ProjectService.getProjectMembers(id);
    if (!members.some((member: any) => member.memberUserId === userId)) {
        return apiResponse(res, 403, "You do not have access to this project");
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
    const userId = req.user?.userId;
    if (!userId) return apiResponse(res, 401, "Authentication is required");
    const projects = await ProjectService.getProjectsByOwnerId(userId);
    if (!projects) {
        return apiResponse(res, 404, "No projects found for the given ownerId");
    }
    return apiResponse(res, 200, "Projects found", projects);
});

export const addMemberToProject = asyncHandler(async (req: any, res: any) => {
    const projectMember = req.body;
    const userId = req.user?.userId;
    if (!projectMember.projectId || !projectMember.memberUserId || !projectMember.role) {
        return apiResponse(res, 400, "Missing required fields: projectId, memberUserId, role");
    }
    if (!["member", "supervisor"].includes(projectMember.role)) {
        return apiResponse(res, 400, "New members can only be assigned member or supervisor roles");
    }
    const project = await ProjectService.getProjectById(projectMember.projectId);
    if (!project) return apiResponse(res, 404, "Project not found");
    if (project.projects.ownerId !== userId) {
        return apiResponse(res, 403, "Only the project owner can add members directly");
    }
    const newMember = await ProjectService.addMemberToProject(projectMember);
    if (!newMember) {
        return apiResponse(res, 500, "Failed to add member to project");
    }
    return apiResponse(res, 201, "Member added to project successfully", newMember);
});

export const getProjectMembers = asyncHandler(async (req: any, res: any) => {
    const { projectId } = req.body;
    const userId = req.user?.userId;
    if (!projectId || !userId) return apiResponse(res, 400, "Project ID is required");
    const members = await ProjectService.getProjectMembers(projectId);
    if (!members.some((member: any) => member.memberUserId === userId)) {
        return apiResponse(res, 403, "You do not have access to this project");
    }
    return apiResponse(res, 200, "Members found", members);
});

export const removeMemberFromProject = asyncHandler(async (req: any, res: any) => {
    const { projectId, memberUserId } = req.body;
    const userId = req.user?.userId;
    if (!projectId || !memberUserId) {
        return apiResponse(res, 400, "Missing required fields: projectId, memberUserId");
    }
    const project = await ProjectService.getProjectById(projectId);
    if (!project) return apiResponse(res, 404, "Project not found");
    if (project.projects.ownerId !== userId) {
        return apiResponse(res, 403, "Only the project owner can remove project members");
    }
    if (memberUserId === project.projects.ownerId) {
        return apiResponse(res, 400, "The project owner cannot be removed from the project");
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
    if (!["member", "supervisor"].includes(newRole)) {
        return apiResponse(res, 400, "A member role must be member or supervisor");
    }

    const existingProject = await ProjectService.getProjectById(projectId);
    if (!existingProject) {
        return apiResponse(res, 404, "Project not found");
    }
    if (existingProject.projects.ownerId !== ownerId) {
        return apiResponse(res, 403, "You are not authorized to update member roles for this project");
    }
    if (memberUserId === existingProject.projects.ownerId) {
        return apiResponse(res, 400, "The project owner role cannot be changed");
    }
    const updatedMember = await ProjectService.updateProjectMemberRole(projectId, memberUserId, newRole);
    if (!updatedMember) {
        return apiResponse(res, 404, "Member not found in the project");
    }
    return apiResponse(res, 200, "Member role updated successfully", updatedMember);
});

export const getProjectsForCurrentUser = asyncHandler(async (req: any, res: any) => {
    const userId = req.user?.userId;
    if (!userId) return apiResponse(res, 401, "Authentication is required");

    const projects = await ProjectService.getProjectsForMember(userId);
    return apiResponse(res, 200, "Projects retrieved successfully", projects);
});


export const getProjectMembersForCurrentUser = asyncHandler(async (req: any, res: any) => {
    const userId = req.user?.userId;
    const { projectId } = req.params;
    if (!userId) return apiResponse(res, 401, "Authentication is required");

    const members = await ProjectService.getProjectMembersWithUsers(projectId);
    if (!members.some((member: any) => member.memberUserId === userId)) {
        return apiResponse(res, 403, "You do not have access to this project");
    }
    return apiResponse(res, 200, "Project members retrieved successfully", members);
});


export const getProjectOverview = asyncHandler(async (req: any, res: any) => {
    const userId = req.user?.userId;
    const { projectId } = req.params;
    if (!userId) return apiResponse(res, 401, "Authentication is required");
    const overview = await ProjectService.getProjectOverviewForMember(projectId, userId);
    if (!overview) return apiResponse(res, 404, "Project not found");
    return apiResponse(res, 200, "Project overview retrieved successfully", overview);
});
