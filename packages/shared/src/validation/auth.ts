/**
 * @watersync/shared — Auth Validation Schemas
 *
 * Zod schemas for authentication-related inputs.
 * Used by both Web Dashboard and Mobile App to validate
 * user input before sending to Supabase.
 *
 * Error messages are in Arabic (AR) for direct display to end users.
 */

import { z } from 'zod';

// ============================================
// Constants
// ============================================
const USERNAME_MIN = 3;
const USERNAME_MAX = 50;
const PASSWORD_MIN = 6;
const PASSWORD_MAX = 128;
const PHONE_MIN = 8;
const PHONE_MAX = 20;

// ============================================
// Login
// ============================================

/** Validates sign-in credentials (username + password) */
export const LoginSchema = z.object({
  username: z.string()
    .min(USERNAME_MIN, `اسم المستخدم يجب أن يكون ${USERNAME_MIN} أحرف على الأقل`)
    .max(USERNAME_MAX, `اسم المستخدم لا يمكن أن يتجاوز ${USERNAME_MAX} حرف`)
    .regex(/^[a-zA-Z0-9_]+$/, 'اسم المستخدم يجب أن يحتوي على أحرف إنجليزية وأرقام فقط'),
  password: z.string()
    .min(PASSWORD_MIN, `كلمة المرور يجب أن تكون ${PASSWORD_MIN} أحرف على الأقل`)
    .max(PASSWORD_MAX, 'كلمة المرور طويلة جداً'),
});

/** Inferred type from LoginSchema */
export type LoginInput = z.infer<typeof LoginSchema>;

// ============================================
// Create Driver Account (by NGO)
// ============================================

/** Validates new driver account data */
export const CreateDriverSchema = z.object({
  full_name: z.string()
    .min(2, 'الاسم الكامل مطلوب')
    .max(100, 'الاسم طويل جداً')
    .trim(),
  phone: z.string()
    .min(PHONE_MIN, 'رقم الهاتف غير صالح')
    .max(PHONE_MAX, 'رقم الهاتف طويل جداً')
    .regex(/^[\d\s+\-()]+$/, 'رقم الهاتف يحتوي على أحرف غير صالحة'),
  username: z.string()
    .min(USERNAME_MIN, `اسم المستخدم يجب أن يكون ${USERNAME_MIN} أحرف على الأقل`)
    .max(USERNAME_MAX, `اسم المستخدم لا يمكن أن يتجاوز ${USERNAME_MAX} حرف`)
    .regex(/^[a-zA-Z0-9_]+$/, 'اسم المستخدم يجب أن يحتوي على أحرف إنجليزية وأرقام فقط'),
  password: z.string()
    .min(PASSWORD_MIN, `كلمة المرور يجب أن تكون ${PASSWORD_MIN} أحرف على الأقل`)
    .max(PASSWORD_MAX, 'كلمة المرور طويلة جداً'),
  truck_plate: z.string()
    .max(20, 'رقم اللوحة طويل جداً')
    .optional(),
  truck_capacity: z.number()
    .int('السعة يجب أن تكون عدد صحيح')
    .min(1, 'السعة يجب أن تكون 1 على الأقل')
    .max(100, 'السعة كبيرة جداً')
    .default(15),
});

/** Inferred type from CreateDriverSchema */
export type CreateDriverInput = z.infer<typeof CreateDriverSchema>;

// ============================================
// Create Organization (NGO Application)
// ============================================

/** Validates new organization (NGO) application data */
export const CreateOrganizationSchema = z.object({
  name: z.string()
    .min(2, 'اسم المؤسسة مطلوب')
    .max(200, 'اسم المؤسسة طويل جداً')
    .trim(),
  contact_phone: z.string()
    .min(PHONE_MIN, 'رقم التواصل غير صالح')
    .max(PHONE_MAX, 'رقم التواصل طويل جداً')
    .regex(/^[\d\s+\-()]+$/, 'رقم الهاتف يحتوي على أحرف غير صالحة'),
  contact_name: z.string()
    .min(2, 'اسم جهة الاتصال مطلوب')
    .max(100, 'الاسم طويل جداً')
    .trim(),
  operating_area: z.string()
    .max(200, 'منطقة العمل طويلة جداً')
    .trim()
    .optional(),
});

/** Inferred type from CreateOrganizationSchema */
export type CreateOrganizationInput = z.infer<typeof CreateOrganizationSchema>;

// ============================================
// Password Change / Reset
// ============================================

/** Validates password change input */
export const ChangePasswordSchema = z.object({
  current_password: z.string()
    .min(1, 'كلمة المرور الحالية مطلوبة'),
  new_password: z.string()
    .min(PASSWORD_MIN, `كلمة المرور الجديدة يجب أن تكون ${PASSWORD_MIN} أحرف على الأقل`)
    .max(PASSWORD_MAX, 'كلمة المرور طويلة جداً'),
  confirm_password: z.string()
    .min(1, 'تأكيد كلمة المرور مطلوب'),
}).refine(
  (data) => data.new_password === data.confirm_password,
  {
    message: 'كلمتا المرور غير متطابقتين',
    path: ['confirm_password'],
  },
);

/** Inferred type from ChangePasswordSchema */
export type ChangePasswordInput = z.infer<typeof ChangePasswordSchema>;
