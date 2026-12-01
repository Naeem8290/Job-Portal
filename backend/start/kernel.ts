import Server from '@ioc:Adonis/Core/Server'

Server.middleware.register([
  () => import('@ioc:Adonis/Core/BodyParser'),
  () => import('App/Middleware/SecurityHeaders'),
])

Server.middleware.registerNamed({
  auth: () => import('App/Middleware/Auth'),
  role: () => import('App/Middleware/Role'),
  permission: () => import('App/Middleware/Permission'),
  companyMember: () => import('App/Middleware/CompanyMember'),
})
