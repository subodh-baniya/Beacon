import { addMemberToProject, createProject, deleteProject, getProjectById,getProjectsByOwnerId,updateProject } from "./projects.repositary.js";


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



}