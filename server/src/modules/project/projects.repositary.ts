import db from "../../config/db.connect.js";
import { projects } from "../../db/schema/projects.schema.js";

export const createProject = async (project: any) => {
    return db.insert(projects).values({
        name: project.name,
        description: project.description,
        ownerId: project.ownerId,
    });
}

