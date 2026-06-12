import api from './api'

export const aiService = {
  async chat(message: string, sessionId?: string) {
    const { data } = await api.post('/ai/chat', { message, sessionId })
    return data.data
  },

  async generateDescription(productName: string, attributes: string) {
    const { data } = await api.post('/ai/generate/description', { productName, attributes })
    return data.data
  },

  async generateAdCopy(productName: string, platform: string) {
    const { data } = await api.post('/ai/generate/ad-copy', { productName, platform })
    return data.data
  },

  async recommend(context: string) {
    const { data } = await api.post('/ai/generate/recommendations', { context })
    return data.data as { recommendations: string }
  },

  async trends(category: string) {
    const { data } = await api.post('/ai/generate/trends', { category })
    return data.data as { analysis: string }
  },

  async pricing(payload: { productName: string; cost?: number; currentPrice?: number; currency?: string }) {
    const { data } = await api.post('/ai/generate/pricing', payload)
    return data.data as { suggestion: string }
  },

  async translate(text: string, targetLang = 'en') {
    const { data } = await api.post('/ai/translate', { text, targetLang })
    return data.data as { original: string; translated: string; detectedLanguage: string }
  },

  async ocr(imageBase64: string, mimeType = 'image/jpeg') {
    const { data } = await api.post('/ai/ocr', { imageBase64, mimeType })
    return data.data as { text: string }
  },
}
