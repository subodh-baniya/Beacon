import db from "../../config/db.connect.js";
import { projects } from "../../db/schema/projects.schema.js";
import { eq } from "drizzle-orm";

export const createProject = async (project: any) => {
    return db.insert(projects).values({
        name: project.name,
        description: project.description,
        ownerId: project.ownerId,
    });
}

export const getAllProjects = async () => {
    return db.select().from(projects);
}

export const getProjectById = async (id: string) => {
    return db.select().from(projects).where(eq(projects.id, id));
}

export const updateProject = async (id: string, project: any) => {
    return db.update(projects).set({
        name: project.name,
        description: project.description,
    }).where(eq(projects.id, id));
}

export const deleteProject = async (id: string) => {
    return db.delete(projects).where(eq(projects.id, id));
}

export const getProjectsByOwnerId = async (ownerId: string) => {
    return db.select().from(projects).where(eq(projects.ownerId, ownerId));
}

