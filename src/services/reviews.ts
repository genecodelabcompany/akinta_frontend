import api from './api'
import axios from 'axios'

const BASE = (import.meta.env.VITE_API_BASE_URL as string) || 'http://localhost:3000/api/v1'
const pub = axios.create({ baseURL: BASE, timeout: 12000 })

export interface ApiReview {
  id: string
  productId: string
  userId: string
  orderId?: string | null
  rating: number
  title?: string | null
  body?: string | null
  images: string // JSON string array
  isVerified: boolean
  isHidden: boolean
  helpfulCount: number
  createdAt: string
  updatedAt: string
  user: {
    firstName: string
    lastName: string
    avatar: string | null
  }
  /** Present on seller/store listings. */
  product?: { id: string; name: string; slug?: string | null } | null
}

export interface ApiReviewList {
  items: ApiReview[]
  total: number
  page: number
  limit: number
}

/** Aggregate returned by the seller reviews endpoint. */
export interface StoreReviewSummary {
  total: number
  average: number
  verified: number
  /** Count per star value, index 0 = 1 star … index 4 = 5 stars. */
  distribution: number[]
}

const EMPTY_SUMMARY: StoreReviewSummary = { total: 0, average: 0, verified: 0, distribution: [0, 0, 0, 0, 0] }

/**
 * Unwrap the API envelope into a predictable list shape.
 *
 * Handles both the flattened form (`{ data: rows, meta: { total } }`) and a plain
 * array, so a backend shape change can never throw while iterating again.
 */
function normaliseList(payload: any, fallbackPage: number, fallbackLimit: number): ApiReviewList {
  const rows = Array.isArray(payload?.data)
    ? payload.data
    : Array.isArray(payload)
      ? payload
      : []
  return {
    items: rows,
    total: payload?.meta?.total ?? rows.length,
    page: payload?.meta?.page ?? fallbackPage,
    limit: payload?.meta?.limit ?? fallbackLimit,
  }
}

export const reviewsService = {
  /**
   * Fetch reviews for a product (public, no auth required).
   *
   * The API wraps every response in `{ success, data, meta }`, and paginated
   * lists are flattened by the response interceptor: the rows arrive in `data`
   * and the pagination counters in `meta`. Reading `data.items` therefore yields
   * `undefined` — which previously threw while iterating and silently left the
   * storefront reviews section empty.
   */
  async getProductReviews(productId: string, page = 1, limit = 20): Promise<ApiReviewList> {
    const { data } = await pub.get('/reviews', { params: { productId, page, limit } })
    return normaliseList(data, page, limit)
  },

  /** Seller: reviews across every product in the authenticated seller's store. */
  async getStoreReviews(params: { page?: number; limit?: number; rating?: number } = {}): Promise<ApiReviewList & {
    summary: StoreReviewSummary
  }> {
    const { data } = await api.get('/reviews/store/me', {
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 20,
        ...(params.rating ? { rating: params.rating } : {}),
      },
    })
    const list = normaliseList(data, params.page ?? 1, params.limit ?? 20)
    return { ...list, summary: data?.meta?.summary ?? data?.summary ?? EMPTY_SUMMARY }
  },

  /** Create a new review (requires auth) */
  async createReview(payload: {
    productId: string
    orderId?: string
    rating: number
    title?: string
    body?: string
    images?: string[]
  }): Promise<ApiReview> {
    const { data } = await api.post('/reviews', payload)
    return data.data ?? data
  },

  /** Update your own review */
  async updateReview(reviewId: string, payload: {
    rating?: number
    title?: string
    body?: string
    images?: string[]
  }): Promise<ApiReview> {
    const { data } = await api.patch(`/reviews/${reviewId}`, payload)
    return data.data ?? data
  },

  /** Delete your own review */
  async deleteReview(reviewId: string): Promise<{ message: string }> {
    const { data } = await api.delete(`/reviews/${reviewId}`)
    return data
  },

  /** Mark a review as helpful (public) */
  async markHelpful(reviewId: string): Promise<ApiReview> {
    const { data } = await pub.post(`/reviews/${reviewId}/helpful`)
    return data.data ?? data
  },
}