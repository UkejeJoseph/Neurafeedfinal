import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS, // the app password, not your main password
  },
});

export async function sendEmail(to: string, subject: string, htmlBody: string) {
  const info = await transporter.sendMail({
    from: `"NeuraFeed" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html: htmlBody,
  });
  return info;
}
