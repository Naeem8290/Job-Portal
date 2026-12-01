import type { MultipartFileContract } from '@ioc:Adonis/Core/BodyParser'
import { createReadStream } from 'fs'
import User from 'App/Models/User'
import StorageService from 'App/Services/StorageService'
import { serializeUser } from 'App/Helpers/serializers'

const ALLOWED = ['jpg', 'jpeg', 'png', 'webp', 'gif']

export default class AvatarService {
  public static async updateProfile(
    user: User,
    payload: { gender?: 'male' | 'female' | 'other' | null; name?: string }
  ) {
    if (payload.gender !== undefined) {
      user.gender = payload.gender
    }
    if (payload.name !== undefined && payload.name.trim()) {
      user.name = payload.name.trim()
    }
    await user.save()
    return serializeUser(user)
  }

  public static async upload(user: User, file: MultipartFileContract) {
    if (!file) {
      throw Object.assign(new Error('Avatar file is required'), { status: 422 })
    }
    if (!file.isValid) {
      throw Object.assign(new Error(file.errors.map((e) => e.message).join(', ')), { status: 422 })
    }
    const ext = (file.extname || '').replace(/^\./, '').toLowerCase()
    if (!ALLOWED.includes(ext)) {
      throw Object.assign(new Error('Avatar must be jpg, png, webp, or gif'), { status: 422 })
    }

    if (user.avatarKey) {
      await StorageService.delete(user.avatarKey)
    }
    user.avatarKey = await StorageService.storeAvatar(file, user.id)
    await user.save()
    return serializeUser(user)
  }

  public static async remove(user: User) {
    if (user.avatarKey) {
      await StorageService.delete(user.avatarKey)
      user.avatarKey = null
      await user.save()
    }
    return serializeUser(user)
  }

  public static async stream(userId: number) {
    const user = await User.findOrFail(userId)
    if (!user.avatarKey || !(await StorageService.exists(user.avatarKey))) {
      throw Object.assign(new Error('Not found'), { status: 404 })
    }
    return {
      stream: createReadStream(StorageService.absolutePath(user.avatarKey)),
      key: user.avatarKey,
    }
  }
}
