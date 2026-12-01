declare module '@ioc:Adonis/Core/HttpContext' {
  import Company from 'App/Models/Company'
  import CompanyMember from 'App/Models/CompanyMember'

  interface CompanyMemberContext {
    membership: CompanyMember | null
    company: Company | null
  }

  interface HttpContextContract {
    companyMember: CompanyMemberContext
  }
}
