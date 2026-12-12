import { Invitationservice } from "../invitations/invitation.service.js";
import { ProjectService } from "../project/project.service.js";
import { listVisibleGoogleConnectionsForProjects } from "../../integration/services/google.services.access.js";

export async function getDashboardData(userId: string, email: string) {
  const projects = await ProjectService.getProjectsForMember(userId);
  const projectIds = projects.map((project) => project.id);
  const [invitations, connections] = await Promise.all([
    Invitationservice.getInvitationsForEmail(email.toLowerCase()),
    listVisibleGoogleConnectionsForProjects(projectIds, userId),
  ]);
  const now = new Date();
  const pendingInvitationCount = invitations.filter((invitation) =>
    invitation.status === "pending" && invitation.expiresAt > now,
  ).length;
  const connectedIntegrationCount = connections
    .filter((connection) => connection.status === "connected")
    .reduce((total, connection) => total + connection.purposes.length, 0);

  return {
    totalProjects: projects.length,
    recentProjects: projects.slice(0, 5),
    pendingInvitationCount,
    connectedIntegrationCount,
  };
}
