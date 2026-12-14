import type { MemberUser } from '../components/AuthModal';
import type { CourseItem } from '../data/catalog';

export const UPGRADE_FULL_ACCESS_URL = 'https://lynk.id/radenadigital/5027j74wv0qd';
export const WHATSAPP_CONTACT_NUMBER = '6285811391953';

export const FREE_PRODUCT_SECTION_IDS = new Set(['portofolio', 'referensi', 'ai']);

export function isProductSectionFree(sectionId: string): boolean {
  return FREE_PRODUCT_SECTION_IDS.has(sectionId);
}

export function isCourseFree(course: CourseItem): boolean {
  return course.title.toLowerCase().includes('editing tiktok');
}

export function canAccessCourse(
  course: CourseItem,
  member: MemberUser | null,
  hasFullAccess: boolean
): boolean {
  if (!member) return false;
  if (hasFullAccess) return true;
  return isCourseFree(course);
}

export function canAccessProductSection(
  sectionId: string,
  member: MemberUser | null,
  hasFullAccess: boolean
): boolean {
  if (!member) return false;
  if (hasFullAccess) return true;
  return isProductSectionFree(sectionId);
}
