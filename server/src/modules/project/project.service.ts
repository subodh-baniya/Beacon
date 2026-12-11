import db from "../../config/db.connect.js";
import {
    addMemberToProject,
    createProject,
    deleteProject,
    getProjectById,
    getProjectMembers,
    getProjectMembersWithUsers,
    getProjectOverviewForMember,
    getProjectsByOwnerId,
    getProjectsForMember,
    removeMemberFromProject,
    updateMemberRole,
    updateProject,
} from "./projects.repositary.js";

export class ProjectService {
    static async createProject(project: any) {
        return createProject(project);
    }

    static async getProjectById(id: string) {
        const [project] = await getProjectById(id);
        return project;
    }

    static async updateProject(project: any, ownerId: string) {
        return updateProject(project, ownerId);
    }

    static async deleteProject(id: string, ownerId: string) {
        return deleteProject(id, ownerId);
    }

    static async getProjectsByOwnerId(ownerId: string) {
        return getProjectsByOwnerId(ownerId);
    }

    static async addMemberToProject(projectMember: any) {
        return db.transaction((tx) => addMemberToProject(tx, projectMember));
    }

    static async getProjectMembers(projectId: string) {
        return getProjectMembers(projectId);
    }

    static async getProjectMembersWithUsers(projectId: string) {
        return getProjectMembersWithUsers(projectId);
    }

    static async getProjectOverviewForMember(projectId: string, userId: string) {
        const [overview] = await getProjectOverviewForMember(projectId, userId);
        return overview ?? null;
    }

    static async getProjectsForMember(userId: string) {
        return getProjectsForMember(userId);
    }

    static async removeMemberFromProject(projectId: string, memberUserId: string) {
        return removeMemberFromProject(projectId, memberUserId);
    }

    static async updateProjectMemberRole(projectId: string, memberUserId: string, newRole: "owner" | "member" | "supervisor") {
        return updateMemberRole(projectId, memberUserId, newRole);
    }
}
