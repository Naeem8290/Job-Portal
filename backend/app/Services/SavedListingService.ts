import { DateTime } from 'luxon'
import SavedListing from 'App/Models/SavedListing'
import Listing from 'App/Models/Listing'
import { paginateMeta, serializeListing } from 'App/Helpers/serializers'

export default class SavedListingService {
  public static async list(userId: number, page = 1) {
    const now = DateTime.now().toSQL()!
    const result = await SavedListing.query()
      .where('user_id', userId)
      .whereHas('listing', (q) => {
        q.where('status', 'published')
          .whereNull('deleted_at')
          .where((deadline) => {
            deadline.whereNull('apply_deadline').orWhere('apply_deadline', '>=', now)
          })
      })
      .preload('listing', (q) => q.preload('company').preload('skills'))
      .orderBy('created_at', 'desc')
      .paginate(page, 20)

    return {
      data: result
        .all()
        .filter((s) => s.listing)
        .map((s) => serializeListing(s.listing)),
      meta: paginateMeta(result),
    }
  }

  public static async listIds(userId: number) {
    const rows = await SavedListing.query().where('user_id', userId).select('listing_id')
    return { ids: rows.map((r) => r.listingId) }
  }

  public static async save(userId: number, listingId: number) {
    const now = DateTime.now().toSQL()!
    const listing = await Listing.query()
      .where('id', listingId)
      .where('status', 'published')
      .whereNull('deleted_at')
      .where((q) => {
        q.whereNull('apply_deadline').orWhere('apply_deadline', '>=', now)
      })
      .preload('company')
      .preload('skills')
      .firstOrFail()

    const existing = await SavedListing.query()
      .where('user_id', userId)
      .where('listing_id', listingId)
      .first()

    if (!existing) {
      await SavedListing.create({
        userId,
        listingId,
        createdAt: DateTime.now(),
      })
    }

    return serializeListing(listing)
  }

  public static async unsave(userId: number, listingId: number) {
    await SavedListing.query().where('user_id', userId).where('listing_id', listingId).delete()
  }

  public static async isSaved(userId: number, listingId: number) {
    const row = await SavedListing.query()
      .where('user_id', userId)
      .where('listing_id', listingId)
      .first()
    return Boolean(row)
  }
}
