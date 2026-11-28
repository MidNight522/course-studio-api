/* eslint-disable prettier/prettier */
import type { routes } from './index.ts'

export interface ApiDefinition {
  auth: {
    login: typeof routes['auth.login']
    register: typeof routes['auth.register']
    logout: typeof routes['auth.logout']
  }
  users: {
    me: typeof routes['users.me']
    getAvatar: typeof routes['users.get_avatar']
    updateAvatar: typeof routes['users.update_avatar']
  }
  courses: {
    index: typeof routes['courses.index']
    getMyCourses: typeof routes['courses.get_my_courses']
    show: typeof routes['courses.show']
    store: typeof routes['courses.store']
    update: typeof routes['courses.update']
    updateCover: typeof routes['courses.update_cover']
    getCover: typeof routes['courses.get_cover']
    deleteCover: typeof routes['courses.delete_cover']
    destroy: typeof routes['courses.destroy']
  }
  lessons: {
    create: typeof routes['lessons.create']
    show: typeof routes['lessons.show']
    update: typeof routes['lessons.update']
    delete: typeof routes['lessons.delete']
  }
  lessonImages: {
    store: typeof routes['lesson_images.store']
    show: typeof routes['lesson_images.show']
  }
  aiHelpers: {
    askTutor: typeof routes['ai_helpers.ask_tutor']
  }
}
