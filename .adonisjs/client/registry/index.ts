/* eslint-disable prettier/prettier */
import type { AdonisEndpoint } from '@tuyau/core/types'
import type { Registry } from './schema.d.ts'
import type { ApiDefinition } from './tree.d.ts'

export type { Route, Path } from './schema.d.ts'

const placeholder: any = {}

const routes = {
  'auth.login': {
    methods: ["POST"],
    pattern: '/api/v1/auth/login',
    tokens: [[0,"api"],[0,"v1"],[0,"auth"],[0,"login"]],
    types: placeholder as Registry['auth.login']['types'],
  },
  'auth.register': {
    methods: ["POST"],
    pattern: '/api/v1/auth/register',
    tokens: [[0,"api"],[0,"v1"],[0,"auth"],[0,"register"]],
    types: placeholder as Registry['auth.register']['types'],
  },
  'auth.logout': {
    methods: ["POST"],
    pattern: '/api/v1/auth/logout',
    tokens: [[0,"api"],[0,"v1"],[0,"auth"],[0,"logout"]],
    types: placeholder as Registry['auth.logout']['types'],
  },
  'users.me': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/users/me',
    tokens: [[0,"api"],[0,"v1"],[0,"users"],[0,"me"]],
    types: placeholder as Registry['users.me']['types'],
  },
  'users.get_avatar': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/users/me/avatar',
    tokens: [[0,"api"],[0,"v1"],[0,"users"],[0,"me"],[0,"avatar"]],
    types: placeholder as Registry['users.get_avatar']['types'],
  },
  'users.update_avatar': {
    methods: ["PUT"],
    pattern: '/api/v1/users/me/avatar',
    tokens: [[0,"api"],[0,"v1"],[0,"users"],[0,"me"],[0,"avatar"]],
    types: placeholder as Registry['users.update_avatar']['types'],
  },
  'courses.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/courses',
    tokens: [[0,"api"],[0,"v1"],[0,"courses"]],
    types: placeholder as Registry['courses.index']['types'],
  },
  'courses.get_my_courses': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/courses/my',
    tokens: [[0,"api"],[0,"v1"],[0,"courses"],[0,"my"]],
    types: placeholder as Registry['courses.get_my_courses']['types'],
  },
  'courses.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/courses/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"courses"],[1,"id"]],
    types: placeholder as Registry['courses.show']['types'],
  },
  'courses.store': {
    methods: ["POST"],
    pattern: '/api/v1/courses',
    tokens: [[0,"api"],[0,"v1"],[0,"courses"]],
    types: placeholder as Registry['courses.store']['types'],
  },
  'courses.update': {
    methods: ["PUT"],
    pattern: '/api/v1/courses/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"courses"],[1,"id"]],
    types: placeholder as Registry['courses.update']['types'],
  },
  'courses.update_cover': {
    methods: ["PUT"],
    pattern: '/api/v1/courses/:id/cover',
    tokens: [[0,"api"],[0,"v1"],[0,"courses"],[1,"id"],[0,"cover"]],
    types: placeholder as Registry['courses.update_cover']['types'],
  },
  'courses.get_cover': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/courses/:id/cover',
    tokens: [[0,"api"],[0,"v1"],[0,"courses"],[1,"id"],[0,"cover"]],
    types: placeholder as Registry['courses.get_cover']['types'],
  },
  'courses.delete_cover': {
    methods: ["DELETE"],
    pattern: '/api/v1/courses/:id/cover',
    tokens: [[0,"api"],[0,"v1"],[0,"courses"],[1,"id"],[0,"cover"]],
    types: placeholder as Registry['courses.delete_cover']['types'],
  },
  'courses.destroy': {
    methods: ["DELETE"],
    pattern: '/api/v1/courses/:id',
    tokens: [[0,"api"],[0,"v1"],[0,"courses"],[1,"id"]],
    types: placeholder as Registry['courses.destroy']['types'],
  },
  'lessons.create': {
    methods: ["POST"],
    pattern: '/api/v1/courses/:course_id/lessons',
    tokens: [[0,"api"],[0,"v1"],[0,"courses"],[1,"course_id"],[0,"lessons"]],
    types: placeholder as Registry['lessons.create']['types'],
  },
  'lessons.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/courses/:course_id/lessons/:lesson_id',
    tokens: [[0,"api"],[0,"v1"],[0,"courses"],[1,"course_id"],[0,"lessons"],[1,"lesson_id"]],
    types: placeholder as Registry['lessons.show']['types'],
  },
  'lessons.update': {
    methods: ["PUT"],
    pattern: '/api/v1/courses/:course_id/lessons/:lesson_id',
    tokens: [[0,"api"],[0,"v1"],[0,"courses"],[1,"course_id"],[0,"lessons"],[1,"lesson_id"]],
    types: placeholder as Registry['lessons.update']['types'],
  },
  'lessons.delete': {
    methods: ["DELETE"],
    pattern: '/api/v1/courses/:course_id/lessons/:lesson_id',
    tokens: [[0,"api"],[0,"v1"],[0,"courses"],[1,"course_id"],[0,"lessons"],[1,"lesson_id"]],
    types: placeholder as Registry['lessons.delete']['types'],
  },
  'lesson_images.store': {
    methods: ["POST"],
    pattern: '/api/v1/courses/:course_id/lesson-images',
    tokens: [[0,"api"],[0,"v1"],[0,"courses"],[1,"course_id"],[0,"lesson-images"]],
    types: placeholder as Registry['lesson_images.store']['types'],
  },
  'lesson_images.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/courses/:course_id/lesson-images/:file_name',
    tokens: [[0,"api"],[0,"v1"],[0,"courses"],[1,"course_id"],[0,"lesson-images"],[1,"file_name"]],
    types: placeholder as Registry['lesson_images.show']['types'],
  },
  'ai_helpers.ask_tutor': {
    methods: ["POST"],
    pattern: '/api/v1/ai-helper/ask-tutor',
    tokens: [[0,"api"],[0,"v1"],[0,"ai-helper"],[0,"ask-tutor"]],
    types: placeholder as Registry['ai_helpers.ask_tutor']['types'],
  },
} as const satisfies Record<string, AdonisEndpoint>

export { routes }

export const registry = {
  routes,
  $tree: {} as ApiDefinition,
}

declare module '@tuyau/core/types' {
  export interface UserRegistry {
    routes: typeof routes
    $tree: ApiDefinition
  }
}
