/**
 * @watersync/shared — Auth Validation Schemas
 *
 * Zod schemas for authentication-related inputs.
 */

import { z } from 'zod';

// ============================================
// Login
// ============================================
export const LoginSchema = z.object({
  username: z.string()
    .min(3, 'اسم المستخدم يجب أن يكون 3 أحرف على الأقل')
    .max(50),
  password: z.string()
    .min(6, 'كلمة المرور يجب أن تكون 6 أحرف على الأقل'),
});

// ============================================
// Create Driver Account (by NGO)
// ============================================
export const CreateDriverSchema = z.object({
  full_name: z.string()
    .min(2, 'الاسم مطلوب')
    .max(100),
  phone: z.string()
    .min(8, 'رقم الهاتف غير صالح')
    .max(20),
  username: z.string()
    .min(3, 'اسم المستخدم يجب أن يكون 3 أحرف على الأقل')
    .max(50)
    .regex(/^[a-zA-Z0-9_]+$/, 'اسم المستخدم يجب أن يحتوي على أحرف وأرقام فقط'),
  password: z.string()
    .min(6, 'كلمة المرور يجب أن تكون 6 أحرف على الأقل'),
  truck_plate: z.string().max(20).optional(),
  truck_capacity: z.number().int().min(1).default(15),
});

// ============================================
// Create Organization (NGO Application)
// ============================================
export const CreateOrganizationSchema = z.object({
  name: z.string()
    .min(2, 'اسم المؤسسة مطلوب')
    .max(200),
  contact_phone: z.string()
    .min(8, 'رقم التواصل غير صالح')
    .max(20),
  contact_name: z.string()
    .min(2, 'اسم جهة الاتصال مطلوب')
    .max(100),
  operating_area: z.string().max(200).optional(),
});
