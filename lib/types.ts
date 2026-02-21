
import { UserRole, CampaignType, CampaignStatus, ScheduleType } from '@prisma/client'

export interface User {
  id: string
  email: string
  name: string
  role: UserRole
  phone?: string
  profileImage?: string
  isActive: boolean
  lastLogin?: Date
  createdAt: Date
  updatedAt: Date
}

export interface Campaign {
  id: string
  title: string
  publicoAlvo: string
  description?: string
  type: CampaignType
  status: CampaignStatus
  scheduleType: ScheduleType
  scheduledDate?: Date
  dispatchRate: number
  totalContacts: number
  sentCount: number
  deliveredCount: number
  failedCount: number
  pendingCount: number
  successRate: number
  createdAt: Date
  updatedAt: Date
  createdBy: User
  contactList?: ContactList
}

export interface ContactList {
  id: string
  name: string
  description?: string
  type: CampaignType
  totalCount: number
  validCount: number
  fileName?: string
  cloudStoragePath?: string
  createdAt: Date
  updatedAt: Date
  contacts?: Contact[]
}

export interface Contact {
  id: string
  name: string
  email?: string
  phone?: string
  isValid: boolean
  validationError?: string
  metadata?: any
  createdAt: Date
}

export interface CampaignFormData {
  title: string
  publicoAlvo: string
  description?: string
  type: CampaignType
  scheduleType: ScheduleType
  scheduledDate?: Date | string
  dispatchRate: number
  emailSubject?: string
  emailBody?: string
  senderName?: string
  whatsappMessage?: string
  contactListId?: string
}

export interface DashboardStats {
  totalCampaigns: number
  activeCampaigns: number
  totalDispatches: number
  averageSuccessRate: number
  monthlyGrowth: number
  weeklyStats: {
    campaigns: number
    dispatches: number
  }[]
}
