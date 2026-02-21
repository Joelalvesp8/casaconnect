
import { UserRole } from '@prisma/client'

export const ROLE_PERMISSIONS = {
  DIRETOR: [
    'create_user',
    'edit_user', 
    'delete_user',
    'view_users',
    'create_campaign',
    'edit_campaign',
    'delete_campaign',
    'view_campaigns',
    'execute_campaign',
    'pause_campaign',
    'view_reports',
    'export_reports',
    'manage_credentials',
    'view_audit_logs',
    'manage_system_configs'
  ],
  COORDENADOR: [
    'create_campaign',
    'edit_campaign',
    'delete_campaign',
    'view_campaigns', 
    'execute_campaign',
    'pause_campaign',
    'view_reports',
    'export_reports',
    'manage_contact_lists'
  ],
  SUPERVISOR: [
    'execute_campaign',
    'pause_campaign', 
    'view_campaigns',
    'view_reports',
    'manage_contact_lists',
    'monitor_campaigns'
  ],
  AGENTE: [
    'view_campaigns',
    'view_reports'
  ]
}

export function hasPermission(userRole: UserRole, permission: string): boolean {
  return ROLE_PERMISSIONS[userRole]?.includes?.(permission) ?? false
}

export function canAccessRoute(userRole: UserRole, route: string): boolean {
  const routePermissions: Record<string, string[]> = {
    '/dashboard': ['view_campaigns'],
    '/campaigns': ['view_campaigns'],
    '/campaigns/new': ['create_campaign'],
    '/campaigns/[id]/edit': ['edit_campaign'],
    '/reports': ['view_reports'],
    '/contacts': ['manage_contact_lists'],
    '/users': ['view_users'],
    '/settings': ['manage_system_configs'],
    '/credentials': ['manage_credentials']
  }

  const requiredPermissions = routePermissions[route]
  if (!requiredPermissions) return true

  return requiredPermissions.some(permission => hasPermission(userRole, permission))
}
