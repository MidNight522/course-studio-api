import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'auth.login': { paramsTuple?: []; params?: {} }
    'auth.register': { paramsTuple?: []; params?: {} }
    'auth.logout': { paramsTuple?: []; params?: {} }
    'users.me': { paramsTuple?: []; params?: {} }
    'users.get_avatar': { paramsTuple?: []; params?: {} }
    'users.update_avatar': { paramsTuple?: []; params?: {} }
    'courses.index': { paramsTuple?: []; params?: {} }
    'courses.get_my_courses': { paramsTuple?: []; params?: {} }
    'courses.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'courses.store': { paramsTuple?: []; params?: {} }
    'courses.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'courses.update_cover': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'courses.get_cover': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'courses.delete_cover': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'courses.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'lessons.create': { paramsTuple: [ParamValue]; params: {'course_id': ParamValue} }
    'lessons.show': { paramsTuple: [ParamValue,ParamValue]; params: {'course_id': ParamValue,'lesson_id': ParamValue} }
    'lessons.update': { paramsTuple: [ParamValue,ParamValue]; params: {'course_id': ParamValue,'lesson_id': ParamValue} }
    'lessons.delete': { paramsTuple: [ParamValue,ParamValue]; params: {'course_id': ParamValue,'lesson_id': ParamValue} }
    'lesson_images.store': { paramsTuple: [ParamValue]; params: {'course_id': ParamValue} }
    'lesson_images.show': { paramsTuple: [ParamValue,ParamValue]; params: {'course_id': ParamValue,'file_name': ParamValue} }
    'ai_helpers.ask_tutor': { paramsTuple?: []; params?: {} }
  }
  GET: {
    'users.me': { paramsTuple?: []; params?: {} }
    'users.get_avatar': { paramsTuple?: []; params?: {} }
    'courses.index': { paramsTuple?: []; params?: {} }
    'courses.get_my_courses': { paramsTuple?: []; params?: {} }
    'courses.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'courses.get_cover': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'lessons.show': { paramsTuple: [ParamValue,ParamValue]; params: {'course_id': ParamValue,'lesson_id': ParamValue} }
    'lesson_images.show': { paramsTuple: [ParamValue,ParamValue]; params: {'course_id': ParamValue,'file_name': ParamValue} }
  }
  HEAD: {
    'users.me': { paramsTuple?: []; params?: {} }
    'users.get_avatar': { paramsTuple?: []; params?: {} }
    'courses.index': { paramsTuple?: []; params?: {} }
    'courses.get_my_courses': { paramsTuple?: []; params?: {} }
    'courses.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'courses.get_cover': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'lessons.show': { paramsTuple: [ParamValue,ParamValue]; params: {'course_id': ParamValue,'lesson_id': ParamValue} }
    'lesson_images.show': { paramsTuple: [ParamValue,ParamValue]; params: {'course_id': ParamValue,'file_name': ParamValue} }
  }
  POST: {
    'auth.login': { paramsTuple?: []; params?: {} }
    'auth.register': { paramsTuple?: []; params?: {} }
    'auth.logout': { paramsTuple?: []; params?: {} }
    'courses.store': { paramsTuple?: []; params?: {} }
    'lessons.create': { paramsTuple: [ParamValue]; params: {'course_id': ParamValue} }
    'lesson_images.store': { paramsTuple: [ParamValue]; params: {'course_id': ParamValue} }
    'ai_helpers.ask_tutor': { paramsTuple?: []; params?: {} }
  }
  PUT: {
    'users.update_avatar': { paramsTuple?: []; params?: {} }
    'courses.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'courses.update_cover': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'lessons.update': { paramsTuple: [ParamValue,ParamValue]; params: {'course_id': ParamValue,'lesson_id': ParamValue} }
  }
  DELETE: {
    'courses.delete_cover': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'courses.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'lessons.delete': { paramsTuple: [ParamValue,ParamValue]; params: {'course_id': ParamValue,'lesson_id': ParamValue} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}