import express from 'express';
import { body, validationResult } from 'express-validator';
import nodemailer from 'nodemailer';
import mongoose from 'mongoose';
import Contact from '../models/Contact.js';

const router = express.Router();

const isPlaceholder = (val) =>
  !val || val.includes('your.') || val.includes('placeholder') || val.includes('example');

const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: process.env.EMAIL_PORT || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Name is required').escape(),
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('subject').trim().notEmpty().withMessage('Subject is required').escape(),
    body('message').trim().notEmpty().withMessage('Message is required').escape()
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { name, email, subject, message } = req.body;

      if (mongoose.connection.readyState === 1) {
        const contact = new Contact({ name, email, subject, message });
        await contact.save();
      } else {
        console.warn('[Contact] MongoDB not connected. Skipping database save.');
      }

      const receiverEmail = 'abdulrhmanapodeep@gmail.com';

      if (!isPlaceholder(process.env.EMAIL_USER) && !isPlaceholder(process.env.EMAIL_PASS)) {
        try {
          const transporter = createTransporter();
          const mailOptions = {
            from: `"Portfolio Contact" <${process.env.EMAIL_USER}>`,
            to: receiverEmail,
            replyTo: email,
            subject: `New Contact Form Submission: ${subject}`,
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
                <h2 style="color: #7C3AED;">New Message from Portfolio</h2>
                <p><strong>Name:</strong> ${name}</p>
                <p><strong>Email:</strong> ${email}</p>
                <p><strong>Subject:</strong> ${subject}</p>
                <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 20px 0;" />
                <p><strong>Message:</strong></p>
                <p style="background: #f8f9fa; padding: 15px; border-radius: 6px;">${message}</p>
                <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 20px 0;" />
                <p style="color: #666; font-size: 12px;">Sent from Portfolio Website on ${new Date().toLocaleString()}</p>
              </div>
            `
          };
          await transporter.sendMail(mailOptions);
        } catch (mailErr) {
          console.error('[Contact] Email send failed:', mailErr.message);
        }
      } else {
        console.warn('[Contact] EMAIL_USER or EMAIL_PASS not configured. Skipping email notification.');
      }

      res.status(201).json({
        success: true,
        message: 'Message sent successfully! I will get back to you soon.'
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
