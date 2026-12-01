import Database from '@ioc:Adonis/Lucid/Database'
import type { HttpContextContract } from '@ioc:Adonis/Core/HttpContext'
import User from 'App/Models/User'
import CandidateProfile from 'App/Models/CandidateProfile'
import Company from 'App/Models/Company'
import CompanyMember from 'App/Models/CompanyMember'
import { uniqueSlug } from 'App/Helpers/slug'
import { serializeUser } from 'App/Helpers/serializers'
import AuditService from 'App/Services/AuditService'

export default class AuthService {
  public static async registerCandidate(
    auth: HttpContextContract['auth'],
    payload: { name: string; email: string; password: string },
    ip?: string
  ) {
    const existing = await User.findBy('email', payload.email)
    if (existing) {
      throw Object.assign(new Error('Email already registered'), { status: 422 })
    }

    const user = await Database.transaction(async (trx) => {
      const created = await User.create(
        {
          name: payload.name,
          email: payload.email.toLowerCase(),
          password: payload.password,
          role: 'candidate',
          status: 'active',
        },
        { client: trx }
      )

      await CandidateProfile.create(
        {
          userId: created.id,
          fullName: payload.name,
          isSearchable: false,
        },
        { client: trx }
      )

      return created
    })

    const token = await auth.use('api').generate(user)
    await AuditService.log({
      actorId: user.id,
      action: 'auth.register.candidate',
      entityType: 'user',
      entityId: user.id,
      ipAddress: ip,
    })

    return { token: token.token, user: serializeUser(user) }
  }

  public static async registerRecruiter(
    auth: HttpContextContract['auth'],
    payload: { name: string; email: string; password: string; companyName?: string },
    ip?: string
  ) {
    const existing = await User.findBy('email', payload.email)
    if (existing) {
      throw Object.assign(new Error('Email already registered'), { status: 422 })
    }

    const user = await Database.transaction(async (trx) => {
      const created = await User.create(
        {
          name: payload.name,
          email: payload.email.toLowerCase(),
          password: payload.password,
          role: 'recruiter',
          status: 'active',
        },
        { client: trx }
      )

      if (payload.companyName) {
        const slug = await uniqueSlug(payload.companyName, async (s) => {
          const found = await Company.query({ client: trx }).where('slug', s).first()
          return !!found
        })

        const company = await Company.create(
          {
            name: payload.companyName,
            slug,
            verificationStatus: 'pending',
          },
          { client: trx }
        )

        await CompanyMember.create(
          {
            companyId: company.id,
            userId: created.id,
            memberRole: 'owner',
          },
          { client: trx }
        )
      }

      return created
    })

    const token = await auth.use('api').generate(user)
    await AuditService.log({
      actorId: user.id,
      action: 'auth.register.recruiter',
      entityType: 'user',
      entityId: user.id,
      ipAddress: ip,
    })

    return { token: token.token, user: serializeUser(user) }
  }

  public static async login(
    auth: HttpContextContract['auth'],
    payload: { email: string; password: string }
  ) {
    const token = await auth.use('api').attempt(payload.email.toLowerCase(), payload.password)
    const user = auth.user!
    if (user.status === 'suspended') {
      await auth.use('api').revoke()
      throw Object.assign(new Error('Account suspended'), { status: 403 })
    }
    return { token: token.token, user: serializeUser(user) }
  }

  public static async logout(auth: HttpContextContract['auth']) {
    await auth.use('api').revoke()
    return { message: 'Logged out' }
  }

  public static me(user: User) {
    return serializeUser(user)
  }
}
