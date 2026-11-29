// import type { HttpContext } from '@adonisjs/core/http'

import { type HttpContext } from '@adonisjs/core/http'
import { GoogleGenAI, ThinkingLevel } from '@google/genai'
import env from '#start/env'
import { aiFailureDiagnostics, describeAiFailure } from '#services/ai_error_service'
import { collectAiText } from '#services/ai_response_service'

export default class AiHelpersController {
  async askTutor({ request, response, logger }: HttpContext) {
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

    const model = env.get('GEMINI_MODEL', 'gemini-3.5-flash-lite')
    const startedAt = Date.now()
    try {
      const geminiAi = new GoogleGenAI({
        apiKey: env.get('GEMINI_API_KEY'),
        // A client-side AbortSignal bounds the whole operation without setting X-Server-Timeout.
        httpOptions: {
          retryOptions: { attempts: 2, initialDelay: 1, maxDelay: 2, httpStatusCodes: [503] },
        },
      })

      const systemInstruction = `You are a helpful tutor. He highlighted the following passage from the lesson: "${selectedText}". 
        He asked the following question: "${selectedPrompt}". 
        Please provide a detailed and informative response to the question based on the highlighted passage.`

      const aiResponse = await geminiAi.models.generateContentStream({
        model,
        contents: systemInstruction,
        config: {
          maxOutputTokens: 1024,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          abortSignal: AbortSignal.timeout(60000),
        },
      })

      const aiResponseText = await collectAiText(aiResponse)

      if (!aiResponseText) {
        return response.badGateway({
          code: 'AI_EMPTY_RESPONSE',
          message: 'The AI service returned no text. Please try another passage.',
        })
      }
      return response.ok({ message: 'AI response generated successfully', data: aiResponseText })
    } catch (error) {
      const failure = describeAiFailure(error)
      // Never log the raw provider error: it may include credentials or lesson content.
      logger.warn(
        {
          model,
          code: failure.code,
          elapsedMs: Date.now() - startedAt,
          ...aiFailureDiagnostics(error),
        },
        'AI provider request failed'
      )
      return response.status(failure.status).send({ code: failure.code, message: failure.message })
    }
  }
}
