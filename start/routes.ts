/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

const LessonsController = () => import('#controllers/lessons_controller')
const AiHelpersController = () => import('#controllers/ai_helpers_controller')
import { middleware } from '#start/kernel'
import {
  loginIpThrottle,
  loginIdentityThrottle,
  registrationThrottle,
  aiMinuteThrottle,
  aiDailyThrottle,
} from '#start/limiter'
import router from '@adonisjs/core/services/router'
const CoursesController = () => import('#controllers/courses_controller')
const LessonImagesController = () => import('#controllers/lesson_images_controller')

router.get('/', () => {
  return { hello: 'world' }
})

// ** AUTH ROUTES ** //

const AuthController = () => import('#controllers/auth_controller')
const UsersController = () => import('#controllers/users_controller')

// ** LOGIN ROUTES ** //

router
  .group(() => {
    router
      .group(() => {
        router
          .post('/login', [AuthController, 'login'])
          .use([loginIpThrottle, loginIdentityThrottle])
        router.post('/register', [AuthController, 'register']).use(registrationThrottle)
        router.post('/logout', [AuthController, 'logout']).use(middleware.auth({ guards: ['api'] }))
      })
      .prefix('/auth')

    // Profile Routes //
    router
      .group(() => {
        router.get('/me', [UsersController, 'me'])
        router.get('/me/avatar', [UsersController, 'getAvatar'])
        router.put('/me/avatar', [UsersController, 'updateAvatar'])
      })
      .prefix('/users')
      .use(middleware.auth({ guards: ['api'] }))

    router.group(() => {
      router
    })
  })
  .prefix('/api/v1')

// ** COURSES ROUTES ** //

router
  .group(() => {
    // Get all courses
    router.get('/courses', [CoursesController, 'index'])

    // Get only own courses
    router.get('/courses/my', [CoursesController, 'getMyCourses'])

    // Get course by id
    router.get('/courses/:id', [CoursesController, 'show'])

    // Create course
    router.post('/courses', [CoursesController, 'store'])

    // Edit course
    router.put('/courses/:id', [CoursesController, 'update'])

    // Update image
    router.put('/courses/:id/cover', [CoursesController, 'updateCover'])

    // Get image
    router.get('/courses/:id/cover', [CoursesController, 'getCover'])

    // Delete image
    router.delete('/courses/:id/cover', [CoursesController, 'deleteCover'])

    // Delete course
    router.delete('/courses/:id', [CoursesController, 'destroy'])

    // --- LESSONS --- //

    // Create lesson
    router.post('/courses/:course_id/lessons', [LessonsController, 'create'])

    // Show lesson
    router.get('/courses/:course_id/lessons/:lesson_id', [LessonsController, 'show'])

    //Update lesson
    router.put('/courses/:course_id/lessons/:lesson_id', [LessonsController, 'update'])

    //Delete lesson
    router.delete('/courses/:course_id/lessons/:lesson_id', [LessonsController, 'delete'])

    //Add img to lesson
    router.post('/courses/:course_id/lesson-images', [LessonImagesController, 'store'])

    // Get img
    router.get('/courses/:course_id/lesson-images/:file_name', [LessonImagesController, 'show'])

    // AI Helpers
    router
      .post('/ai-helper/ask-tutor', [AiHelpersController, 'askTutor'])
      .use([aiMinuteThrottle, aiDailyThrottle])
  })
  .prefix('/api/v1')
  .use(middleware.auth({ guards: ['api'] }))
