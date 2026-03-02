import twilio from "twilio";
import * as nodemailer from "nodemailer";

export async function sendSMS(to: string, body: string) {
  if (!process.env.TWILIO_SID || !process.env.TWILIO_AUTH_TOKEN) {
    console.log(`[SMS Bypassed] Missing Twilio credentials. Would have sent: "${body}" to ${to}`);
    return;
  }
  const client = twilio(process.env.TWILIO_SID, process.env.TWILIO_AUTH_TOKEN);
  await client.messages.create({ from: process.env.TWILIO_NUMBER, to, body });
  console.log(`SMS sent to ${to}`);
}

export async function sendEmail(to: string, subject: string, body: string) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn(`[Email Bypassed] Missing Email credentials. Would have sent to ${to}`);
    return;
  }

  const targetEmail = to;

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });

  await transporter.sendMail({ from: process.env.EMAIL_USER, to: targetEmail, subject, text: body });
  console.log(`Email sent to ${targetEmail}`);
}