import { promises as fs } from 'fs'
import { basename, dirname, join, resolve, sep } from 'path'
import Application from '@ioc:Adonis/Core/Application'
import type { MultipartFileContract } from '@ioc:Adonis/Core/BodyParser'

function sanitizeFilename(name: string): string {
  const base = basename(name || 'file').replace(/[^a-zA-Z0-9._-]/g, '_')
  return base.slice(0, 120) || 'file'
}

class StorageService {
  private localRoot = resolve(Application.tmpPath('uploads'))

  public async storeResume(file: MultipartFileContract, candidateProfileId: number) {
    const safeName = sanitizeFilename(file.clientName)
    const key = `resumes/${candidateProfileId}/${Date.now()}-${safeName}`
    return this.moveUpload(file, key)
  }

  public async storeAvatar(file: MultipartFileContract, userId: number) {
    const ext = (file.extname || 'jpg').replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'jpg'
    const key = `avatars/${userId}/${Date.now()}.${ext}`
    return this.moveUpload(file, key)
  }

  private async moveUpload(file: MultipartFileContract, key: string) {
    const fullPath = this.absolutePath(key)
    await fs.mkdir(dirname(fullPath), { recursive: true })
    await file.move(dirname(fullPath), { name: basename(fullPath) })
    return key
  }

  public absolutePath(storageKey: string) {
    const target = resolve(join(this.localRoot, storageKey))
    if (target !== this.localRoot && !target.startsWith(this.localRoot + sep)) {
      throw Object.assign(new Error('Invalid storage path'), { status: 400 })
    }
    return target
  }

  public async delete(storageKey: string) {
    try {
      await fs.unlink(this.absolutePath(storageKey))
    } catch {
      // ignore missing files
    }
  }

  public async exists(storageKey: string) {
    try {
      await fs.access(this.absolutePath(storageKey))
      return true
    } catch {
      return false
    }
  }
}

export default new StorageService()
