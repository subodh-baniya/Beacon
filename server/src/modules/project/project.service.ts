import db from "../../config/db.connect.js";
import { addMemberToProject, createProject, deleteProject, getProjectById,getProjectMembers,getProjectsByOwnerId,removeMemberFromProject,updateProject ,updateMemberRole} from "./projects.repositary.js";


export class ProjectService {

    static async createProject(project: any) {
        const newProject = await createProject(project);
        console.log('New project created in service:', newProject);
        return newProject;
    }

    static async getProjectById(id: string) {
        const project = await getProjectById(id);
        return project[0];
    }

    static async updateProject(project: any, ownerId: string) {
        const updatedProject = await updateProject(project, ownerId);
        return updatedProject;
    }

    static async deleteProject(id: string, ownerId: string) {
        const deletedProject = await deleteProject(id, ownerId);
        return deletedProject;
    }
    static async getProjectsByOwnerId(ownerId: string) {
        const projects = await getProjectsByOwnerId(ownerId);
        return projects;
    }

    static async addMemberToProject(projectMember: any) { // this is only for now but be removed later and will be handled by invitation service
        return await db.transaction(async (tx) => {
        const newMember = await addMemberToProject(tx,projectMember);
        return newMember;
    })}

    static async getProjectMembers(projectId: string) {
        const members = await getProjectMembers(projectId);
        return members;
    }

    static async removeMemberFromProject(projectId: string, memberUserId: string) {
        const removedMember = await removeMemberFromProject(projectId, memberUserId);
        return removedMember;
    }

    static async updateProjectMemberRole(projectId: string, memberUserId: string, newRole: "owner" | "member" | "supervisor") {
        const updatedMember = await updateMemberRole(projectId, memberUserId, newRole);
        return updatedMember;
    }


}