import type { MultipartFileContract } from '@ioc:Adonis/Core/BodyParser'
import Database from '@ioc:Adonis/Lucid/Database'
import Application from 'App/Models/Application'
import CandidateProfile from 'App/Models/CandidateProfile'
import CompanyMember from 'App/Models/CompanyMember'
import Resume from 'App/Models/Resume'
import User from 'App/Models/User'
import { serializeResume } from 'App/Helpers/serializers'
import StorageService from 'App/Services/StorageService'
import { createReadStream } from 'fs'

export default class ResumeService {
  public static async list(user: User) {
    const profile = await CandidateProfile.findByOrFail('user_id', user.id)
    const resumes = await Resume.query()
      .where('candidate_profile_id', profile.id)
      .orderBy('is_primary', 'desc')
      .orderBy('created_at', 'desc')
    return resumes.map(serializeResume)
  }

  public static async setPrimary(user: User, id: number) {
    const profile = await CandidateProfile.findByOrFail('user_id', user.id)
    return Database.transaction(async (trx) => {
      const resume = await Resume.query({ client: trx })
        .where('id', id)
        .where('candidate_profile_id', profile.id)
        .firstOrFail()

      await Resume.query({ client: trx })
        .where('candidate_profile_id', profile.id)
        .update({ is_primary: false })

      resume.useTransaction(trx)
      resume.isPrimary = true
      await resume.save()
      return serializeResume(resume)
    })
  }

  public static async primaryId(user: User): Promise<number | null> {
    const profile = await CandidateProfile.findBy('user_id', user.id)
    if (!profile) return null
    const resume = await Resume.query()
      .where('candidate_profile_id', profile.id)
      .where('is_primary', true)
      .first()
    return resume?.id ?? null
  }

  public static async upload(user: User, file: MultipartFileContract) {
    if (!file) {
      throw Object.assign(new Error('Resume file is required'), { status: 422 })
    }
    if (!file.isValid) {
      throw Object.assign(new Error(file.errors.map((e) => e.message).join(', ')), { status: 422 })
    }

    const profile = await CandidateProfile.findByOrFail('user_id', user.id)
    const storageKey = await StorageService.storeResume(file, profile.id)
    const count = await Resume.query().where('candidate_profile_id', profile.id).count('* as total')
    const isFirst = Number(count[0].$extras.total) === 0

    const resume = await Resume.create({
      candidateProfileId: profile.id,
      originalName: file.clientName,
      storageKey,
      mimeType: file.headers['content-type'] || null,
      size: file.size,
      isPrimary: isFirst,
    })

    return serializeResume(resume)
  }

  public static async destroy(user: User, id: number) {
    const profile = await CandidateProfile.findByOrFail('user_id', user.id)
    const resume = await Resume.query()
      .where('id', id)
      .where('candidate_profile_id', profile.id)
      .firstOrFail()
    const wasPrimary = resume.isPrimary
    await StorageService.delete(resume.storageKey)
    await resume.delete()

    if (wasPrimary) {
      const next = await Resume.query()
        .where('candidate_profile_id', profile.id)
        .orderBy('created_at', 'desc')
        .first()
      if (next) {
        next.isPrimary = true
        await next.save()
      }
    }
  }

  public static async authorizeDownload(user: User, resumeId: number) {
    const resume = await Resume.query().where('id', resumeId).preload('candidateProfile').firstOrFail()

    if (user.role === 'admin') {
      return resume
    }

    if (user.role === 'candidate' && resume.candidateProfile.userId === user.id) {
      return resume
    }

    if (user.role === 'recruiter') {
      const membership = await CompanyMember.query().where('user_id', user.id).first()
      if (!membership) {
        throw Object.assign(new Error('Forbidden'), { status: 403 })
      }

      const linked = await Application.query()
        .where('resume_id', resume.id)
        .whereHas('listing', (q) => q.where('company_id', membership.companyId))
        .first()

      if (linked) {
        return resume
      }
    }

    throw Object.assign(new Error('Forbidden'), { status: 403 })
  }

  public static async downloadStream(user: User, resumeId: number) {
    const resume = await this.authorizeDownload(user, resumeId)
    if (!(await StorageService.exists(resume.storageKey))) {
      throw Object.assign(new Error('Resume file not found'), { status: 404 })
    }
    const path = StorageService.absolutePath(resume.storageKey)
    return {
      stream: createReadStream(path),
      resume,
    }
  }
}
