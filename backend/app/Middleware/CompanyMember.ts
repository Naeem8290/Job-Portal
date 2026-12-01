import type { HttpContextContract } from '@ioc:Adonis/Core/HttpContext'
import CompanyMemberModel from 'App/Models/CompanyMember'

export default class CompanyMember {
  public async handle({ auth, response, companyMember }: HttpContextContract, next: () => Promise<void>) {
    const user = auth.user
    if (!user) {
      return response.unauthorized({ message: 'Unauthorized' })
    }

    const membership = await CompanyMemberModel.query()
      .where('user_id', user.id)
      .preload('company')
      .first()

    if (!membership || membership.company.deletedAt) {
      return response.forbidden({ message: 'Company membership required' })
    }

    companyMember.membership = membership
    companyMember.company = membership.company
    await next()
  }
}
