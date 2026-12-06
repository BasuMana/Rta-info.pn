import type { AdminRole } from './types';

export type AdminPermission =
  | 'view_overview'
  | 'manage_investors'
  | 'review_kyc'
  | 'manage_products'
  | 'manage_applications'
  | 'manage_ledger'
  | 'manage_compliance'
  | 'manage_cms'
  | 'publish_research'
  | 'manage_support'
  | 'view_audit_logs';

export const ADMIN_ROLES: AdminRole[] = [
  'Super Administrator',
  'System Administrator',
  'Compliance Officer',
  'KYC Officer',
  'Investment Manager',
  'Portfolio Manager',
  'Research Analyst',
  'Finance Officer',
  'Customer Support',
  'Content Manager',
  'Auditor',
];

const ROLE_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  'Super Administrator': [
    'view_overview',
    'manage_investors',
    'review_kyc',
    'manage_products',
    'manage_applications',
    'manage_ledger',
    'manage_compliance',
    'manage_cms',
    'publish_research',
    'manage_support',
    'view_audit_logs',
  ],
  'System Administrator': [
    'view_overview',
    'manage_investors',
    'manage_products',
    'manage_cms',
    'view_audit_logs',
  ],
  'Compliance Officer': [
    'view_overview',
    'manage_investors',
    'review_kyc',
    'manage_compliance',
    'view_audit_logs',
  ],
  'KYC Officer': ['view_overview', 'manage_investors', 'review_kyc'],
  'Investment Manager': ['view_overview', 'manage_products', 'manage_applications'],
  'Portfolio Manager': ['view_overview', 'manage_investors', 'manage_applications'],
  'Research Analyst': ['view_overview', 'publish_research'],
  'Finance Officer': ['view_overview', 'manage_applications', 'manage_ledger'],
  'Customer Support': ['view_overview', 'manage_investors', 'manage_support'],
  'Content Manager': ['view_overview', 'manage_cms', 'publish_research'],
  Auditor: ['view_overview', 'manage_ledger', 'manage_compliance', 'view_audit_logs'],
};

export function hasAdminPermission(role: AdminRole, permission: AdminPermission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function getRolePermissions(role: AdminRole): AdminPermission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}
