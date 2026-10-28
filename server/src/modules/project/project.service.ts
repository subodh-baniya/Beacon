import { addMemberToProject, createProject, deleteProject, getProjectById,getProjectMembers,getProjectsByOwnerId,removeMemberFromProject,updateProject } from "./projects.repositary.js";


export class ProjectService {

    static async createProject(project: any) {
        const newProject = await createProject(project);
        return newProject;
    }

    static async getProjectById(id: string) {
        const project = await getProjectById(id);
        return project;
    }

    static async updateProject(id: string, project: any) {
        const updatedProject = await updateProject(id, project);
        return updatedProject;
    }

    static async deleteProject(id: string) {
        const deletedProject = await deleteProject(id);
        return deletedProject;
    }
    static async getProjectsByOwnerId(ownerId: string) {
        const projects = await getProjectsByOwnerId(ownerId);
        return projects;
    }

    static async addMemberToProject(projectMember: any) {
        const newMember = await addMemberToProject(projectMember);
        return newMember;
    }

    static async getProjectMembers(projectId: string) {
        const members = await getProjectMembers(projectId);
        return members;
    }

    static async removeMemberFromProject(projectId: string, memberUserId: string) {
        const removedMember = await removeMemberFromProject(projectId, memberUserId);
        return removedMember;
    }


}