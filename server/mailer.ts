import nodemailer from "nodemailer";
import type { MailServerConfig } from "./serverConfig.js";

// Sends the one email the app needs: a link to choose a new password.

interface PasswordResetEmail {
    toAddress: string;
    personName: string;
    resetUrl: string;
}

export function buildPasswordResetText(email: PasswordResetEmail): string {
    const greeting = email.personName.length > 0 ? `Hi ${email.personName},` : "Hi,";
    return [
        greeting,
        "",
        `Someone asked to reset the password for the NPL Trainer account ${email.toAddress}.`,
        "To choose a new password, open this link within the next hour:",
        "",
        email.resetUrl,
        "",
        "If you didn't ask for this, ignore this email and your password stays the same.",
    ].join("\n");
}

export async function sendPasswordResetEmail(mailServer: MailServerConfig, email: PasswordResetEmail): Promise<void> {
    const transport = nodemailer.createTransport({
        host: mailServer.host,
        port: mailServer.port,
        secure: mailServer.port === 465,
        auth: {
            user: mailServer.user,
            pass: mailServer.password,
        },
    });
    await transport.sendMail({
        from: mailServer.fromAddress,
        to: email.toAddress,
        subject: "Reset your NPL Trainer password",
        text: buildPasswordResetText(email),
    });
}
