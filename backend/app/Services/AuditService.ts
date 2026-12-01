import AuditLog from 'App/Models/AuditLog'

export default class AuditService {
  public static async log(params: {
    actorId?: number | null
    action: string
    entityType?: string
    entityId?: number
    metadata?: Record<string, unknown>
    ipAddress?: string | null
  }) {
    await AuditLog.create({
      actorId: params.actorId ?? null,
      action: params.action,
      entityType: params.entityType ?? null,
      entityId: params.entityId ?? null,
      metadata: params.metadata ?? null,
      ipAddress: params.ipAddress ?? null,
    })
  }
}
