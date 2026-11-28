// import type { HttpContext } from '@adonisjs/core/http'

import { type HttpContext } from '@adonisjs/core/http'
import { GoogleGenAI } from '@google/genai'
import env from '#start/env'

export default class AiHelpersController {
  async askTutor({ request, response }: HttpContext) {
    const { text, prompt } = request.only(['text', 'prompt'])

    if (typeof text !== 'string' || typeof prompt !== 'string' || !text.trim() || !prompt.trim()) {
      return response.badRequest({ message: 'Invalid input parameters' })
    }

    const selectedText = text.trim()
    const selectedPrompt = prompt.trim()

    if (selectedText.length < 10 || selectedPrompt.length < 10) {
      return response.badRequest({ message: 'Text and prompt must be at least 10 characters long' })
    }
    if (selectedText.length > 1000 || selectedPrompt.length > 1000) {
      return response.badRequest({ message: 'Text and prompt must not exceed 1000 characters' })
    }

    try {
      const geminiAi = new GoogleGenAI({ apiKey: env.get('GEMINI_API_KEY') })

      const systemInstruction = `You are a helpful tutor. He highlighted the following passage from the lesson: "${selectedText}". 
        He asked the following question: "${selectedPrompt}". 
        Please provide a detailed and informative response to the question based on the highlighted passage.`

      const aiResponse = await geminiAi.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: systemInstruction,
      })

      const aiResponseText = aiResponse?.text

      if (!aiResponseText) {
        return response.internalServerError({
          message: 'Failed to generate a response from the AI model',
        })
      }
      return response.ok({ message: 'AI response generated successfully', data: aiResponseText })
    } catch (error) {
      return response.internalServerError({
        message: 'An error occurred while processing your request',
      })
    }
  }
}
