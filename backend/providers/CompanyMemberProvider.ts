import type { ApplicationContract } from '@ioc:Adonis/Core/Application'

export default class CompanyMemberProvider {
  constructor(protected app: ApplicationContract) {}

  public async boot() {
    const HttpContext = this.app.container.use('Adonis/Core/HttpContext')

    HttpContext.getter(
      'companyMember',
      function companyMember() {
        return {
          membership: null,
          company: null,
        }
      },
      true
    )
  }
}
