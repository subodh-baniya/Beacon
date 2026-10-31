import nodemailer from "nodemailer";

type InvitationEmailInput = {
    email: string;
    projectName: string;
    invitationId: string;
    token: string;
    expiresAt: Date;
};

type InvitationAcceptedEmailInput = {
    email: string;
    projectName: string;
};

const getTransporter = () => {
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT);
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!host || !Number.isInteger(port) || !user || !pass) {
        throw new Error("SMTP configuration is incomplete");
    }

    return nodemailer.createTransport({
        host,
        port,
        secure: process.env.SMTP_SECURE === "true",
        auth: { user, pass },
    });
};

const getSender = () => {
    const sender = process.env.EMAIL_FROM ?? process.env.SMTP_USER;
    if (!sender) {
        throw new Error("Email sender is not configured");
    }
    return sender;
};

const getClientUrl = () => {
    const clientUrl = process.env.CLIENT_URL;
    if (!clientUrl) {
        throw new Error("CLIENT_URL is not configured");
    }
    return clientUrl.replace(/\/$/, "");
};

export const EmailService = {
    async sendInvitationEmail({
        email,
        projectName,
        invitationId,
        token,
        expiresAt,
    }: InvitationEmailInput) {
        const invitationUrl = new URL("/invitations/accept", `${getClientUrl()}/`);
        invitationUrl.searchParams.set("invitationId", invitationId);
        invitationUrl.searchParams.set("token", token);

        await getTransporter().sendMail({
            from: getSender(),
            to: email,
            subject: `You have been invited to join ${projectName}`,
            text: [
                `You have been invited to join the project "${projectName}".`,
                `Accept your invitation: ${invitationUrl.toString()}`,
                `This invitation expires on ${expiresAt.toISOString()}.`,
            ].join("\n\n"),
            html: `
                <p>You have been invited to join the project <strong>${projectName}</strong>.</p>
                <p><a href="${invitationUrl.toString()}">Accept invitation</a></p>
                <p>This invitation expires on ${expiresAt.toISOString()}.</p>
            `,
        });
    },

    async sendInvitationAcceptedEmail({
        email,
        projectName,
    }: InvitationAcceptedEmailInput) {
        await getTransporter().sendMail({
            from: getSender(),
            to: email,
            subject: "Invitation accepted",
            text: `Your invitation for project "${projectName}" was accepted.`,
            html: `<p>Your invitation for project <strong>${projectName}</strong> was accepted.</p>`,
        });
    },
};
